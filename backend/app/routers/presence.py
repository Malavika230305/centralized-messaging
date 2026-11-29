
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.user import UserPresenceResponse
from app.controllers.user_controller import UserController
from app.websocket.manager import manager


router = APIRouter(
    prefix="/presence",
    tags=["User Presence"]
)


@router.get(
    "/{user_id}",
    response_model=UserPresenceResponse
)
def get_user_presence(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    presence = UserController.get_presence(
        db,
        user_id,
        manager.is_online(user_id)
    )

    if not presence:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    return presence
