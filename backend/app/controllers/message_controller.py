
from sqlalchemy.orm import Session

from app.services.message_service import MessageService
from app.schemas.message import MessageCreate, MessageUpdate


class MessageController:

    @staticmethod
    def send_message(db: Session, message_data: MessageCreate, current_user):
        return MessageService.send_message(
            db,
            message_data,
            current_user.id,
        )

    @staticmethod
    def get_messages(
        db: Session,
        conversation_id: int,
        current_user,
        skip: int = 0,
        limit: int = 50,
    ):
        return MessageService.get_messages(
            db,
            conversation_id,
            current_user.id,
            skip,
            limit,
        )

    @staticmethod
    def update_message(
        db: Session,
        message_id: int,
        message_data: MessageUpdate,
        current_user,
    ):
        return MessageService.update_message(
            db,
            message_id,
            current_user.id,
            message_data,
        )

    @staticmethod
    def delete_message(db: Session, message_id: int, current_user):
        return MessageService.delete_message(
            db,
            message_id,
            current_user.id,
        )

    @staticmethod
    def mark_message_read(db: Session, message_id: int, current_user):
        return MessageService.mark_message_read(
            db,
            message_id,
            current_user.id,
        )
