from uuid import UUID

from sqlalchemy.orm import Session

from app.models.supplier import Supplier
from app.schemas.supplier import SupplierCreate, SupplierUpdate


class SupplierService:
    @staticmethod
    def list_suppliers(
        db: Session,
        user_id: UUID,
        page: int = 1,
        page_size: int = 20,
        search: str | None = None,
        country: str | None = None,
    ) -> tuple[list[Supplier], int, int]:
        query = db.query(Supplier).filter(Supplier.user_id == user_id)
        if search:
            pattern = f"%{search}%"
            query = query.filter(
                (Supplier.name.ilike(pattern)) | (Supplier.email.ilike(pattern))
            )
        if country:
            query = query.filter(Supplier.country == country)
        query = query.order_by(Supplier.name)
        from app.utils.pagination import paginate

        return paginate(query, page, page_size)

    @staticmethod
    def get_supplier(db: Session, user_id: UUID, supplier_id: UUID) -> Supplier | None:
        return (
            db.query(Supplier)
            .filter(Supplier.id == supplier_id, Supplier.user_id == user_id)
            .first()
        )

    @staticmethod
    def create_supplier(db: Session, user_id: UUID, data: SupplierCreate) -> Supplier:
        supplier = Supplier(user_id=user_id, **data.model_dump())
        db.add(supplier)
        db.commit()
        db.refresh(supplier)
        return supplier

    @staticmethod
    def update_supplier(
        db: Session, user_id: UUID, supplier_id: UUID, data: SupplierUpdate
    ) -> Supplier | None:
        supplier = SupplierService.get_supplier(db, user_id, supplier_id)
        if not supplier:
            return None
        for key, value in data.model_dump(exclude_unset=True).items():
            setattr(supplier, key, value)
        db.commit()
        db.refresh(supplier)
        return supplier

    @staticmethod
    def delete_supplier(db: Session, user_id: UUID, supplier_id: UUID) -> bool:
        supplier = SupplierService.get_supplier(db, user_id, supplier_id)
        if not supplier:
            return False
        db.delete(supplier)
        db.commit()
        return True

    @staticmethod
    def get_analytics(db: Session, user_id: UUID) -> dict:
        suppliers = db.query(Supplier).filter(Supplier.user_id == user_id).all()
        if not suppliers:
            return {
                "total": 0,
                "avg_reliability": 0,
                "avg_lead_time": 0,
                "high_risk_count": 0,
                "by_country": {},
            }

        by_country: dict[str, int] = {}
        for s in suppliers:
            by_country[s.country] = by_country.get(s.country, 0) + 1

        return {
            "total": len(suppliers),
            "avg_reliability": round(
                sum(float(s.reliability_score) for s in suppliers) / len(suppliers), 2
            ),
            "avg_lead_time": round(sum(s.lead_time_days for s in suppliers) / len(suppliers), 1),
            "high_risk_count": sum(1 for s in suppliers if s.reliability_score < 70),
            "by_country": by_country,
        }
