from decimal import Decimal
from uuid import UUID

from sqlalchemy.orm import Session

from app.models.inventory import InventoryItem
from app.models.recommendation import Recommendation
from app.models.supplier import Supplier


class ProcurementService:
    @staticmethod
    def generate_recommendations(
        db: Session,
        user_id: UUID,
        forecasts: list[dict],
        risk_analyses: list[dict],
    ) -> list[Recommendation]:
        inventory = db.query(InventoryItem).filter(InventoryItem.user_id == user_id).all()
        suppliers = db.query(Supplier).filter(Supplier.user_id == user_id).all()
        recommendations = []

        risk_map = {r["supplier_name"]: r for r in risk_analyses}
        forecast_map = {f.get("product_name", ""): f for f in forecasts}

        for item in inventory:
            forecast = forecast_map.get(item.product_name, {})
            reorder_qty = forecast.get("reorder_recommendation", 0)

            if item.quantity <= item.reorder_point or reorder_qty > 0:
                purchase_qty = max(reorder_qty, item.reorder_point * 2 - item.quantity, 0)
                if purchase_qty <= 0:
                    continue

                best_supplier = ProcurementService._select_supplier(suppliers, risk_map)
                risk_info = risk_map.get(best_supplier.name if best_supplier else "", {})

                rec = Recommendation(
                    user_id=user_id,
                    inventory_id=item.id,
                    supplier_id=best_supplier.id if best_supplier else None,
                    product_name=item.product_name,
                    purchase_quantity=purchase_qty,
                    estimated_cost=Decimal(str(purchase_qty * item.unit_cost)),
                    preferred_supplier=best_supplier.name if best_supplier else "No supplier available",
                    risk_score=Decimal(str(risk_info.get("risk_score", 50))),
                    risk_category=risk_info.get("risk_category", "medium"),
                    reasoning=(
                        f"Stock at {item.quantity} units (reorder point: {item.reorder_point}). "
                        f"Forecasted demand suggests ordering {purchase_qty} units."
                    ),
                    status="pending",
                )
                db.add(rec)
                recommendations.append(rec)

        db.commit()
        for r in recommendations:
            db.refresh(r)
        return recommendations

    @staticmethod
    def _select_supplier(
        suppliers: list[Supplier], risk_map: dict
    ) -> Supplier | None:
        if not suppliers:
            return None
        scored = []
        for s in suppliers:
            risk = risk_map.get(s.name, {})
            risk_penalty = risk.get("risk_score", 50)
            score = float(s.reliability_score) - risk_penalty - s.lead_time_days * 0.5
            scored.append((score, s))
        scored.sort(key=lambda x: x[0], reverse=True)
        return scored[0][1]
