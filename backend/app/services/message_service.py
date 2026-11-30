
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
        sender_id: int,
    ):
        conversation = ConversationRepository.get_by_id(
            db,
            message_data.conversation_id,
        )

        if conversation is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversation not found",
            )

        participant = ConversationRepository.get_participant(
            db,
            message_data.conversation_id,
            sender_id,
        )

        if participant is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not a participant in this conversation",
            )

        recipient_ids = [
            item.user_id
            for item in conversation.participants
            if item.user_id != sender_id
        ]

        return MessageRepository.create(
            db,
            message_data,
            sender_id,
            recipient_ids,
        )

    @staticmethod
    def get_messages(
        db: Session,
        conversation_id: int,
        user_id: int,
        skip: int = 0,
        limit: int = 50,
    ):
        participant = ConversationRepository.get_participant(
            db,
            conversation_id,
            user_id,
        )

        if participant is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not allowed to view these messages",
            )

        return MessageRepository.get_conversation_messages(
            db,
            conversation_id,
            skip,
            limit,
        )


    
    @staticmethod
    def react_to_message(
        db: Session,
        message_id: int,
        user_id: int,
        emoji: str,
    ):
        message = MessageRepository.get_by_id(db, message_id)

        if message is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Message not found",
            )

        participant = ConversationRepository.get_participant(
            db,
            message.conversation_id,
            user_id,
        )

        if participant is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not a participant in this conversation",
            )

        return MessageRepository.add_or_update_reaction(
            db,
            message_id,
            user_id,
            emoji,
        )

    @staticmethod
    def remove_message_reaction(
        db: Session,
        message_id: int,
        user_id: int,
    ):
        message = MessageRepository.get_by_id(db, message_id)

        if message is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Message not found",
            )

        participant = ConversationRepository.get_participant(
            db,
            message.conversation_id,
            user_id,
        )

        if participant is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not a participant in this conversation",
            )

        return MessageRepository.remove_reaction(
            db,
            message_id,
            user_id,
        )


    @staticmethod
    def update_message(
        db: Session,
        message_id: int,
        user_id: int,
        message_data: MessageUpdate,
    ):
        message = MessageRepository.get_by_id(db, message_id)

        if message is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Message not found",
            )

        if message.sender_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only edit your own messages",
            )

        return MessageRepository.update(
            db,
            message,
            message_data,
        )

    @staticmethod
    def delete_message(
        db: Session,
        message_id: int,
        user_id: int,
    ):
        message = MessageRepository.get_by_id(db, message_id)

        if message is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Message not found",
            )

        if message.sender_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only delete your own messages",
            )

        conversation_id = message.conversation_id

        MessageRepository.delete(db, message)

        return conversation_id

    @staticmethod
    def mark_message_read(
        db: Session,
        message_id: int,
        user_id: int,
    ):
        message = MessageRepository.get_by_id(db, message_id)

        if message is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Message not found",
            )

        if message.sender_id == user_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You cannot mark your own message as read",
            )

        participant = ConversationRepository.get_participant(
            db,
            message.conversation_id,
            user_id,
        )

        if participant is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not a participant in this conversation",
            )

        # Ignore messages sent before this user joined.
        if message.created_at and participant.joined_at:
            if message.created_at < participant.joined_at:
                return message, None

        receipt = MessageRepository.mark_read(
            db,
            message_id,
            user_id,
        )

        # Older messages may not have receipt records.
        if receipt is None:
            return message, None

        return message, receipt
