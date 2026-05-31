import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.router import api_router
from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    get_settings.cache_clear()
    app_settings = get_settings()
    logger.info("Starting SynapseSupply API (%s)", app_settings.app_env)
    if not app_settings.supabase_jwt_secret:
        logger.warning("SUPABASE_JWT_SECRET is not set — authenticated API routes will fail")
    yield
    logger.info("Shutting down SynapseSupply API")


app = FastAPI(
    title="SynapseSupply API",
    description="AI-powered supply chain management platform",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s", request.url.path)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"},
    )


@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "synapse-supply-api"}


app.include_router(api_router)
