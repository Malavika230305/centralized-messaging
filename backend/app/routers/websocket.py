from fastapi import (
    APIRouter,
    WebSocket,
    WebSocketDisconnect,
    Depends
)
from sqlalchemy.orm import Session
from pydantic import ValidationError

from app.database import get_db
from app.core.security import decode_access_token
from app.repositories.user_repository import UserRepository
from app.repositories.conversation_repository import ConversationRepository
from app.repositories.message_repository import MessageRepository
from app.schemas.message import MessageCreate, MessageResponse
from app.websocket.manager import manager
from app.services.presence_service import PresenceService


router = APIRouter(tags=["WebSocket"])


@router.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    token: str,
    db: Session = Depends(get_db)
):
    # 1. Validate JWT token
    payload = decode_access_token(token)

    if payload is None:
        await websocket.close(code=1008)
        return

    try:
        user_id = int(payload.get("sub"))
    except (TypeError, ValueError):
        await websocket.close(code=1008)
        return

    # 2. Validate user
    user = UserRepository.get_by_id(db, user_id)

    if user is None or not user.is_active:
        await websocket.close(code=1008)
        return

    # 3. Accept connection
    await manager.connect(websocket, user_id)

    try:
        # Send connection acknowledgement
        await websocket.send_json({
            "type": "connection",
            "status": "connected",
            "user_id": user_id
        })

        while True:

            # Receive incoming WebSocket message
            data = await websocket.receive_json()

            # 4. Validate message
            try:
                message_data = MessageCreate.model_validate(data)

            except ValidationError:
                await websocket.send_json({
                    "type": "error",
                    "message": "Invalid message data"
                })
                continue

            # 5. Check conversation
            conversation = ConversationRepository.get_by_id(
                db,
                message_data.conversation_id
            )

            if conversation is None:
                await websocket.send_json({
                    "type": "error",
                    "message": "Conversation not found"
                })
                continue

            # 6. Check participant
            participant = ConversationRepository.get_participant(
                db,
                message_data.conversation_id,
                user_id
            )

            if participant is None:
                await websocket.send_json({
                    "type": "error",
                    "message": "You are not a participant"
                })
                continue

            # 7. Save message
            message = MessageRepository.create(
                db,
                message_data,
                user_id
            )

            if message is None:
                await websocket.send_json({
                    "type": "error",
                    "message": "Message could not be saved"
                })
                continue

            # 8. Prepare response
            response = MessageResponse.model_validate(
                message
            ).model_dump(mode="json")

            # 9. Broadcast message
            await manager.broadcast_to_users(
                {
                    "type": "new_message",
                    "data": response
                },
                [p.user_id for p in conversation.participants]
            )

    except WebSocketDisconnect:
        pass

    finally:
        # 10. Disconnect user
        manager.disconnect(websocket, user_id)

        if not manager.is_online(user_id):
            PresenceService.mark_offline(db, user_id)