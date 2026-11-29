
from sqlalchemy.orm import Session

from app.repositories.user_repository import UserRepository


class PresenceService:

    @staticmethod
    def mark_offline(
        db: Session,
        user_id: int
    ):

        user = UserRepository.get_by_id(
            db,
            user_id
        )

        if not user:
            return None

        return UserRepository.update_last_seen(
            db,
            user
        )

    @staticmethod
    def get_presence(
        db: Session,
        user_id: int,
        is_online: bool
    ):

        user = UserRepository.get_by_id(
            db,
            user_id
        )

        if not user:
            return None

        return {
            "user_id": user.id,
            "is_online": is_online,
            "last_seen": user.last_seen
        }
