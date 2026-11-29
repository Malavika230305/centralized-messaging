def register_user(client, username, email):

    client.post(
        "/api/v1/auth/register",
        json={
            "username": username,
            "email": email,
            "password": "TestPassword123"
        }
    )

    login = client.post(
        "/api/v1/auth/login",
        json={
            "email": email,
            "password": "TestPassword123"
        }
    )

    return login.json()["access_token"]


def test_send_and_get_message(client):

    token1 = register_user(
        client,
        "sender",
        "sender@example.com"
    )

    token2 = register_user(
        client,
        "receiver",
        "receiver@example.com"
    )

    headers = {
        "Authorization": f"Bearer {token1}"
    }

    users = client.get(
        "/api/v1/users/",
        headers=headers
    ).json()

    receiver_id = next(
        user["id"]
        for user in users
        if user["username"] == "receiver"
    )

    conversation = client.post(
        "/api/v1/conversations/",
        headers=headers,
        json={
            "is_group": False,
            "participant_ids": [receiver_id]
        }
    )

    conversation_id = conversation.json()["id"]

    message_response = client.post(
        "/api/v1/messages/",
        headers=headers,
        json={
            "conversation_id": conversation_id,
            "content": "Hello! This is a test message."
        }
    )

    assert message_response.status_code == 201

    history_response = client.get(
        f"/api/v1/messages/conversation/{conversation_id}",
        headers=headers
    )

    assert history_response.status_code == 200
    assert len(history_response.json()) == 1
    assert history_response.json()[0]["content"] == (
        "Hello! This is a test message."
    )