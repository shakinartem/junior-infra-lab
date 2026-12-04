"""Минимальный наблюдаемый HTTP-сервис для учебного инфраструктурного стенда."""

from __future__ import annotations

import os
from contextlib import contextmanager
from typing import Any, Iterator

import psycopg
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse, Response
from prometheus_client import CONTENT_TYPE_LATEST, Counter, Gauge, Histogram, generate_latest

APP_VERSION = os.getenv("APP_VERSION", "0.1.0")
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://infra_app:change-me-locally@postgres:5432/infra_lab",
)

REQUESTS = Counter(
    "http_requests_total",
    "Общее число HTTP-запросов",
    ("method", "path", "status"),
)
LATENCY = Histogram(
    "http_request_duration_seconds",
    "Длительность HTTP-запросов",
    ("method", "path"),
    buckets=(0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0),
)
DB_READY = Gauge("database_ready", "Доступность PostgreSQL: 1 или 0")

app = FastAPI(
    title="Junior Infra Lab API",
    version=APP_VERSION,
    docs_url="/docs",
    redoc_url=None,
)


@contextmanager
def database_connection() -> Iterator[psycopg.Connection[Any]]:
    """Открыть короткое соединение с БД и гарантированно закрыть его."""
    connection = psycopg.connect(DATABASE_URL, connect_timeout=3)
    try:
        yield connection
    finally:
        connection.close()


KNOWN_METRIC_PATHS = frozenset({"/", "/health", "/ready", "/api/v1/items", "/metrics"})


def route_name(request: Request) -> str:
    """Вернуть ограниченный label path, не создавая cardinality по ID."""
    route = request.scope.get("route")
    path = getattr(route, "path", None)
    return path if path in KNOWN_METRIC_PATHS else "/__unmatched__"


@app.middleware("http")
async def observe_requests(request: Request, call_next):
    """Собрать RED-метрики для каждого известного endpoint."""
    import time

    started = time.perf_counter()
    status = 500
    try:
        response = await call_next(request)
        status = response.status_code
        return response
    finally:
        path = route_name(request)
        elapsed = time.perf_counter() - started
        REQUESTS.labels(request.method, path, str(status)).inc()
        LATENCY.labels(request.method, path).observe(elapsed)


@app.get("/")
def root() -> dict[str, str]:
    return {"service": "junior-infra-lab", "version": APP_VERSION}


@app.get("/health")
def health() -> dict[str, str]:
    """Liveness: процесс жив, внешние зависимости не проверяются."""
    return {"status": "ok"}


@app.get("/ready")
def ready() -> JSONResponse:
    """Readiness: приложение готово только при доступной PostgreSQL."""
    try:
        with database_connection() as connection:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
                cursor.fetchone()
        DB_READY.set(1)
        return JSONResponse({"status": "ready", "database": "ok"})
    except (OSError, psycopg.Error) as exc:
        DB_READY.set(0)
        return JSONResponse(
            {"status": "not_ready", "database": "unavailable", "error": type(exc).__name__},
            status_code=503,
        )


@app.get("/api/v1/items")
def list_items() -> dict[str, list[dict[str, Any]]]:
    """Вернуть тестовые записи из PostgreSQL."""
    try:
        with database_connection() as connection:
            with connection.cursor() as cursor:
                cursor.execute("SELECT id, name, status FROM service_items ORDER BY id")
                rows = cursor.fetchall()
    except (OSError, psycopg.Error) as exc:
        raise HTTPException(status_code=503, detail="database unavailable") from exc

    return {
        "items": [
            {"id": row[0], "name": row[1], "status": row[2]}
            for row in rows
        ]
    }


@app.get("/metrics")
def metrics() -> Response:
    return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)
