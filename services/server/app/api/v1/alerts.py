from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.crud import get_family
from app.db.models import Alert, User

router = APIRouter(prefix="/families", tags=["alerts"])


@router.get("/{family_id}/alerts")
def list_alerts(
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

    alerts = db.query(Alert).filter(Alert.family_id == family_id).order_by(Alert.created_at.desc()).all()
    return [
        {
            "id": a.id,
            "category": a.category,
            "severity": a.severity,
            "summary": a.summary,
            "confidence": a.confidence,
            "created_at": a.created_at.isoformat() if a.created_at else None,
            "device_id": a.device_id,
        }
        for a in alerts
    ]
