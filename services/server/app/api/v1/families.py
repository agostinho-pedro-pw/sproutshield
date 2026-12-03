from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.crud import create_family, get_family, list_user_families
from app.db.models import Device, User
from app.schemas import FamilyCreate, FamilyOut


def _last_location(device: Device) -> dict | None:
    latest = device.locations[-1] if device.locations else None
    if not latest:
        return None
    return {
        "latitude": latest.latitude,
        "longitude": latest.longitude,
        "updated_at": latest.timestamp.isoformat(),
    }


router = APIRouter(prefix="/families", tags=["families"])


@router.get("", response_model=list[FamilyOut])
def list_families(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    families = list_user_families(db, current_user.id)
    return families


@router.post("", response_model=FamilyOut, status_code=status.HTTP_201_CREATED)
def create_new_family(
    payload: FamilyCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    family = create_family(db, payload.name, current_user.id)
    return family


@router.get("/{family_id}")
def get_family_details(
    family_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    family = get_family(db, family_id)
    if not family:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Family not found")

    member_ids = {m.user_id for m in family.members}
    if current_user.id not in member_ids:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    return {
        "id": family.id,
        "name": family.name,
        "members": [
            {"id": m.id, "user_id": m.user_id, "role": m.role, "name": m.user.name, "email": m.user.email}
            for m in family.members
        ],
        "devices": [
            {
                "id": d.id,
                "name": d.name,
                "platform": d.platform,
                "child_user_id": d.child_user_id,
                "is_paired": bool(d.access_token_hash),
                "last_check_in": d.last_check_in.isoformat() if d.last_check_in else None,
                "last_location": _last_location(d),
            }
            for d in family.devices
        ],
    }
