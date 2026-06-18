from typing import Any

from pydantic import BaseModel


class ProfileSaveRequest(BaseModel):
    user_id: str | None = None
    profile_data: dict[str, Any]


class ProfileResponse(BaseModel):
    id: str
    user_id: str | None
    profile_data: dict[str, Any]

    class Config:
        from_attributes = True
