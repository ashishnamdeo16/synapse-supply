from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class SupplierBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    email: EmailStr
    country: str = Field(..., min_length=1, max_length=100)
    lead_time_days: int = Field(default=7, ge=1)
    reliability_score: Decimal = Field(default=Decimal("80.0"), ge=0, le=100)
    notes: str | None = None


class SupplierCreate(SupplierBase):
    pass


class SupplierUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=255)
    email: EmailStr | None = None
    country: str | None = Field(None, min_length=1, max_length=100)
    lead_time_days: int | None = Field(None, ge=1)
    reliability_score: Decimal | None = Field(None, ge=0, le=100)
    notes: str | None = None


class SupplierResponse(SupplierBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    created_at: datetime
    updated_at: datetime


class SupplierListResponse(BaseModel):
    items: list[SupplierResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
