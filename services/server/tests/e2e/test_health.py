import pytest
from fastapi.testclient import TestClient


@pytest.fixture
def client():
    # Will be replaced with proper DB-injected fixture once app wiring exists
    from app.main import app
    return TestClient(app)


def test_health_reports_status_and_db_connectivity(client):
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["db_connected"] is True
    assert "version" in data
