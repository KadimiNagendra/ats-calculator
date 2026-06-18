import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.profile import Profile
from app.schemas.profile import ProfileResponse, ProfileSaveRequest

router = APIRouter(prefix="/profile", tags=["profile"])

DEFAULT_PROFILE_DATA: dict[str, Any] = {
    "name": "",
    "contact": {"name": "", "email": "", "phone": "", "linkedin": "", "github": "", "website": "", "location": ""},
    "summary": "",
    "skills": [],
    "experience": [],
    "education": [],
    "projects": []
}


@router.get("", response_model=ProfileResponse)
def get_profile(user_id: str | None = None, db: Session = Depends(get_db)) -> ProfileResponse:
    if user_id:
        try:
            uid = uuid.UUID(user_id)
            stmt = select(Profile).where(Profile.user_id == uid)
            profile = db.scalar(stmt)
        except ValueError:
            profile = None
    else:
        # Get the first profile as the default global guest profile
        stmt = select(Profile).where(Profile.user_id.is_(None))
        profile = db.scalar(stmt)

    if not profile:
        # Create an empty default profile in the DB so it persists
        profile = Profile(
            user_id=uuid.UUID(user_id) if user_id else None,
            profile_data=DEFAULT_PROFILE_DATA
        )
        db.add(profile)
        db.commit()
        db.refresh(profile)

    return ProfileResponse(
        id=str(profile.id),
        user_id=str(profile.user_id) if profile.user_id else None,
        profile_data=profile.profile_data
    )


@router.post("", response_model=ProfileResponse)
def save_profile(payload: ProfileSaveRequest, db: Session = Depends(get_db)) -> ProfileResponse:
    user_id_uuid = None
    if payload.user_id:
        try:
            user_id_uuid = uuid.UUID(payload.user_id)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid user_id format")

    if user_id_uuid:
        stmt = select(Profile).where(Profile.user_id == user_id_uuid)
        profile = db.scalar(stmt)
    else:
        stmt = select(Profile).where(Profile.user_id.is_(None))
        profile = db.scalar(stmt)

    if profile:
        profile.profile_data = payload.profile_data
    else:
        profile = Profile(
            user_id=user_id_uuid,
            profile_data=payload.profile_data
        )
        db.add(profile)

    db.commit()
    db.refresh(profile)

    return ProfileResponse(
        id=str(profile.id),
        user_id=str(profile.user_id) if profile.user_id else None,
        profile_data=profile.profile_data
    )
