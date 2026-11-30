from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.repositories.user_repository import UserRepository


class UserService:

    @staticmethod
    def get_user(db: Session, user_id: int):

        user = UserRepository.get_by_id(db, user_id)

        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )

        return user

    @staticmethod
    def get_all_users(
            db: Session,
            current_user_id: int,
            search: str | None = None,
            skip: int = 0,
            limit: int = 100
        ):

            return UserRepository.get_all(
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

        user = UserService.get_user(db, user_id)

        data = update_data.model_dump(exclude_unset=True)

        if not data:
            return user

        if "email" in data:
            existing = UserRepository.get_by_email(
                db, data["email"]
            )

            if existing and existing.id != user_id:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Email already in use"
                )

        if "username" in data:
            existing = UserRepository.get_by_username(
                db, data["username"]
            )

            if existing and existing.id != user_id:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Username already in use"
                )

        return UserRepository.update(
            db,
            user,
            data
        )