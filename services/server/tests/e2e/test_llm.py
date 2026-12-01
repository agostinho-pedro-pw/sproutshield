from unittest.mock import AsyncMock, MagicMock, patch


def _auth_header(client):
    client.post(
        "/api/v1/auth/register",
        json={"email": "llm@example.com", "password": "TestPass123!", "name": "LLM User"},
    )
    response = client.post(
        "/api/v1/auth/login",
        data={"username": "llm@example.com", "password": "TestPass123!"},
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_analyze_endpoint_returns_risk_level(client, monkeypatch):
    headers = _auth_header(client)

    monkeypatch.setattr("app.services.llm.settings.llm_enabled", True)
    monkeypatch.setattr("app.services.llm.settings.llm_base_url", "http://localhost:4000")
    monkeypatch.setattr("app.services.llm.settings.llm_model", "test-model")
    monkeypatch.setattr("app.services.llm.settings.llm_api_key", "test-key")

    mock_response = MagicMock()
    mock_response.json.return_value = {
        "choices": [{"message": {"content": '{"risk_level": "HIGH", "reasoning": "grooming"}'}}]
    }
    mock_response.raise_for_status = MagicMock()

    mock_client = AsyncMock()
    mock_client.__aenter__.return_value.post = AsyncMock(return_value=mock_response)
    mock_client.__aexit__.return_value = False

    with patch("httpx.AsyncClient", return_value=mock_client):
        response = client.post(
            "/api/v1/llm/analyze",
            json={"text": "stranger asks child for photos"},
            headers=headers,
        )

    assert response.status_code == 200
    data = response.json()
    assert data["risk_level"] == "HIGH"
    assert "reasoning" in data


def test_analyze_endpoint_returns_503_when_llm_disabled(client):
    headers = _auth_header(client)
    response = client.post(
        "/api/v1/llm/analyze",
        json={"text": "stranger asks child for photos"},
        headers=headers,
    )
    assert response.status_code == 503
