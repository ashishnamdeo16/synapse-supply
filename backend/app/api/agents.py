from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models.agent_run import AgentRun
from app.models.user import User
from app.schemas.dashboard import AgentRunResponse, ForecastResponse, RecommendationResponse
from app.services.agent_service import AgentWorkflowService
from app.services.forecast_service import ForecastService
from app.services.risk_service import RiskAnalysisService

router = APIRouter()


@router.post("/run", response_model=AgentRunResponse)
async def run_agent_pipeline(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    agent_run = AgentWorkflowService.run_full_pipeline(db, current_user.id)
    return agent_run


@router.get("/runs", response_model=list[AgentRunResponse])
async def list_agent_runs(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    runs = (
        db.query(AgentRun)
        .filter(AgentRun.user_id == current_user.id)
        .order_by(AgentRun.created_at.desc())
        .limit(20)
        .all()
    )
    return runs


@router.get("/runs/{run_id}", response_model=AgentRunResponse)
async def get_agent_run(
    run_id: UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    run = (
        db.query(AgentRun)
        .filter(AgentRun.id == run_id, AgentRun.user_id == current_user.id)
        .first()
    )
    if not run:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent run not found")
    return run


@router.get("/forecasts", response_model=list[ForecastResponse])
async def list_forecasts(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    from app.models.forecast import Forecast

    forecasts = (
        db.query(Forecast)
        .filter(Forecast.user_id == current_user.id)
        .order_by(Forecast.created_at.desc())
        .limit(50)
        .all()
    )
    return forecasts


@router.get("/recommendations", response_model=list[RecommendationResponse])
async def list_recommendations(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    from app.models.recommendation import Recommendation

    recs = (
        db.query(Recommendation)
        .filter(Recommendation.user_id == current_user.id)
        .order_by(Recommendation.created_at.desc())
        .limit(50)
        .all()
    )
    return recs


@router.get("/risk-analysis")
async def get_risk_analysis(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    return RiskAnalysisService.analyze_all(db, current_user.id)
