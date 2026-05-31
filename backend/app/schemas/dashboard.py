from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class ForecastResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    inventory_id: UUID | None
    product_name: str
    predicted_demand: int
    confidence_score: Decimal
    reorder_recommendation: int
    forecast_data: dict | None
    created_at: datetime


class AgentRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    workflow_type: str
    status: str
    agent_logs: list | None
    results: dict | None
    error_message: str | None
    started_at: datetime | None
    completed_at: datetime | None
    created_at: datetime


class RecommendationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    inventory_id: UUID | None
    supplier_id: UUID | None
    product_name: str
    purchase_quantity: int
    estimated_cost: Decimal
    preferred_supplier: str | None
    risk_score: Decimal | None
    risk_category: str | None
    reasoning: str | None
    status: str
    created_at: datetime


class ReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    report_type: str
    title: str
    content: dict | None
    file_path: str | None
    created_at: datetime


class DashboardStats(BaseModel):
    total_inventory_items: int
    total_suppliers: int
    low_stock_items: int
    total_inventory_value: Decimal
    active_recommendations: int
    risk_alerts: int
    avg_supplier_reliability: Decimal
    recent_forecasts: list[ForecastResponse]
    recent_recommendations: list[RecommendationResponse]
