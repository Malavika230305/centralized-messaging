
from sqlalchemy.orm import Session

from app.services.user_service import UserService
from app.services.presence_service import PresenceService


class UserController:

    @staticmethod
    def get_user(
        db: Session,
        user_id: int
    ):
        return UserService.get_user(
            db,
            user_id
        )

    @staticmethod
    def get_all_users(
            db: Session,
            current_user_id: int,
            search: str | None = None,
            skip: int = 0,
            limit: int = 100
        ):
            return UserService.get_all_users(
                db,
                current_user_id=current_user_id,
                search=search,
                skip=skip,
                limit=limit
            )

    @staticmethod
    def update_profile(
        db: Session,
        user_id: int,
        update_data
    ):
        return UserService.update_profile(
            db,
            user_id,
            update_data
        )

    @staticmethod
    def get_presence(
        db: Session,
        user_id: int,
        is_online: bool
    ):
        return PresenceService.get_presence(
            db,
            user_id,
            is_online
        )
