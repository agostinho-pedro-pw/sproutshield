from app.core.security import create_access_token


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


def _create_family(client, headers, name="The Smiths"):
    response = client.post("/api/v1/families", json={"name": name}, headers=headers)
    return response.json()["id"]


def test_generate_pairing_code_requires_authentication(client):
    response = client.post("/api/v1/devices/pairing-code", json={"family_id": "fake", "name": "Kid phone"})
    assert response.status_code == 401


def test_generate_pairing_code_returns_short_code(client):
    headers = _auth_header(client)
    family_id = _create_family(client, headers)
    response = client.post(
        "/api/v1/devices/pairing-code",
        json={"family_id": family_id, "name": "Kid phone", "platform": "android"},
        headers=headers,
    )
    assert response.status_code == 201
    data = response.json()
    assert "pairing_code" in data
    assert len(data["pairing_code"]) >= 6
    assert data["name"] == "Kid phone"


def test_pair_device_with_valid_code_returns_device_token(client):
    headers = _auth_header(client)
    family_id = _create_family(client, headers)

    code_response = client.post(
        "/api/v1/devices/pairing-code",
        json={"family_id": family_id, "name": "Kid phone", "platform": "android"},
        headers=headers,
    )
    pairing_code = code_response.json()["pairing_code"]

    pair_response = client.post(
        "/api/v1/devices/pair",
        json={"pairing_code": pairing_code, "device_name": "Kid phone"},
    )
    assert pair_response.status_code == 200
    data = pair_response.json()
    assert "device_id" in data
    assert "access_token" in data
    assert data["family_id"] == family_id


def test_pair_device_with_invalid_code_fails(client):
    response = client.post(
        "/api/v1/devices/pair",
        json={"pairing_code": "000000", "device_name": "Kid phone"},
    )
    assert response.status_code == 404


def test_get_device_location_requires_device_token(client):
    response = client.get("/api/v1/devices/some-id/location")
    assert response.status_code == 401
