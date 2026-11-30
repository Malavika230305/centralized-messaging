
from sqlalchemy import select, func
from sqlalchemy.orm import Session, selectinload,aliased

from app.models.conversation import Conversation
from app.models.participant import Participant
from app.models.message import Message
from app.models.message_receipt import MessageReceipt

class ConversationRepository:

    @staticmethod
    def create(
        db: Session,
        conversation_data: dict
    ) -> Conversation:

        conversation = Conversation(**conversation_data)

        db.add(conversation)
        db.flush()

        return conversation

    @staticmethod
    def create_with_participants(
        db: Session,
        conversation_data: dict,
        participant_ids: list[int]
    ) -> Conversation:

        try:
            conversation = Conversation(**conversation_data)

            db.add(conversation)
            db.flush()

            participants = [
                Participant(
                    conversation_id=conversation.id,
                    user_id=user_id
                )
                for user_id in participant_ids
            ]

            db.add_all(participants)
            db.commit()

            return ConversationRepository.get_by_id(
                db,
                conversation.id
            )

        except Exception:
            db.rollback()
            raise

    @staticmethod
    def get_by_id(
        db: Session,
        conversation_id: int
    ) -> Conversation | None:

        statement = (
            select(Conversation)
            .options(
                selectinload(Conversation.participants)
            )
            .where(Conversation.id == conversation_id)
        )

        return db.scalar(statement)

    @staticmethod
    def get_user_conversations(
        db: Session,
        user_id: int
    ) -> list[Conversation]:

        statement = (
            select(Conversation)
            .join(Participant)
            .options(
                selectinload(Conversation.participants)
            )
            .where(Participant.user_id == user_id)
            .order_by(Conversation.created_at.desc())
        )

        return list(
            db.scalars(statement).unique().all()
        )

    @staticmethod
    def get_one_to_one(db, user_id_1: int, user_id_2: int):
        participant_1 = aliased(Participant)
        participant_2 = aliased(Participant)

        participant_count = (
            select(
                Participant.conversation_id,
                func.count(Participant.user_id).label("total")
            )
            .group_by(Participant.conversation_id)
            .subquery()
        )

        statement = (
            select(Conversation)
            .join(
                participant_1,
                participant_1.conversation_id == Conversation.id
            )
            .join(
                participant_2,
                participant_2.conversation_id == Conversation.id
            )
            .join(
                participant_count,
                participant_count.c.conversation_id == Conversation.id
            )
            .where(
                Conversation.is_group.is_(False),
                participant_1.user_id == user_id_1,
                participant_2.user_id == user_id_2,
                participant_count.c.total == 2
            )
        )

        return db.execute(statement).scalars().first()

    @staticmethod
    def add_participant(
        db: Session,
        conversation_id: int,
        user_id: int
    ) -> Participant:

        participant = Participant(
            conversation_id=conversation_id,
            user_id=user_id
        )

        db.add(participant)
        db.commit()
        db.refresh(participant)

        return participant

    @staticmethod
    def get_participant(
        db: Session,
        conversation_id: int,
        user_id: int
    ) -> Participant | None:

        statement = select(Participant).where(
            Participant.conversation_id == conversation_id,
            Participant.user_id == user_id
        )

        return db.scalar(statement)

    @staticmethod
    def update_pin_status(
            db: Session,
            conversation_id: int,
            user_id: int,
            is_pinned: bool
        ) -> Participant | None:

            participant = ConversationRepository.get_participant(
                db,
                conversation_id,
                user_id
            )

            if not participant:
                return None

            participant.is_pinned = is_pinned

            db.commit()
            db.refresh(participant)

            return participant

    @staticmethod
    def remove_participant(
        db: Session,
        participant: Participant
    ) -> None:

        db.delete(participant)
        db.commit()

        @staticmethod
        def update_pin_status(
            db: Session,
            conversation_id: int,
            user_id: int,
            is_pinned: bool
        ) -> Participant | None:

            participant = ConversationRepository.get_participant(
                db,
                conversation_id,
                user_id
            )

            if not participant:
                return None

            participant.is_pinned = is_pinned

            db.commit()
            db.refresh(participant)

            return participant

    @staticmethod
    def get_unread_count(
            db: Session,
            conversation_id: int,
            user_id: int,
        ) -> int:

            statement = (
                select(func.count(MessageReceipt.id))
                .join(
                    Message,
                    Message.id == MessageReceipt.message_id,
                )
                .where(
                    Message.conversation_id == conversation_id,
                    MessageReceipt.user_id == user_id,
                    MessageReceipt.read_at.is_(None),
                )
            )

            return db.scalar(statement) or 0