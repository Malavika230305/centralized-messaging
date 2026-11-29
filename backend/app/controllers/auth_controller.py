from sqlalchemy.orm import Session

from app.services.auth_service import AuthService
from app.schemas.auth import UserRegister, UserLogin


class AuthController:

    @staticmethod
    def register(
        db: Session,
        user_data: UserRegister
    ):
        return AuthService.register(db, user_data)

    @staticmethod
    def login(
        db: Session,
        login_data: UserLogin
    ):
        return AuthService.login(db, login_data)