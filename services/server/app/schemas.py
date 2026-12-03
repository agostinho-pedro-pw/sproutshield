from datetime import datetime
from typing import Any

from pydantic import BaseModel, EmailStr, Field


class ParentCreate(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8)
    name: str = Field(..., min_length=1, max_length=100)


class ParentOut(BaseModel):
    id: str
    email: str
    name: str

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class FamilyCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)


class FamilyMemberOut(BaseModel):
    id: str
    name: str
    email: str
    role: str

    class Config:
        from_attributes = True


class DeviceOut(BaseModel):
    id: str
    name: str
    platform: str
    created_at: datetime
    is_paired: bool = False
    last_check_in: datetime | None = None

    class Config:
        from_attributes = True


class FamilyOut(BaseModel):
    id: str
    name: str
    members: list[FamilyMemberOut] = []
    devices: list[DeviceOut] = []

    class Config:
        from_attributes = True


class PolicyRule(BaseModel):
    type: str
    action: str
    target: str | None = None
    details: dict[str, Any] = {}


class Policy(BaseModel):
    version: int = 1
    rules: list[PolicyRule] = []
    app_rules: list[dict[str, Any]] = []
    web_rules: list[dict[str, Any]] = []
    time_rules: list[dict[str, Any]] = []
    location_rules: list[dict[str, Any]] = []


class AlertPayload(BaseModel):
    category: str = Field(..., min_length=1)
    severity: str = "medium"
    summary: str = Field(..., min_length=1)
    details: str | None = None


class AlertOut(BaseModel):
    id: str
    category: str
    severity: str
    summary: str
    created_at: datetime

    class Config:
        from_attributes = True


class AppUsageEntry(BaseModel):
    process_name: str = Field(..., min_length=1)
    window_title: str | None = None
    started_at: datetime
    duration_seconds: int = Field(..., ge=0)


class AppUsagePayload(BaseModel):
    entries: list[AppUsageEntry] = []


class AppUsageAggregate(BaseModel):
    process_name: str
    total_seconds: int
    sessions: int
