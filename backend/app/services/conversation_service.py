
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.repositories.user_repository import UserRepository
from app.repositories.conversation_repository import ConversationRepository


class ConversationService:

    @staticmethod
    def create_conversation(
        db: Session,
        current_user_id: int,
        conversation_data
    ):

        participant_ids = conversation_data.participant_ids

        # Validate current user
        current_user = UserRepository.get_by_id(
            db,
            current_user_id
        )

        if not current_user or not current_user.is_active:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Current user is invalid or inactive"
            )

        # Validate other participants
        for user_id in participant_ids:

            if user_id == current_user_id:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="You cannot add yourself as another participant"
                )

            user = UserRepository.get_by_id(db, user_id)

            if not user or not user.is_active:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Active user {user_id} not found"
                )

        # Prevent duplicate one-to-one conversations
        if not conversation_data.is_group:

            existing = ConversationRepository.get_one_to_one(
                db,
                current_user_id,
                participant_ids[0]
            )

            if existing:
                return existing

        # Create conversation and all participants atomically
        all_participant_ids = [
            current_user_id,
            *participant_ids
        ]

        try:
            conversation = (
                ConversationRepository.create_with_participants(
                    db,
                    {
                        "name": conversation_data.name,
                        "is_group": conversation_data.is_group
                    },
                    all_participant_ids
                )
            )

            return conversation

        except Exception:
            db.rollback()
            raise

    @staticmethod
    def get_conversation(
        db: Session,
        conversation_id: int,
        current_user_id: int
    ):

        conversation = ConversationRepository.get_by_id(
            db,
            conversation_id
        )

        if not conversation:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversation not found"
            )

        participant = ConversationRepository.get_participant(
            db,
            conversation_id,
            current_user_id
        )

        if not participant:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not a participant of this conversation"
            )

        return conversation

    @staticmethod
    def get_user_conversations(
            db: Session,
            current_user_id: int
        ):

            conversations = ConversationRepository.get_user_conversations(
                db,
                current_user_id
            )

            for conversation in conversations:

                # Get current user's participant record
                participant = ConversationRepository.get_participant(
                    db,
                    conversation.id,
                    current_user_id
                )

                # Attach current user's pin status
                conversation.is_pinned = (
                    participant.is_pinned if participant else False
                )

                # Attach unread message count
                conversation.unread_count = (
                    ConversationRepository.get_unread_count(
                        db,
                        conversation.id,
                        current_user_id
                    )
                )

            return conversations

    @staticmethod
    def add_member(
        db: Session,
        conversation_id: int,
        current_user_id: int,
        new_user_id: int
    ):

        conversation = ConversationService.get_conversation(
            db,
            conversation_id,
            current_user_id
        )

        if not conversation.is_group:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Members can only be added to group conversations"
            )

        new_user = UserRepository.get_by_id(
            db,
            new_user_id
        )

        if not new_user or not new_user.is_active:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found or inactive"
            )

        existing = ConversationRepository.get_participant(
            db,
            conversation_id,
            new_user_id
        )

        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="User is already a participant"
            )

        ConversationRepository.add_participant(
            db,
            conversation_id,
            new_user_id
        )

        return ConversationRepository.get_by_id(
            db,
            conversation_id
        )
