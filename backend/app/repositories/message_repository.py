from sqlalchemy import select, desc
from sqlalchemy.orm import Session

from app.models.message import Message
from app.schemas.message import MessageCreate, MessageUpdate


class MessageRepository:

    @staticmethod
    def create(
        db: Session,
        message_data: MessageCreate,
        sender_id: int
    ):
        try:
            message = Message(
                conversation_id=message_data.conversation_id,
                sender_id=sender_id,
                content=message_data.content
            )

            db.add(message)
            db.commit()
            db.refresh(message)

            return message

        except Exception:
            db.rollback()
            raise

    @staticmethod
    def get_by_id(db: Session, message_id: int):
        statement = select(Message).where(
            Message.id == message_id
        )

        return db.execute(statement).scalar_one_or_none()

    @staticmethod
    def get_conversation_messages(
        db: Session,
        conversation_id: int,
        skip: int = 0,
        limit: int = 50
    ):
        statement = (
            select(Message)
            .where(Message.conversation_id == conversation_id)
            .order_by(
                desc(Message.created_at),
                desc(Message.id)
            )
            .offset(skip)
            .limit(limit)
        )

        messages = db.execute(statement).scalars().all()

        return list(reversed(messages))

    @staticmethod
    def update(
        db: Session,
        message: Message,
        message_data: MessageUpdate
    ):
        try:
            update_data = message_data.model_dump(exclude_unset=True)

            for field, value in update_data.items():
                setattr(message, field, value)

            db.commit()
            db.refresh(message)

            return message

        except Exception:
            db.rollback()
            raise

    @staticmethod
    def delete(db: Session, message: Message):
        try:
            db.delete(message)
            db.commit()

            return True

        except Exception:
            db.rollback()
            raise