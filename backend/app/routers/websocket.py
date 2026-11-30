
from fastapi import (
    APIRouter,
    WebSocket,
    WebSocketDisconnect,
    Depends,
    HTTPException,
)
from sqlalchemy.orm import Session
from pydantic import ValidationError

from app.database import get_db
from app.core.security import decode_access_token
from app.repositories.user_repository import UserRepository
from app.repositories.conversation_repository import ConversationRepository
from app.repositories.message_repository import MessageRepository
from app.services.message_service import MessageService
from app.schemas.message import (
    MessageCreate,
    MessageUpdate,
    MessageResponse,
)
from app.websocket.manager import manager
from app.services.presence_service import PresenceService


router = APIRouter(tags=["WebSocket"])
ALLOWED_REACTIONS = {
    "👍", "❤️", "😂", "😮", "😢", "🙏", "🔥", "👏"
}

def serialize_message(message):
    return MessageResponse.model_validate(message).model_dump(
        mode="json"
    )


@router.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    token: str,
    db: Session = Depends(get_db),
):
    payload = decode_access_token(token)

    if payload is None:
        await websocket.close(code=1008)
        return

    try:
        user_id = int(payload.get("sub"))
    except (TypeError, ValueError):
        await websocket.close(code=1008)
        return

    user = UserRepository.get_by_id(db, user_id)

    if user is None or not user.is_active:
        await websocket.close(code=1008)
        return

    was_online = manager.is_online(user_id)

    await manager.connect(websocket, user_id)

    try:
        await websocket.send_json({
            "type": "connection",
            "status": "connected",
            "user_id": user_id,
        })

        await websocket.send_json({
            "type": "presence_snapshot",
            "online_user_ids": manager.get_online_users(),
        })

        if not was_online:
            await manager.broadcast_to_all({
                "type": "presence",
                "user_id": user_id,
                "is_online": True,
            })

        while True:
            data = await websocket.receive_json()

            action = data.get("type", "send_message")


            # ----------------------------------
            # TYPING INDICATOR
            # ----------------------------------
            if action == "typing":

                try:
                    conversation_id = int(data["conversation_id"])
                    is_typing = data.get("is_typing")

                    if not isinstance(is_typing, bool):
                        raise ValueError("Invalid typing status")

                    participant = ConversationRepository.get_participant(
                        db,
                        conversation_id,
                        user_id,
                    )

                    if participant is None:
                        await websocket.send_json({
                            "type": "error",
                            "message": "You are not a participant in this conversation",
                        })
                        continue

                    conversation = ConversationRepository.get_by_id(
                        db,
                        conversation_id,
                    )

                    if conversation is None:
                        continue

                    await manager.broadcast_to_users(
                        {
                            "type": "typing",
                            "data": {
                                "conversation_id": conversation_id,
                                "user_id": user_id,
                                "username": user.username,
                                "is_typing": is_typing,
                            },
                        },
                        [
                            item.user_id
                            for item in conversation.participants
                        ],
                        exclude_user_id=user_id,
                    )

                except (KeyError, ValueError, TypeError):
                    await websocket.send_json({
                        "type": "error",
                        "message": "Invalid typing event data",
                    })

                continue


            
            # ----------------------------------
            # MESSAGE REACTIONS
            # ----------------------------------
            if action in ("react_message", "remove_reaction"):

                try:
                    message_id = int(data["message_id"])

                    if action == "react_message":
                        emoji = data.get("emoji")

                        if emoji not in ALLOWED_REACTIONS:
                            raise ValueError("Invalid reaction emoji")

                        reaction = MessageService.react_to_message(
                            db,
                            message_id,
                            user_id,
                            emoji,
                        )

                        event_type = "reaction_added"

                        event_data = {
                            "message_id": message_id,
                            "user_id": user_id,
                            "emoji": reaction.emoji,
                        }

                    else:
                        MessageService.remove_message_reaction(
                            db,
                            message_id,
                            user_id,
                        )

                        event_type = "reaction_removed"

                        event_data = {
                            "message_id": message_id,
                            "user_id": user_id,
                        }

                    await manager.broadcast_to_users(
                        {
                            "type": event_type,
                            "data": serialize_message(message),
                        },
                        [
                            participant.user_id
                            for participant in conversation.participants
                        ],
                    )

                    conversation = ConversationRepository.get_by_id(
                        db,
                        message.conversation_id,
                    )

                    await manager.broadcast_to_users(
                        {
                            "type": event_type,
                            "data": event_data,
                        },
                        [
                            participant.user_id
                            for participant in conversation.participants
                        ],
                    )

                except (KeyError, ValueError, TypeError):
                    await websocket.send_json({
                        "type": "error",
                        "message": "Invalid reaction data",
                    })

                except HTTPException as exc:
                    await websocket.send_json({
                        "type": "error",
                        "message": exc.detail,
                    })

                continue


            # ----------------------------------
            # SEND MESSAGE
            # ----------------------------------
            if action == "send_message":

                try:
                    message_data = MessageCreate.model_validate(data)

                except ValidationError:
                    await websocket.send_json({
                        "type": "error",
                        "message": "Invalid message data",
                    })
                    continue

                try:
                    message = MessageService.send_message(
                        db,
                        message_data,
                        user_id,
                    )

                except HTTPException as exc:
                    await websocket.send_json({
                        "type": "error",
                        "message": exc.detail,
                    })
                    continue

                conversation = ConversationRepository.get_by_id(
                    db,
                    message.conversation_id,
                )

                if conversation is None:
                    await websocket.send_json({
                        "type": "error",
                        "message": "Conversation not found",
                    })
                    continue

                # Mark online recipients as delivered.
                for participant in conversation.participants:

                    if (
                        participant.user_id != user_id
                        and manager.is_online(participant.user_id)
                    ):
                        MessageRepository.mark_delivered(
                            db,
                            message.id,
                            participant.user_id,
                        )

                message = MessageRepository.get_by_id(
                    db,
                    message.id,
                )

                await manager.broadcast_to_users(
                    {
                        "type": "new_message",
                        "data": serialize_message(message),
                    },
                    [
                        participant.user_id
                        for participant in conversation.participants
                    ],
                )

                continue

            # ----------------------------------
            # EDIT MESSAGE
            # ----------------------------------
            if action == "edit_message":

                try:
                    message_id = int(data["message_id"])

                    update_data = MessageUpdate.model_validate({
                        "content": data["content"],
                    })

                    message = MessageService.update_message(
                        db,
                        message_id,
                        user_id,
                        update_data,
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
                        [
                            participant.user_id
                            for participant in conversation.participants
                        ],
                    )

                except (KeyError, ValueError, ValidationError) as exc:
                    await websocket.send_json({
                        "type": "error",
                        "message": "Invalid edit message data",
                    })

                except HTTPException as exc:
                    await websocket.send_json({
                        "type": "error",
                        "message": exc.detail,
                    })

                continue

            # ----------------------------------
            # DELETE MESSAGE
            # ----------------------------------
            if action == "delete_message":

                try:
                    message_id = int(data["message_id"])

                    conversation_id = MessageService.delete_message(
                        db,
                        message_id,
                        user_id,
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
                            [
                                participant.user_id
                                for participant in conversation.participants
                            ],
                        )

                except (KeyError, ValueError):
                    await websocket.send_json({
                        "type": "error",
                        "message": "Invalid delete message data",
                    })

                except HTTPException as exc:
                    await websocket.send_json({
                        "type": "error",
                        "message": exc.detail,
                    })

                continue

            # ----------------------------------
            # MARK MESSAGE AS READ
            # ----------------------------------
            if action == "read_message":

                try:
                    message_id = int(data["message_id"])

                    message, receipt = MessageService.mark_message_read(
                        db,
                        message_id,
                        user_id,
                    )

                    if receipt is None:
                        continue

                    conversation = ConversationRepository.get_by_id(
                        db,
                        message.conversation_id,
                    )

                    await manager.broadcast_to_users(
                        {
                            "type": "message_read",
                            "data": {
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
                            },
                        },
                        [
                            participant.user_id
                            for participant in conversation.participants
                        ],
                    )

                except (KeyError, ValueError):
                    await websocket.send_json({
                        "type": "error",
                        "message": "Invalid read receipt data",
                    })

                except HTTPException as exc:
                    await websocket.send_json({
                        "type": "error",
                        "message": exc.detail,
                    })

                continue

            # ----------------------------------
            # UNSUPPORTED EVENT
            # ----------------------------------
            await websocket.send_json({
                "type": "error",
                "message": "Unsupported WebSocket event",
            })

    except WebSocketDisconnect:
        pass

    finally:
        manager.disconnect(websocket, user_id)

        if not manager.is_online(user_id):
            PresenceService.mark_offline(db, user_id)

            await manager.broadcast_to_all({
                "type": "presence",
                "user_id": user_id,
                "is_online": False,
            })
