
from datetime import datetime

from sqlalchemy import (
    ForeignKey,
    DateTime,
    UniqueConstraint,
    Index,
    Boolean,
    func,
)
from sqlalchemy.orm import (
    Mapped,
    mapped_column,
    relationship,
)

from app.database import Base


class Participant(Base):

    __tablename__ = "participants"

    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "conversation_id",
            name="uq_user_conversation"
        ),
        Index(
            "ix_participant_conversation_user",
            "conversation_id",
            "user_id"
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True,
        index=True
    )

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False
    )

    conversation_id: Mapped[int] = mapped_column(
        ForeignKey("conversations.id", ondelete="CASCADE"),
        nullable=False
    )

    joined_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    # Conversation pin status for this individual user
    is_pinned: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        server_default="false",
        nullable=False
    )

    user = relationship(
        "User",
        back_populates="participants"
    )

    conversation = relationship(
        "Conversation",
        back_populates="participants"
    )
