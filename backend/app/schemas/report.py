from pydantic import BaseModel, Field


class ReportGenerateRequest(BaseModel):
    report_type: str = Field(..., pattern="^(inventory|supplier|forecast)$")
    format: str = Field(default="json", pattern="^(json|csv|pdf)$")
