"""
SproutShield backend API (FastAPI).

MVP endpoints for:
- Health checks
- Family/device management
- Policy sync
- Alert ingestion
- Optional LLM-powered risk analysis
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from app.api.v1 import alerts, auth, devices, families, llm
from app.core.config import settings
from app.db.base import Base, check_database_connection, engine

# ---------------------------------------------------------------------------
# Pydantic schemas
# ---------------------------------------------------------------------------


class HealthResponse(BaseModel):
    status: str = "ok"
    db_connected: bool
    llm_enabled: bool
    version: str = "0.1.0"


class PairingRequest(BaseModel):
    pairing_code: str = Field(..., min_length=6, max_length=16)
    device_name: str = Field(..., min_length=1, max_length=100)


class PairingResponse(BaseModel):
    device_id: str
    access_token: str
    family_id: str


class Policy(BaseModel):
    version: int
    app_rules: list[dict] = []
    web_rules: list[dict] = []
    time_rules: list[dict] = []
    location_rules: list[dict] = []


class AlertPayload(BaseModel):
    category: str
    severity: str = "medium"
    summary: str
    context: str | None = None


# ---------------------------------------------------------------------------
# Lifespan (DB setup, etc.)
# ---------------------------------------------------------------------------


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Import models here so Base.metadata includes them, without creating a
    # circular import at module load time.
    from app.db import models  # noqa: F401

    Base.metadata.create_all(bind=engine)
    yield


# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------

app = FastAPI(
    title="SproutShield API",
    description="Free, open-source parental control platform backend",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    import logging

    body = b""
    try:
        body = await request.body()
    except Exception:
        pass
    logging.getLogger("sproutshield.validation").warning(
        "Validation error on %s %s: body=%s errors=%s",
        request.method,
        request.url.path,
        body.decode("utf-8", errors="replace")[:2000],
        exc.errors(),
    )
    return JSONResponse(status_code=422, content={"detail": exc.errors()})


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------


@app.get("/health", response_model=HealthResponse)
async def health():
    return HealthResponse(
        status="ok",
        db_connected=check_database_connection(),
        llm_enabled=settings.llm_enabled,
    )


app.include_router(auth.router, prefix="/api/v1")
app.include_router(families.router, prefix="/api/v1")
app.include_router(devices.router, prefix="/api/v1")
app.include_router(alerts.router, prefix="/api/v1")
app.include_router(llm.router, prefix="/api/v1")
