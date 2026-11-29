from sqlalchemy.orm import Session

from app.services.conversation_service import ConversationService


class ConversationController:

    @staticmethod
    def create_conversation(
        db: Session,
        current_user_id: int,
        conversation_data
    ):
        return ConversationService.create_conversation(
            db,
            current_user_id,
            conversation_data
        )

    @staticmethod
    def get_conversation(
        db: Session,
        conversation_id: int,
        current_user_id: int
    ):
        return ConversationService.get_conversation(
            db,
            conversation_id,
            current_user_id
        )

    @staticmethod
    def get_user_conversations(
        db: Session,
        current_user_id: int
    ):
        return ConversationService.get_user_conversations(
            db,
            current_user_id
        )

    @staticmethod
    def add_member(
        db: Session,
        conversation_id: int,
        current_user_id: int,
        new_user_id: int
    ):
        return ConversationService.add_member(
            db,
            conversation_id,
            current_user_id,
            new_user_id
        )