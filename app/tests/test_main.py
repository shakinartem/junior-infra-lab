from fastapi.testclient import TestClient

from src.main import app


client = TestClient(app)


def test_root_returns_service_metadata() -> None:
    response = client.get("/")

    assert response.status_code == 200
    assert response.json()["service"] == "junior-infra-lab"


def test_health_does_not_require_database() -> None:
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_metrics_endpoint_exposes_prometheus_format() -> None:
    response = client.get("/metrics")

    assert response.status_code == 200
    assert "http_requests_total" in response.text


def test_unknown_routes_are_not_used_as_unbounded_metric_labels() -> None:
    response = client.get("/unknown/resource/123")

    assert response.status_code == 404
    metrics = client.get("/metrics").text
    assert 'path="/__unmatched__"' in metrics
    assert 'path="/unknown/resource/123"' not in metrics
