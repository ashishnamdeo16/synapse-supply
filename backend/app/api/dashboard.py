from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models.user import User
from app.schemas.dashboard import DashboardStats
from app.services.inventory_service import DashboardService

router = APIRouter()


@router.get("/stats", response_model=DashboardStats)
async def get_dashboard_stats(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    return DashboardService.get_stats(db, current_user.id)


@router.get("/inventory-trends")
async def get_inventory_trends(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    return DashboardService.get_inventory_trends(db, current_user.id)


@router.get("/supplier-performance")
async def get_supplier_performance(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    return DashboardService.get_supplier_performance(db, current_user.id)
