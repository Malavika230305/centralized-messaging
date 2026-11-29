from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User

from app.schemas.conversation import ConversationCreate, ConversationResponse
from app.controllers.conversation_controller import ConversationController


router = APIRouter(
    prefix="/conversations",
    tags=["Conversations"]
)


@router.post(
    "/",
    response_model=ConversationResponse,
    status_code=status.HTTP_201_CREATED
)
def create_conversation(
    conversation_data: ConversationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return ConversationController.create_conversation(
        db,
        current_user.id,
        conversation_data
    )


@router.get(
    "/",
    response_model=list[ConversationResponse]
)
def get_my_conversations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return ConversationController.get_user_conversations(
        db,
        current_user.id
    )


@router.get(
    "/{conversation_id}",
    response_model=ConversationResponse
)
def get_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return ConversationController.get_conversation(
        db,
        conversation_id,
        current_user.id
    )


@router.post(
    "/{conversation_id}/members/{new_user_id}",
    response_model=ConversationResponse
)
def add_group_member(
    conversation_id: int,
    new_user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return ConversationController.add_member(
        db,
        conversation_id,
        current_user.id,
        new_user_id
    )