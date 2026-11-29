from datetime import datetime

from pydantic import Field

from app.schemas.common import BaseSchema


class MessageCreate(BaseSchema):
    conversation_id: int

    content: str = Field(
        min_length=1,
        max_length=5000
    )


class MessageUpdate(BaseSchema):
    content: str = Field(
        min_length=1,
        max_length=5000
    )


class MessageResponse(BaseSchema):
    id: int
    conversation_id: int
    sender_id: int
    content: str
    created_at: datetime