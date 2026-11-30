def test_register_parent_creates_account(client):
    response = client.post(
        "/api/v1/auth/register",
        json={"email": "parent@example.com", "password": "secure-password", "name": "Parent"},
    )
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "parent@example.com"
    assert data["name"] == "Parent"
    assert "id" in data
    assert "hashed_password" not in data


def test_register_duplicate_email_fails(client):
    client.post(
        "/api/v1/auth/register",
        json={"email": "parent@example.com", "password": "secure-password", "name": "Parent"},
    )
    response = client.post(
        "/api/v1/auth/register",
        json={"email": "parent@example.com", "password": "another-password", "name": "Parent 2"},
    )
    assert response.status_code == 409


def test_login_with_valid_credentials_returns_token(client):
    client.post(
        "/api/v1/auth/register",
        json={"email": "parent@example.com", "password": "secure-password", "name": "Parent"},
    )
    response = client.post(
        "/api/v1/auth/login",
        data={"username": "parent@example.com", "password": "secure-password"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"


def test_login_with_invalid_credentials_fails(client):
    response = client.post(
        "/api/v1/auth/login",
        data={"username": "nobody@example.com", "password": "wrong"},
    )
    assert response.status_code == 401
