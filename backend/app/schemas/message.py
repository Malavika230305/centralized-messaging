
from datetime import datetime

from pydantic import Field

from app.schemas.common import BaseSchema


class MessageCreate(BaseSchema):
    conversation_id: int

    content: str = Field(
        min_length=1,
        max_length=5000,
    )


class MessageUpdate(BaseSchema):
    content: str = Field(
        min_length=1,
        max_length=5000,
    )


class MessageReceiptResponse(BaseSchema):
    id: int
    message_id: int
    user_id: int
    username: str | None = None
    delivered_at: datetime | None = None
    read_at: datetime | None = None

class MessageReactionResponse(BaseSchema):
    id: int
    message_id: int
    user_id: int
    emoji: str
    created_at: datetime


class MessageResponse(BaseSchema):
    id: int
    conversation_id: int
    sender_id: int
    sender_username: str | None = None
    content: str
    created_at: datetime
    edited_at: datetime | None = None

    receipts: list[MessageReceiptResponse] = Field(
        default_factory=list
    )

    reactions: list[MessageReactionResponse] = Field(
        default_factory=list
    )
