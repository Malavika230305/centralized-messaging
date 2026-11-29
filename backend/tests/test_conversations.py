def register_and_login(client, username, email):
    client.post(
        "/api/v1/auth/register",
        json={
            "username": username,
            "email": email,
            "password": "TestPassword123"
        }
    )

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": email,
            "password": "TestPassword123"
        }
    )

    return response.json()["access_token"]


def test_create_one_to_one_conversation(client):

    token1 = register_and_login(
        client,
        "userone",
        "userone@example.com"
    )

    token2 = register_and_login(
        client,
        "usertwo",
        "usertwo@example.com"
    )

    headers = {
        "Authorization": f"Bearer {token1}"
    }

    users_response = client.get(
        "/api/v1/users/",
        headers=headers
    )

    second_user_id = next(
        user["id"]
        for user in users_response.json()
        if user["username"] == "usertwo"
    )

    response = client.post(
        "/api/v1/conversations/",
        headers=headers,
        json={
            "is_group": False,
            "participant_ids": [second_user_id]
        }
    )

    assert response.status_code == 201
    assert response.json()["is_group"] is False


def test_create_group_conversation(client):

    token1 = register_and_login(
        client,
        "userone",
        "userone@example.com"
    )

    register_and_login(
        client,
        "usertwo",
        "usertwo@example.com"
    )

    register_and_login(
        client,
        "userthree",
        "userthree@example.com"
    )

    headers = {
        "Authorization": f"Bearer {token1}"
    }

    users = client.get(
        "/api/v1/users/",
        headers=headers
    ).json()

    participant_ids = [
        user["id"]
        for user in users
        if user["username"] in ["usertwo", "userthree"]
    ]

    response = client.post(
        "/api/v1/conversations/",
        headers=headers,
        json={
            "name": "Development Team",
            "is_group": True,
            "participant_ids": participant_ids
        }
    )

    assert response.status_code == 201
    assert response.json()["is_group"] is True
    assert response.json()["name"] == "Development Team"