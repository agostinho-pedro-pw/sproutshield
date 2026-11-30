"""
SproutShield backend API (FastAPI).

MVP endpoints for:
- Health checks
- Family/device management
- Policy sync
- Alert ingestion
- Optional LLM-powered risk analysis
"""

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./sproutshield.db")
JWT_SECRET = os.getenv("JWT_SECRET", "change-me-in-production")
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
LLM_ENABLED = os.getenv("LLM_ENABLED", "false").lower() == "true"
LLM_BASE_URL = os.getenv("LLM_BASE_URL", "http://localhost:4000")
LLM_MODEL = os.getenv("LLM_MODEL", "ollama/llama3.2")
LLM_API_KEY = os.getenv("LLM_API_KEY", "sk-sproutshield-local")


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------

class HealthResponse(BaseModel):
    status: str = "ok"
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
    # TODO: create tables, run migrations
    yield
    # TODO: close DB pool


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
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@app.get("/health", response_model=HealthResponse)
async def health():
    return HealthResponse(status="ok", llm_enabled=LLM_ENABLED)


@app.post("/api/v1/auth/register")
async def register_parent():
    # TODO: implement parent registration
    raise HTTPException(status_code=501, detail="Not implemented yet")


@app.post("/api/v1/auth/login")
async def login_parent():
    # TODO: implement JWT login
    raise HTTPException(status_code=501, detail="Not implemented yet")


@app.post("/api/v1/families")
async def create_family():
    # TODO: implement family creation
    raise HTTPException(status_code=501, detail="Not implemented yet")


@app.post("/api/v1/devices/pair", response_model=PairingResponse)
async def pair_device(req: PairingRequest):
    # TODO: validate pairing code, create device record, issue token
    raise HTTPException(status_code=501, detail="Not implemented yet")


@app.get("/api/v1/devices/{device_id}/policy", response_model=Policy)
async def get_policy(device_id: str):
    # TODO: fetch active policy for device
    return Policy(version=1)


@app.put("/api/v1/devices/{device_id}/policy")
async def update_policy(device_id: str, policy: Policy):
    # TODO: update policy, bump version
    raise HTTPException(status_code=501, detail="Not implemented yet")


@app.post("/api/v1/devices/{device_id}/alerts")
async def ingest_alert(device_id: str, alert: AlertPayload):
    # TODO: store alert, optionally run LLM analysis
    return {"id": "alert-id-placeholder", "received": True}


@app.get("/api/v1/families/{family_id}/alerts")
async def list_alerts(family_id: str):
    # TODO: list alerts for family
    return []


@app.get("/api/v1/devices/{device_id}/location")
async def get_location(device_id: str):
    # TODO: return latest location
    return {"latitude": 0.0, "longitude": 0.0, "updated_at": None}


@app.post("/api/v1/devices/{device_id}/check-in")
async def check_in(device_id: str):
    # TODO: record check-in
    return {"received": True}
