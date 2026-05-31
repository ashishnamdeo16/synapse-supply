from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "synapse-supply-api"


def test_unauthenticated_inventory():
    response = client.get("/api/v1/inventory")
    assert response.status_code == 401
