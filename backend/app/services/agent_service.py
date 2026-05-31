import logging
import os
from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy.orm import Session

from app.config import get_settings
from app.models.agent_run import AgentRun
from app.models.inventory import InventoryItem
from app.models.supplier import Supplier
from app.services.forecast_service import ForecastService
from app.services.procurement_service import ProcurementService
from app.services.risk_service import RiskAnalysisService

logger = logging.getLogger(__name__)
settings = get_settings()


def _get_groq_llm():
    """Create Groq LLM for CrewAI agents."""
    if not settings.groq_api_key:
        return None
    try:
        from langchain_groq import ChatGroq

        return ChatGroq(
            model="llama-3.3-70b-versatile",
            groq_api_key=settings.groq_api_key,
            temperature=0.3,
        )
    except Exception as exc:
        logger.warning("Could not initialize Groq LLM: %s", exc)
        return None


class AgentWorkflowService:
    @staticmethod
    def _build_context(db: Session, user_id: UUID) -> dict:
        inventory = db.query(InventoryItem).filter(InventoryItem.user_id == user_id).all()
        suppliers = db.query(Supplier).filter(Supplier.user_id == user_id).all()
        return {
            "inventory": [
                {
                    "product_name": i.product_name,
                    "sku": i.sku,
                    "quantity": i.quantity,
                    "reorder_point": i.reorder_point,
                    "unit_cost": float(i.unit_cost),
                }
                for i in inventory
            ],
            "suppliers": [
                {
                    "name": s.name,
                    "country": s.country,
                    "lead_time_days": s.lead_time_days,
                    "reliability_score": float(s.reliability_score),
                }
                for s in suppliers
            ],
        }

    @staticmethod
    def _run_crewai_analysis(context: dict, forecast_results: list, risk_results: list) -> str:
        llm = _get_groq_llm()
        if not llm:
            return AgentWorkflowService._fallback_summary(forecast_results, risk_results)

        try:
            from crewai import Agent, Crew, Process, Task

            demand_agent = Agent(
                role="Demand Forecast Analyst",
                goal="Analyze inventory data and forecast demand accurately",
                backstory="Expert supply chain analyst specializing in demand forecasting.",
                llm=llm,
                verbose=False,
            )
            risk_agent = Agent(
                role="Supplier Risk Analyst",
                goal="Evaluate supplier reliability and identify risks",
                backstory="Risk management specialist with deep supplier evaluation expertise.",
                llm=llm,
                verbose=False,
            )
            procurement_agent = Agent(
                role="Procurement Strategist",
                goal="Generate optimal procurement recommendations",
                backstory="Senior procurement officer optimizing supply chain decisions.",
                llm=llm,
                verbose=False,
            )

            import json

            context_str = json.dumps(context, indent=2)
            forecast_str = json.dumps(forecast_results[:5], indent=2)
            risk_str = json.dumps(risk_results[:5], indent=2)

            task1 = Task(
                description=(
                    f"Analyze this inventory data and forecast results:\n{context_str}\n\n"
                    f"Forecasts:\n{forecast_str}\n\n"
                    "Provide demand insights and reorder priorities."
                ),
                expected_output="Demand analysis with reorder priorities",
                agent=demand_agent,
            )
            task2 = Task(
                description=(
                    f"Evaluate supplier risks:\n{risk_str}\n\n"
                    "Identify high-risk suppliers and mitigation strategies."
                ),
                expected_output="Supplier risk assessment with recommendations",
                agent=risk_agent,
            )
            task3 = Task(
                description=(
                    "Based on demand forecast and supplier risk analysis, "
                    "provide final procurement recommendations including "
                    "quantities, preferred suppliers, and estimated costs."
                ),
                expected_output="Final procurement recommendation summary",
                agent=procurement_agent,
                context=[task1, task2],
            )

            crew = Crew(
                agents=[demand_agent, risk_agent, procurement_agent],
                tasks=[task1, task2, task3],
                process=Process.sequential,
                verbose=False,
            )
            result = crew.kickoff()
            return str(result)
        except Exception as exc:
            logger.warning("CrewAI workflow failed, using fallback: %s", exc)
            return AgentWorkflowService._fallback_summary(forecast_results, risk_results)

    @staticmethod
    def _fallback_summary(forecast_results: list, risk_results: list) -> str:
        high_risk = [r for r in risk_results if r.get("risk_category") == "high"]
        reorder_items = [f for f in forecast_results if f.get("reorder_recommendation", 0) > 0]
        summary = "Supply Chain Analysis Summary\n\n"
        summary += f"Items needing reorder: {len(reorder_items)}\n"
        summary += f"High-risk suppliers: {len(high_risk)}\n"
        if reorder_items:
            summary += "\nTop reorder priorities:\n"
            for item in reorder_items[:3]:
                summary += f"- {item['product_name']}: order {item['reorder_recommendation']} units\n"
        if high_risk:
            summary += "\nHigh-risk suppliers:\n"
            for r in high_risk[:3]:
                summary += f"- {r['supplier_name']}: risk score {r['risk_score']}\n"
        return summary

    @staticmethod
    def run_full_pipeline(db: Session, user_id: UUID) -> AgentRun:
        agent_run = AgentRun(
            user_id=user_id,
            workflow_type="full_pipeline",
            status="running",
            agent_logs=[],
            started_at=datetime.now(timezone.utc),
        )
        db.add(agent_run)
        db.commit()
        db.refresh(agent_run)

        logs: list[dict] = []

        try:
            # Step 1: Demand Forecast
            logs.append({
                "agent": "Demand Forecast Agent",
                "status": "running",
                "message": "Analyzing historical inventory usage...",
                "timestamp": datetime.now(timezone.utc).isoformat(),
            })
            agent_run.agent_logs = logs
            db.commit()

            forecasts = ForecastService.run_forecasts(db, user_id)
            forecast_results = [
                {
                    "product_name": f.product_name,
                    "predicted_demand": f.predicted_demand,
                    "confidence_score": float(f.confidence_score),
                    "reorder_recommendation": f.reorder_recommendation,
                }
                for f in forecasts
            ]
            logs.append({
                "agent": "Demand Forecast Agent",
                "status": "completed",
                "message": f"Generated {len(forecasts)} demand forecasts",
                "timestamp": datetime.now(timezone.utc).isoformat(),
            })

            # Step 2: Supplier Risk
            logs.append({
                "agent": "Supplier Risk Agent",
                "status": "running",
                "message": "Evaluating supplier reliability and delivery performance...",
                "timestamp": datetime.now(timezone.utc).isoformat(),
            })
            agent_run.agent_logs = logs
            db.commit()

            risk_results = RiskAnalysisService.analyze_all(db, user_id)
            logs.append({
                "agent": "Supplier Risk Agent",
                "status": "completed",
                "message": f"Analyzed {len(risk_results)} suppliers",
                "timestamp": datetime.now(timezone.utc).isoformat(),
            })

            # Step 3: Procurement
            logs.append({
                "agent": "Procurement Agent",
                "status": "running",
                "message": "Generating procurement recommendations...",
                "timestamp": datetime.now(timezone.utc).isoformat(),
            })
            agent_run.agent_logs = logs
            db.commit()

            recommendations = ProcurementService.generate_recommendations(
                db, user_id, forecast_results, risk_results
            )
            logs.append({
                "agent": "Procurement Agent",
                "status": "completed",
                "message": f"Created {len(recommendations)} procurement recommendations",
                "timestamp": datetime.now(timezone.utc).isoformat(),
            })

            # Step 4: CrewAI synthesis
            logs.append({
                "agent": "Multi-Agent Synthesis",
                "status": "running",
                "message": "Running CrewAI workflow for final recommendation...",
                "timestamp": datetime.now(timezone.utc).isoformat(),
            })
            agent_run.agent_logs = logs
            db.commit()

            context = AgentWorkflowService._build_context(db, user_id)
            final_summary = AgentWorkflowService._run_crewai_analysis(
                context, forecast_results, risk_results
            )
            logs.append({
                "agent": "Multi-Agent Synthesis",
                "status": "completed",
                "message": "Final recommendation generated",
                "timestamp": datetime.now(timezone.utc).isoformat(),
            })

            agent_run.status = "completed"
            agent_run.agent_logs = logs
            agent_run.results = {
                "forecasts": forecast_results,
                "risk_analyses": risk_results,
                "recommendations": [
                    {
                        "product_name": r.product_name,
                        "purchase_quantity": r.purchase_quantity,
                        "estimated_cost": float(r.estimated_cost),
                        "preferred_supplier": r.preferred_supplier,
                        "risk_category": r.risk_category,
                    }
                    for r in recommendations
                ],
                "final_summary": final_summary,
            }
            agent_run.completed_at = datetime.now(timezone.utc)
            db.commit()
            db.refresh(agent_run)

        except Exception as exc:
            logger.exception("Agent pipeline failed")
            logs.append({
                "agent": "System",
                "status": "failed",
                "message": str(exc),
                "timestamp": datetime.now(timezone.utc).isoformat(),
            })
            agent_run.status = "failed"
            agent_run.error_message = str(exc)
            agent_run.agent_logs = logs
            agent_run.completed_at = datetime.now(timezone.utc)
            db.commit()
            db.refresh(agent_run)

        return agent_run
