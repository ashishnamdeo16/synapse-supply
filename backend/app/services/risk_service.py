from decimal import Decimal
from uuid import UUID

from sqlalchemy.orm import Session

from app.models.supplier import Supplier


class RiskAnalysisService:
    RISK_THRESHOLDS = {"low": 80, "medium": 60, "high": 40}

    @staticmethod
    def analyze_supplier(supplier: Supplier) -> dict:
        reliability = float(supplier.reliability_score)
        lead_time_factor = min(supplier.lead_time_days / 30, 1.0) * 20
        risk_score = max(0, min(100, 100 - reliability + lead_time_factor))

        if risk_score < 30:
            category = "low"
            recommendation = f"{supplier.name} is a reliable partner. Continue current relationship."
        elif risk_score < 60:
            category = "medium"
            recommendation = (
                f"Monitor {supplier.name} closely. Consider backup suppliers for critical items."
            )
        else:
            category = "high"
            recommendation = (
                f"High risk with {supplier.name}. Diversify suppliers and reduce dependency."
            )

        return {
            "supplier_id": str(supplier.id),
            "supplier_name": supplier.name,
            "risk_score": round(risk_score, 2),
            "risk_category": category,
            "reliability_score": reliability,
            "lead_time_days": supplier.lead_time_days,
            "recommendation": recommendation,
        }

    @staticmethod
    def analyze_all(db: Session, user_id: UUID) -> list[dict]:
        suppliers = db.query(Supplier).filter(Supplier.user_id == user_id).all()
        return [RiskAnalysisService.analyze_supplier(s) for s in suppliers]
