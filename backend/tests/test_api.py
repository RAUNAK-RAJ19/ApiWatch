from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient


def register(client: TestClient) -> dict:
    response = client.post(
        "/api/endpoints",
        json={"name": "Payments", "url": "https://example.com/health", "timeout_seconds": 2},
    )
    assert response.status_code == 201
    return response.json()


def test_health_reports_database(client: TestClient) -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "healthy", "database": "connected"}


def test_metrics_endpoint_exposes_request_metrics(client: TestClient) -> None:
    client.get("/api/health")

    response = client.get("/metrics")

    assert response.status_code == 200
    assert "apiwatch_http_requests_total" in response.text


def test_register_and_validate_endpoint(client: TestClient) -> None:
    endpoint = register(client)
    assert endpoint["name"] == "Payments"
    assert endpoint["url"] == "https://example.com/health"
    assert endpoint["timeout_seconds"] == 2

    invalid = client.post(
        "/api/endpoints",
        json={"name": "No scheme", "url": "file:///etc/passwd"},
    )
    assert invalid.status_code == 422
    assert invalid.json()["error"]["code"] == "validation_error"


def test_list_detail_and_delete_endpoint(client: TestClient) -> None:
    endpoint = register(client)

    listed = client.get("/api/endpoints")
    assert listed.status_code == 200
    assert listed.json()[0]["status"] is None
    assert listed.json()[0]["id"] == endpoint["id"]

    detail = client.get(f"/api/endpoints/{endpoint['id']}")
    assert detail.status_code == 200
    assert detail.json()["latest_check"] is None

    deleted = client.delete(f"/api/endpoints/{endpoint['id']}")
    assert deleted.status_code == 200
    assert deleted.json() == {"deleted": True}
    assert client.get(f"/api/endpoints/{endpoint['id']}").status_code == 404


def test_manual_check_saves_latest_result(client: TestClient) -> None:
    endpoint = register(client)
    with patch(
        "app.routers.endpoints.check_url",
        new=AsyncMock(side_effect=[(204, 12.5, None), (503, 18.0, None)]),
    ):
        checked = client.post(f"/api/endpoints/{endpoint['id']}/check")
        latest = client.post(f"/api/endpoints/{endpoint['id']}/check")

    assert checked.status_code == 200
    assert checked.json()["status"] == "healthy"
    assert checked.json()["status_code"] == 204
    assert checked.json()["latency_ms"] == 12.5
    assert latest.status_code == 200
    assert latest.json()["status"] == "unhealthy"
    assert latest.json()["status_code"] == 503
    assert client.get("/api/endpoints").json()[0]["status"] == "unhealthy"


def test_check_timeout_is_recorded_and_returns_gateway_timeout(client: TestClient) -> None:
    endpoint = register(client)
    with patch(
        "app.routers.endpoints.check_url",
        new=AsyncMock(return_value=(None, 2000.0, "Health check timed out")),
    ):
        response = client.post(f"/api/endpoints/{endpoint['id']}/check")

    assert response.status_code == 504
    assert response.json()["status"] == "unhealthy"
    assert response.json()["error"] == "Health check timed out"
    assert client.get("/api/endpoints").json()[0]["status"] == "unhealthy"


def test_missing_endpoint_routes_return_standard_error(client: TestClient) -> None:
    missing_id = "missing-endpoint"
    for response in (
        client.get(f"/api/endpoints/{missing_id}"),
        client.delete(f"/api/endpoints/{missing_id}"),
        client.post(f"/api/endpoints/{missing_id}/check"),
    ):
        assert response.status_code == 404
        assert response.json()["error"]["code"] == "not_found"
