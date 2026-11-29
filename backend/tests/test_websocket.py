
import pytest

from starlette.websockets import WebSocketDisconnect

from app.websocket.manager import manager


def test_websocket_rejects_invalid_token(client):

    with pytest.raises(WebSocketDisconnect) as exc_info:
        with client.websocket_connect(
            "/ws?token=invalid-token"
        ):
            pass

    assert exc_info.value.code == 1008


def test_websocket_authenticated_connection(client):

    # Register a test user in SQLite
    register_response = client.post(
        "/api/v1/auth/register",
        json={
            "username": "socketuser",
            "email": "socket@example.com",
            "password": "TestPassword123"
        }
    )

    assert register_response.status_code == 201

    # Login
    login_response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "socket@example.com",
            "password": "TestPassword123"
        }
    )

    assert login_response.status_code == 200

    token = login_response.json()["access_token"]

    # Establish authenticated WebSocket connection
    with client.websocket_connect(
        f"/ws?token={token}"
    ) as websocket:

        response = websocket.receive_json()

        assert response["type"] == "connection"
        assert response["status"] == "connected"

        user_id = response["user_id"]

        assert manager.is_online(user_id) is True

    # Verify disconnection
    assert manager.is_online(user_id) is False
