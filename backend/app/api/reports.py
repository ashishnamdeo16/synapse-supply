from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models.report import Report
from app.models.user import User
from app.schemas.dashboard import ReportResponse
from app.schemas.report import ReportGenerateRequest
from app.services.report_service import ReportService

router = APIRouter()


@router.get("", response_model=list[ReportResponse])
async def list_reports(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    reports = (
        db.query(Report)
        .filter(Report.user_id == current_user.id)
        .order_by(Report.created_at.desc())
        .limit(50)
        .all()
    )
    return reports


@router.post("/generate", response_model=ReportResponse)
async def generate_report(
    request: ReportGenerateRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    report, _ = ReportService.create_report(
        db, current_user.id, request.report_type, request.format
    )
    return report


@router.get("/{report_id}/download")
async def download_report(
    report_id: UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    format: str = "json",
):
    report = (
        db.query(Report)
        .filter(Report.id == report_id, Report.user_id == current_user.id)
        .first()
    )
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")

    if format == "csv":
        content = ReportService.to_csv(report.content or {})
        return Response(
            content=content,
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename={report.report_type}_report.csv"},
        )
    elif format == "pdf":
        content = ReportService.to_pdf(report.content or {})
        return Response(
            content=content,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={report.report_type}_report.pdf"},
        )
    else:
        import json

        return Response(
            content=json.dumps(report.content, indent=2),
            media_type="application/json",
        )
