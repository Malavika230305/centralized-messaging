
from typing import List

from fastapi import APIRouter, Depends, Query, status
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.dependencies import get_current_user
from app.controllers.message_controller import MessageController
from app.schemas.message import (
    MessageCreate,
    MessageUpdate,
    MessageResponse,
)
from app.repositories.conversation_repository import ConversationRepository
from app.websocket.manager import manager


router = APIRouter(
    prefix="/messages",
    tags=["Messages"],
)


def serialize_message(message):
    return MessageResponse.model_validate(message).model_dump(
        mode="json"
    )


@router.post(
    "",
    response_model=MessageResponse,
    status_code=status.HTTP_201_CREATED,
)
async def send_message(
    message_data: MessageCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    message = MessageController.send_message(
        db,
        message_data,
        current_user,
    )

    conversation = ConversationRepository.get_by_id(
        db,
        message.conversation_id,
    )

    await manager.broadcast_to_users(
        {
            "type": "new_message",
            "data": serialize_message(message),
        },
        [p.user_id for p in conversation.participants],
    )

    return message


@router.get(
    "/conversation/{conversation_id}",
    response_model=List[MessageResponse],
)
def get_messages(
    conversation_id: int,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return MessageController.get_messages(
        db,
        conversation_id,
        current_user,
        skip,
        limit,
    )


@router.put(
    "/{message_id}",
    response_model=MessageResponse,
)
async def update_message(
    message_id: int,
    message_data: MessageUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    message = MessageController.update_message(
        db,
        message_id,
        message_data,
        current_user,
    )

    conversation = ConversationRepository.get_by_id(
        db,
        message.conversation_id,
    )

    await manager.broadcast_to_users(
        {
            "type": "message_updated",
            "data": serialize_message(message),
        },
        [p.user_id for p in conversation.participants],
    )

    return message


@router.delete(
    "/{message_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_message(
    message_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    conversation_id = MessageController.delete_message(
        db,
        message_id,
        current_user,
    )

    conversation = ConversationRepository.get_by_id(
        db,
        conversation_id,
    )

    if conversation:
        await manager.broadcast_to_users(
            {
                "type": "message_deleted",
                "message_id": message_id,
                "conversation_id": conversation_id,
            },
            [p.user_id for p in conversation.participants],
        )

    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/{message_id}/read",
    status_code=status.HTTP_200_OK,
)
async def mark_message_read(
    message_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    message, receipt = MessageController.mark_message_read(
        db,
        message_id,
        current_user,
    )

    conversation = ConversationRepository.get_by_id(
        db,
        message.conversation_id,
    )

    receipt_data = {
        "message_id": receipt.message_id,
        "user_id": receipt.user_id,
        "username": receipt.username,
        "delivered_at": (
            receipt.delivered_at.isoformat()
            if receipt.delivered_at else None
        ),
        "read_at": (
            receipt.read_at.isoformat()
            if receipt.read_at else None
        ),
    }

    await manager.broadcast_to_users(
        {
            "type": "message_read",
            "data": receipt_data,
        },
        [p.user_id for p in conversation.participants],
    )

    return receipt_data
