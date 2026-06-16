from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.db.dynamodb import ResumeVersionRepository

router = APIRouter(prefix="/versions", tags=["versions"])


class VersionCreateRequest(BaseModel):
    user_id: str
    resume_text: str = Field(min_length=100)
    label: str = "Resume version"
    analysis_id: str | None = None


@router.post("")
def create_version(payload: VersionCreateRequest) -> dict:
    repository = ResumeVersionRepository()
    return repository.create_version(
        user_id=payload.user_id,
        resume_text=payload.resume_text,
        label=payload.label,
        analysis_id=payload.analysis_id,
    )


@router.get("/{user_id}")
def list_versions(user_id: str) -> list[dict]:
    repository = ResumeVersionRepository()
    return repository.list_versions(user_id=user_id)
