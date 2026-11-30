from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.user import User


class UserRepository:

    @staticmethod
    def create(db: Session, user_data: dict) -> User:
        user = User(**user_data)

        db.add(user)
        db.commit()
        db.refresh(user)

        return user

    @staticmethod
    def get_by_id(db: Session, user_id: int) -> User | None:
        return db.get(User, user_id)

    @staticmethod
    def get_by_email(db: Session, email: str) -> User | None:
        statement = select(User).where(User.email == email)

        return db.scalar(statement)

    @staticmethod
    def get_by_username(
        db: Session,
        username: str
    ) -> User | None:

        statement = select(User).where(
            User.username == username
        )

        return db.scalar(statement)

    @staticmethod
    def get_all(
            db: Session,
            current_user_id: int,
            search: str | None = None,
            skip: int = 0,
            limit: int = 100
        ) -> list[User]:

            statement = select(User).where(
                User.is_active.is_(True),
                User.id != current_user_id
            )

            if search and search.strip():
                search_term = f"%{search.strip()}%"
                statement = statement.where(
                    User.username.ilike(search_term) |
                    User.email.ilike(search_term)
                )

            statement = (
                statement
                .order_by(User.username)
                .offset(skip)
                .limit(limit)
            )

            return list(db.scalars(statement).all())

    @staticmethod
    def update(
        db: Session,
        user: User,
        update_data: dict
    ) -> User:

        for key, value in update_data.items():
            setattr(user, key, value)

        db.commit()
        db.refresh(user)

        return user

    @staticmethod
    def update_last_seen(
        db: Session,
        user: User
    ) -> User:

        from datetime import datetime, timezone

        user.last_seen = datetime.now(timezone.utc)

        db.commit()
        db.refresh(user)

        return user