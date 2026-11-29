from datetime import datetime

from pydantic import EmailStr, Field

from app.schemas.common import BaseSchema


class UserResponse(BaseSchema):
    id: int
    username: str
    email: EmailStr
    is_active: bool
    last_seen: datetime | None = None
    created_at: datetime


class UserUpdate(BaseSchema):
    username: str | None = Field(
        default=None,
        min_length=3,
        max_length=50
    )

    email: EmailStr | None = None


class UserPresenceResponse(BaseSchema):
    user_id: int
    is_online: bool
    last_seen: datetime | None = None