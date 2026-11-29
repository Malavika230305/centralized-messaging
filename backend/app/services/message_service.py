from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.repositories.message_repository import MessageRepository
from app.repositories.conversation_repository import ConversationRepository
from app.schemas.message import MessageCreate, MessageUpdate


class MessageService:

    @staticmethod
    def send_message(
        db: Session,
        message_data: MessageCreate,
        sender_id: int
    ):
        participant = ConversationRepository.get_participant(
            db,
            message_data.conversation_id,
            sender_id
        )

        if participant is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not a participant in this conversation"
            )

        return MessageRepository.create(
            db,
            message_data,
            sender_id
        )

    @staticmethod
    def get_messages(
        db: Session,
        conversation_id: int,
        user_id: int,
        skip: int = 0,
        limit: int = 50
    ):
        participant = ConversationRepository.get_participant(
            db,
            conversation_id,
            user_id
        )

        if participant is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not allowed to view these messages"
            )

        return MessageRepository.get_conversation_messages(
            db,
            conversation_id,
            skip,
            limit
        )

    @staticmethod
    def update_message(
        db: Session,
        message_id: int,
        user_id: int,
        message_data: MessageUpdate
    ):
        message = MessageRepository.get_by_id(db, message_id)

        if message is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Message not found"
            )

        if message.sender_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only edit your own messages"
            )

        return MessageRepository.update(
            db,
            message,
            message_data
        )

    @staticmethod
    def delete_message(
        db: Session,
        message_id: int,
        user_id: int
    ):
        message = MessageRepository.get_by_id(db, message_id)

        if message is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Message not found"
            )

        if message.sender_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only delete your own messages"
            )

        return MessageRepository.delete(db, message)