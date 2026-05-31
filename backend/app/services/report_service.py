import io
import json
import logging
import os
from datetime import datetime
from uuid import UUID

import pandas as pd
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from reportlab.lib import colors
from sqlalchemy.orm import Session

from app.models.forecast import Forecast
from app.models.inventory import InventoryItem
from app.models.report import Report
from app.models.supplier import Supplier

logger = logging.getLogger(__name__)


class ReportService:
    REPORTS_DIR = "./generated_reports"

    @staticmethod
    def _ensure_dir():
        os.makedirs(ReportService.REPORTS_DIR, exist_ok=True)

    @staticmethod
    def generate_inventory_report(db: Session, user_id: UUID) -> dict:
        items = db.query(InventoryItem).filter(InventoryItem.user_id == user_id).all()
        return {
            "title": "Inventory Report",
            "generated_at": datetime.utcnow().isoformat(),
            "total_items": len(items),
            "total_value": sum(float(i.quantity * i.unit_cost) for i in items),
            "low_stock_count": sum(1 for i in items if i.quantity <= i.reorder_point),
            "items": [
                {
                    "product_name": i.product_name,
                    "sku": i.sku,
                    "category": i.category,
                    "quantity": i.quantity,
                    "unit_cost": float(i.unit_cost),
                    "reorder_point": i.reorder_point,
                    "status": "low" if i.quantity <= i.reorder_point else "ok",
                }
                for i in items
            ],
        }

    @staticmethod
    def generate_supplier_report(db: Session, user_id: UUID) -> dict:
        suppliers = db.query(Supplier).filter(Supplier.user_id == user_id).all()
        return {
            "title": "Supplier Report",
            "generated_at": datetime.utcnow().isoformat(),
            "total_suppliers": len(suppliers),
            "avg_reliability": (
                round(sum(float(s.reliability_score) for s in suppliers) / len(suppliers), 2)
                if suppliers
                else 0
            ),
            "suppliers": [
                {
                    "name": s.name,
                    "email": s.email,
                    "country": s.country,
                    "lead_time_days": s.lead_time_days,
                    "reliability_score": float(s.reliability_score),
                    "risk_level": (
                        "high" if s.reliability_score < 60
                        else "medium" if s.reliability_score < 80
                        else "low"
                    ),
                }
                for s in suppliers
            ],
        }

    @staticmethod
    def generate_forecast_report(db: Session, user_id: UUID) -> dict:
        forecasts = (
            db.query(Forecast)
            .filter(Forecast.user_id == user_id)
            .order_by(Forecast.created_at.desc())
            .limit(50)
            .all()
        )
        return {
            "title": "Forecast Report",
            "generated_at": datetime.utcnow().isoformat(),
            "total_forecasts": len(forecasts),
            "forecasts": [
                {
                    "product_name": f.product_name,
                    "predicted_demand": f.predicted_demand,
                    "confidence_score": float(f.confidence_score),
                    "reorder_recommendation": f.reorder_recommendation,
                    "created_at": f.created_at.isoformat(),
                }
                for f in forecasts
            ],
        }

    @staticmethod
    def to_csv(content: dict) -> bytes:
        if "items" in content:
            df = pd.DataFrame(content["items"])
        elif "suppliers" in content:
            df = pd.DataFrame(content["suppliers"])
        elif "forecasts" in content:
            df = pd.DataFrame(content["forecasts"])
        else:
            df = pd.DataFrame([content])
        return df.to_csv(index=False).encode("utf-8")

    @staticmethod
    def to_pdf(content: dict) -> bytes:
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=letter)
        styles = getSampleStyleSheet()
        elements = []

        elements.append(Paragraph(content.get("title", "Report"), styles["Title"]))
        elements.append(Spacer(1, 12))
        elements.append(
            Paragraph(f"Generated: {content.get('generated_at', '')}", styles["Normal"])
        )
        elements.append(Spacer(1, 20))

        data_key = "items" if "items" in content else "suppliers" if "suppliers" in content else "forecasts"
        if data_key in content and content[data_key]:
            rows = content[data_key]
            headers = list(rows[0].keys())
            table_data = [headers] + [[str(row.get(h, "")) for h in headers] for row in rows]
            table = Table(table_data)
            table.setStyle(
                TableStyle([
                    ("BACKGROUND", (0, 0), (-1, 0), colors.grey),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.whitesmoke),
                    ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                    ("FONTSIZE", (0, 0), (-1, 0), 10),
                    ("BOTTOMPADDING", (0, 0), (-1, 0), 12),
                    ("BACKGROUND", (0, 1), (-1, -1), colors.beige),
                    ("FONTSIZE", (0, 1), (-1, -1), 8),
                    ("GRID", (0, 0), (-1, -1), 1, colors.black),
                ])
            )
            elements.append(table)

        doc.build(elements)
        return buffer.getvalue()

    @staticmethod
    def create_report(
        db: Session, user_id: UUID, report_type: str, fmt: str = "json"
    ) -> tuple[Report, bytes | None]:
        generators = {
            "inventory": ReportService.generate_inventory_report,
            "supplier": ReportService.generate_supplier_report,
            "forecast": ReportService.generate_forecast_report,
        }
        content = generators[report_type](db, user_id)
        file_bytes = None
        file_path = None

        if fmt == "csv":
            file_bytes = ReportService.to_csv(content)
            ReportService._ensure_dir()
            file_path = f"{ReportService.REPORTS_DIR}/{report_type}_{user_id}.csv"
            with open(file_path, "wb") as f:
                f.write(file_bytes)
        elif fmt == "pdf":
            file_bytes = ReportService.to_pdf(content)
            ReportService._ensure_dir()
            file_path = f"{ReportService.REPORTS_DIR}/{report_type}_{user_id}.pdf"
            with open(file_path, "wb") as f:
                f.write(file_bytes)

        report = Report(
            user_id=user_id,
            report_type=report_type,
            title=content["title"],
            content=content,
            file_path=file_path,
        )
        db.add(report)
        db.commit()
        db.refresh(report)
        return report, file_bytes
