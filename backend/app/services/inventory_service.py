import io
from decimal import Decimal
from uuid import UUID

import pandas as pd
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.forecast import Forecast
from app.models.inventory import InventoryItem
from app.models.recommendation import Recommendation
from app.models.supplier import Supplier
from app.schemas.dashboard import DashboardStats, ForecastResponse, RecommendationResponse
from app.schemas.inventory import InventoryCreate, InventoryUpdate


class InventoryService:
    @staticmethod
    def list_items(
        db: Session,
        user_id: UUID,
        page: int = 1,
        page_size: int = 20,
        search: str | None = None,
        category: str | None = None,
    ) -> tuple[list[InventoryItem], int, int]:
        query = db.query(InventoryItem).filter(InventoryItem.user_id == user_id)
        if search:
            pattern = f"%{search}%"
            query = query.filter(
                (InventoryItem.product_name.ilike(pattern)) | (InventoryItem.sku.ilike(pattern))
            )
        if category:
            query = query.filter(InventoryItem.category == category)
        query = query.order_by(InventoryItem.updated_at.desc())
        from app.utils.pagination import paginate

        return paginate(query, page, page_size)

    @staticmethod
    def get_item(db: Session, user_id: UUID, item_id: UUID) -> InventoryItem | None:
        return (
            db.query(InventoryItem)
            .filter(InventoryItem.id == item_id, InventoryItem.user_id == user_id)
            .first()
        )

    @staticmethod
    def create_item(db: Session, user_id: UUID, data: InventoryCreate) -> InventoryItem:
        item = InventoryItem(user_id=user_id, **data.model_dump())
        db.add(item)
        db.commit()
        db.refresh(item)
        return item

    @staticmethod
    def update_item(
        db: Session, user_id: UUID, item_id: UUID, data: InventoryUpdate
    ) -> InventoryItem | None:
        item = InventoryService.get_item(db, user_id, item_id)
        if not item:
            return None
        for key, value in data.model_dump(exclude_unset=True).items():
            setattr(item, key, value)
        db.commit()
        db.refresh(item)
        return item

    @staticmethod
    def delete_item(db: Session, user_id: UUID, item_id: UUID) -> bool:
        item = InventoryService.get_item(db, user_id, item_id)
        if not item:
            return False
        db.delete(item)
        db.commit()
        return True

    @staticmethod
    def import_csv(db: Session, user_id: UUID, file_content: bytes) -> tuple[int, list[str]]:
        errors: list[str] = []
        created = 0
        try:
            df = pd.read_csv(io.BytesIO(file_content))
            required = {"product_name", "sku", "category", "quantity", "unit_cost", "reorder_point"}
            missing = required - set(df.columns)
            if missing:
                return 0, [f"Missing columns: {', '.join(missing)}"]

            for idx, row in df.iterrows():
                try:
                    item = InventoryItem(
                        user_id=user_id,
                        product_name=str(row["product_name"]),
                        sku=str(row["sku"]),
                        category=str(row["category"]),
                        quantity=int(row["quantity"]),
                        unit_cost=Decimal(str(row["unit_cost"])),
                        reorder_point=int(row["reorder_point"]),
                    )
                    db.add(item)
                    created += 1
                except Exception as exc:
                    errors.append(f"Row {idx + 2}: {exc}")

            db.commit()
        except Exception as exc:
            return 0, [str(exc)]
        return created, errors


class DashboardService:
    @staticmethod
    def get_stats(db: Session, user_id: UUID) -> DashboardStats:
        inventory = db.query(InventoryItem).filter(InventoryItem.user_id == user_id).all()
        suppliers = db.query(Supplier).filter(Supplier.user_id == user_id).all()

        total_value = sum(item.quantity * item.unit_cost for item in inventory)
        low_stock = sum(1 for item in inventory if item.quantity <= item.reorder_point)
        avg_reliability = (
            sum(s.reliability_score for s in suppliers) / len(suppliers) if suppliers else Decimal("0")
        )

        recent_forecasts = (
            db.query(Forecast)
            .filter(Forecast.user_id == user_id)
            .order_by(Forecast.created_at.desc())
            .limit(5)
            .all()
        )
        recent_recommendations = (
            db.query(Recommendation)
            .filter(Recommendation.user_id == user_id)
            .order_by(Recommendation.created_at.desc())
            .limit(5)
            .all()
        )

        risk_alerts = sum(1 for s in suppliers if s.reliability_score < 70)
        active_recs = (
            db.query(Recommendation)
            .filter(Recommendation.user_id == user_id, Recommendation.status == "pending")
            .count()
        )

        return DashboardStats(
            total_inventory_items=len(inventory),
            total_suppliers=len(suppliers),
            low_stock_items=low_stock,
            total_inventory_value=Decimal(str(total_value)),
            active_recommendations=active_recs,
            risk_alerts=risk_alerts,
            avg_supplier_reliability=Decimal(str(round(avg_reliability, 2))),
            recent_forecasts=[ForecastResponse.model_validate(f) for f in recent_forecasts],
            recent_recommendations=[
                RecommendationResponse.model_validate(r) for r in recent_recommendations
            ],
        )

    @staticmethod
    def get_inventory_trends(db: Session, user_id: UUID) -> list[dict]:
        items = db.query(InventoryItem).filter(InventoryItem.user_id == user_id).all()
        return [
            {
                "name": item.product_name,
                "quantity": item.quantity,
                "reorder_point": item.reorder_point,
                "value": float(item.quantity * item.unit_cost),
            }
            for item in items
        ]

    @staticmethod
    def get_supplier_performance(db: Session, user_id: UUID) -> list[dict]:
        suppliers = db.query(Supplier).filter(Supplier.user_id == user_id).all()
        return [
            {
                "name": s.name,
                "reliability_score": float(s.reliability_score),
                "lead_time_days": s.lead_time_days,
                "country": s.country,
            }
            for s in suppliers
        ]
