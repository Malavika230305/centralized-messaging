
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.dependencies import get_current_user

from app.schemas.conversation import (
    ConversationCreate,
    ConversationResponse,
)

from app.controllers.conversation_controller import ConversationController
from app.websocket.manager import manager


router = APIRouter(
    prefix="/conversations",
    tags=["Conversations"],
)


def conversation_event_data(conversation):
    return {
        "id": conversation.id,
        "name": conversation.name,
        "is_group": conversation.is_group,
        "created_at": (
            conversation.created_at.isoformat()
            if conversation.created_at
            else None
        ),
        "participant_ids": [
            participant.user_id
            for participant in conversation.participants
        ],
    }


@router.post(
    "/",
    response_model=ConversationResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_conversation(
    conversation_data: ConversationCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    conversation = ConversationController.create_conversation(
        db,
        current_user.id,
        conversation_data,
    )

    await manager.broadcast_to_users(
        {
            "type": "conversation_updated",
            "data": conversation_event_data(conversation),
        },
        [
            participant.user_id
            for participant in conversation.participants
        ],
    )

    return conversation


@router.get(
    "/",
    response_model=list[ConversationResponse],
)
def get_my_conversations(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return ConversationController.get_user_conversations(
        db,
        current_user.id,
    )


@router.get(
    "/{conversation_id}",
    response_model=ConversationResponse,
)
def get_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return ConversationController.get_conversation(
        db,
        conversation_id,
        current_user.id,
    )


@router.post(
    "/{conversation_id}/members/{new_user_id}",
    response_model=ConversationResponse,
)
async def add_group_member(
    conversation_id: int,
    new_user_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    conversation = ConversationController.add_member(
        db,
        conversation_id,
        current_user.id,
        new_user_id,
    )

    await manager.broadcast_to_users(
        {
            "type": "conversation_updated",
            "data": conversation_event_data(conversation),
        },
        [
            participant.user_id
            for participant in conversation.participants
        ],
    )

    return conversation


# PIN CONVERSATION
@router.put("/{conversation_id}/pin")
def pin_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    participant = ConversationController.update_pin_status(
        db,
        conversation_id,
        current_user.id,
        True,
    )

    return {
        "message": "Conversation pinned successfully",
        "is_pinned": participant.is_pinned,
    }


# UNPIN CONVERSATION
@router.delete("/{conversation_id}/pin")
def unpin_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    participant = ConversationController.update_pin_status(
        db,
        conversation_id,
        current_user.id,
        False,
    )

    return {
        "message": "Conversation unpinned successfully",
        "is_pinned": participant.is_pinned,
    }
