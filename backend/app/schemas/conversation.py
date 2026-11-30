from datetime import datetime

from pydantic import Field, model_validator

from app.schemas.common import BaseSchema


class ConversationCreate(BaseSchema):

    name: str | None = Field(
        default=None,
        max_length=100
    )

    is_group: bool = False

    participant_ids: list[int] = Field(
        min_length=1
    )

    @model_validator(mode="after")
    def validate_conversation(self):

        if len(set(self.participant_ids)) != len(self.participant_ids):
            raise ValueError(
                "Duplicate participants are not allowed"
            )

        if not self.is_group and len(self.participant_ids) != 1:
            raise ValueError(
                "One-to-one conversation requires exactly one other participant"
            )

        if self.is_group and len(self.participant_ids) < 2:
            raise ValueError(
                "Group conversation requires at least two other participants"
            )

        if self.is_group and not self.name:
            raise ValueError(
                "Group conversation name is required"
            )

        return self


class ParticipantResponse(BaseSchema):

    id: int
    user_id: int
    joined_at: datetime


class ConversationResponse(BaseSchema):
    id: int
    name: str | None = None
    is_group: bool
    created_at: datetime
    participants: list[ParticipantResponse] = Field(default_factory=list)
    unread_count: int = 0
    is_pinned: bool = False