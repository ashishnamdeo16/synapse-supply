from fastapi import APIRouter

from app.api import agents, auth, chat, dashboard, inventory, reports, suppliers

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["Dashboard"])
api_router.include_router(inventory.router, prefix="/inventory", tags=["Inventory"])
api_router.include_router(suppliers.router, prefix="/suppliers", tags=["Suppliers"])
api_router.include_router(agents.router, prefix="/agents", tags=["AI Agents"])
api_router.include_router(chat.router, prefix="/chat", tags=["AI Chat"])
api_router.include_router(reports.router, prefix="/reports", tags=["Reports"])
