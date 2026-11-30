import pytest

from app.core.security import create_access_token
from app.crud import create_user


def _auth_header(client, email="parent@example.com", password="secure-password", name="Parent"):
    client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": password, "name": name},
    )
    response = client.post(
        "/api/v1/auth/login",
        data={"username": email, "password": password},
    )
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_create_family_requires_authentication(client):
    response = client.post("/api/v1/families", json={"name": "The Smiths"})
    assert response.status_code == 401


def test_create_family_returns_family(client):
    headers = _auth_header(client)
    response = client.post("/api/v1/families", json={"name": "The Smiths"}, headers=headers)
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "The Smiths"
    assert "id" in data


def test_get_family_requires_authentication(client):
    response = client.get("/api/v1/families/fake-id")
    assert response.status_code == 401


def test_get_family_returns_details(client):
    headers = _auth_header(client)
    create_response = client.post("/api/v1/families", json={"name": "The Smiths"}, headers=headers)
    family_id = create_response.json()["id"]

    response = client.get(f"/api/v1/families/{family_id}", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == family_id
    assert data["name"] == "The Smiths"
    assert "members" in data
    assert "devices" in data
    assert len(data["members"]) == 1
