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
    MessageResponse
)


router = APIRouter(
    prefix="/messages",
    tags=["Messages"]
)


@router.post(
    "",
    response_model=MessageResponse,
    status_code=status.HTTP_201_CREATED
)
def send_message(
    message_data: MessageCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return MessageController.send_message(
        db,
        message_data,
        current_user
    )


@router.get(
    "/conversation/{conversation_id}",
    response_model=List[MessageResponse]
)
def get_messages(
    conversation_id: int,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return MessageController.get_messages(
        db,
        conversation_id,
        current_user,
        skip,
        limit
    )


@router.put(
    "/{message_id}",
    response_model=MessageResponse
)
def update_message(
    message_id: int,
    message_data: MessageUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return MessageController.update_message(
        db,
        message_id,
        message_data,
        current_user
    )


@router.delete(
    "/{message_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def delete_message(
    message_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    MessageController.delete_message(
        db,
        message_id,
        current_user
    )

    return Response(status_code=status.HTTP_204_NO_CONTENT)