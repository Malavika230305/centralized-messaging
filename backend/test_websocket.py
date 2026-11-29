
import asyncio
import json
import httpx
import websockets


API_URL = "http://127.0.0.1:8000"
WS_URL = "ws://127.0.0.1:8000/ws"

GROUP_CONVERSATION_ID = 2

USERS = [
    {
        "name": "User 1",
        "email": "testuser1@example.com",
        "password": "Test@12345"
    },
    {
        "name": "User 2",
        "email": "testuser2@example.com",
        "password": "Test@12345"
    },
    {
        "name": "User 3",
        "email": "testuser3@example.com",
        "password": "Test@12345"
    }
]


async def login(client, user):
    response = await client.post(
        f"{API_URL}/api/v1/auth/login",
        json={
            "email": user["email"],
            "password": user["password"]
        }
    )

    response.raise_for_status()

    return response.json()["access_token"]


async def receive_message(websocket, user_name):
    response = await asyncio.wait_for(
        websocket.recv(),
        timeout=10
    )

    data = json.loads(response)

    print(f"\nMessage received by {user_name}:")
    print(json.dumps(data, indent=4))

    assert data["type"] == "new_message"
    assert data["data"]["conversation_id"] == GROUP_CONVERSATION_ID

    return data


async def test_group_websocket():

    async with httpx.AsyncClient() as client:

        tokens = []

        for user in USERS:
            token = await login(client, user)
            tokens.append(token)
            print(f"{user['name']} logged in successfully")

        urls = [
            f"{WS_URL}?token={token}"
            for token in tokens
        ]

        async with (
            websockets.connect(urls[0]) as user1,
            websockets.connect(urls[1]) as user2,
            websockets.connect(urls[2]) as user3
        ):

            print("\nAll three users connected successfully!")

            message = {
                "conversation_id": GROUP_CONVERSATION_ID,
                "content": "Hello everyone! This is a group WebSocket message."
            }

            await user1.send(json.dumps(message))

            print("\nUser 1 sent a group message.")

            results = await asyncio.gather(
                receive_message(user1, "User 1"),
                receive_message(user2, "User 2"),
                receive_message(user3, "User 3")
            )

            for result in results:
                assert (
                    result["data"]["content"]
                    == message["content"]
                )

            print("\nSUCCESS: All three users received the group message!")

    print("\nAll WebSocket connections closed.")


if __name__ == "__main__":
    asyncio.run(test_group_websocket())
