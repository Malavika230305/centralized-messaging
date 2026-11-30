
from datetime import datetime, timezone

from sqlalchemy import select, desc
from sqlalchemy.orm import Session, selectinload

from app.models.message import Message
from app.models.message_receipt import MessageReceipt
from app.schemas.message import MessageCreate, MessageUpdate
from app.models.message_reaction import MessageReaction

class MessageRepository:

    @staticmethod
    def create(
        db: Session,
        message_data: MessageCreate,
        sender_id: int,
        recipient_ids: list[int] | None = None,
    ):
        try:
            message = Message(
                conversation_id=message_data.conversation_id,
                sender_id=sender_id,
                content=message_data.content,
            )

            db.add(message)
            db.flush()

            for recipient_id in set(recipient_ids or []):
                if recipient_id == sender_id:
                    continue

                db.add(
                    MessageReceipt(
                        message_id=message.id,
                        user_id=recipient_id,
                    )
                )

            db.commit()

            return MessageRepository.get_by_id(db, message.id)

        except Exception:
            db.rollback()
            raise

    @staticmethod
    def get_by_id(db: Session, message_id: int):
        statement = (
            select(Message)
            .options(
                selectinload(Message.sender),
                selectinload(Message.receipts).selectinload(
                    MessageReceipt.user
                ),
                selectinload(Message.reactions),
            )
            .where(Message.id == message_id)
        )

        return db.execute(statement).scalar_one_or_none()

    @staticmethod
    def get_conversation_messages(
        db: Session,
        conversation_id: int,
        skip: int = 0,
        limit: int = 50,
    ):
        statement = (
            select(Message)
            .options(
                selectinload(Message.sender),
                selectinload(Message.receipts).selectinload(
                    MessageReceipt.user
                ),
                selectinload(Message.reactions),
            )
            .where(Message.conversation_id == conversation_id)
            .order_by(
                desc(Message.created_at),
                desc(Message.id),
            )
            .offset(skip)
            .limit(limit)
        )

        messages = db.execute(statement).scalars().all()

        return list(reversed(messages))

    
    @staticmethod
    def add_or_update_reaction(
        db: Session,
        message_id: int,
        user_id: int,
        emoji: str,
    ):
        try:
            reaction = db.execute(
                select(MessageReaction).where(
                    MessageReaction.message_id == message_id,
                    MessageReaction.user_id == user_id,
                )
            ).scalar_one_or_none()

            if reaction:
                reaction.emoji = emoji
            else:
                reaction = MessageReaction(
                    message_id=message_id,
                    user_id=user_id,
                    emoji=emoji,
                )
                db.add(reaction)

            db.commit()
            db.refresh(reaction)

            return reaction

        except Exception:
            db.rollback()
            raise

    @staticmethod
    def remove_reaction(
        db: Session,
        message_id: int,
        user_id: int,
    ):
        try:
            reaction = db.execute(
                select(MessageReaction).where(
                    MessageReaction.message_id == message_id,
                    MessageReaction.user_id == user_id,
                )
            ).scalar_one_or_none()

            if reaction:
                db.delete(reaction)
                db.commit()

            return reaction is not None

        except Exception:
            db.rollback()
            raise

    @staticmethod
    def get_reactions(
        db: Session,
        message_id: int,
    ):
        statement = (
            select(MessageReaction)
            .where(MessageReaction.message_id == message_id)
            .order_by(MessageReaction.created_at)
        )

        return db.execute(statement).scalars().all()


    @staticmethod
    def update(
        db: Session,
        message: Message,
        message_data: MessageUpdate,
    ):
        try:
            message.content = message_data.content
            message.edited_at = datetime.now(timezone.utc)

            db.commit()

            return MessageRepository.get_by_id(db, message.id)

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

    @staticmethod
    def mark_delivered(
        db: Session,
        message_id: int,
        user_id: int,
    ):
        try:
            receipt = db.execute(
                select(MessageReceipt).where(
                    MessageReceipt.message_id == message_id,
                    MessageReceipt.user_id == user_id,
                )
            ).scalar_one_or_none()

            if receipt and receipt.delivered_at is None:
                receipt.delivered_at = datetime.now(timezone.utc)
                db.commit()
                db.refresh(receipt)

            return receipt

        except Exception:
            db.rollback()
            raise

    @staticmethod
    def mark_read(
        db: Session,
        message_id: int,
        user_id: int,
    ):
        try:
            receipt = db.execute(
                select(MessageReceipt).where(
                    MessageReceipt.message_id == message_id,
                    MessageReceipt.user_id == user_id,
                )
            ).scalar_one_or_none()

            if receipt:
                now = datetime.now(timezone.utc)

                if receipt.delivered_at is None:
                    receipt.delivered_at = now

                if receipt.read_at is None:
                    receipt.read_at = now

                db.commit()
                db.refresh(receipt)

            return receipt

        except Exception:
            db.rollback()
            raise

    
    @staticmethod
    def create_receipt(
        db: Session,
        message_id: int,
        user_id: int,
    ):
        try:
            receipt = MessageRepository.get_receipt(
                db,
                message_id,
                user_id,
            )

            if receipt is not None:
                return receipt

            receipt = MessageReceipt(
                message_id=message_id,
                user_id=user_id,
            )

            db.add(receipt)
            db.commit()

            return MessageRepository.get_receipt(
                db,
                message_id,
                user_id,
            )

        except Exception:
            db.rollback()
            raise


    @staticmethod
    def get_receipt(
        db: Session,
        message_id: int,
        user_id: int,
    ):
        statement = (
            select(MessageReceipt)
            .options(selectinload(MessageReceipt.user))
            .where(
                MessageReceipt.message_id == message_id,
                MessageReceipt.user_id == user_id,
            )
        )

        return db.execute(statement).scalar_one_or_none()
