from fastapi import WebSocket
from typing import Any
import logging


logger = logging.getLogger("centralized_messaging")


class ConnectionManager:

    def __init__(self):
        self.active_connections: dict[int, set[WebSocket]] = {}

    async def connect(
        self,
        websocket: WebSocket,
        user_id: int
    ):
        await websocket.accept()

        self.active_connections.setdefault(
            user_id,
            set()
        ).add(websocket)

        logger.info("User %s connected", user_id)

    def disconnect(
        self,
        websocket: WebSocket,
        user_id: int
    ):
        connections = self.active_connections.get(user_id)

        if not connections:
            return

        connections.discard(websocket)

        if not connections:
            self.active_connections.pop(user_id, None)

        logger.info("User %s disconnected", user_id)

    def is_online(self, user_id: int) -> bool:
        return bool(self.active_connections.get(user_id))

    def get_online_users(self) -> list[int]:
        return list(self.active_connections.keys())

    async def send_personal_message(
        self,
        message: Any,
        user_id: int
    ):
        connections = list(
            self.active_connections.get(user_id, set())
        )

        for connection in connections:
            try:
                await connection.send_json(message)

            except Exception:
                self.disconnect(connection, user_id)

    async def broadcast_to_users(
        self,
        message: Any,
        user_ids: list[int],
        exclude_user_id: int | None = None
    ):
        for user_id in set(user_ids):

            if user_id == exclude_user_id:
                continue

            await self.send_personal_message(
                message,
                user_id
            )


# Shared application instance
manager = ConnectionManager()