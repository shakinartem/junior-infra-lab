# Incident: Nginx 502 Bad Gateway

## Симптом

Клиент получает HTTP 502 через Nginx.

## Scope

Проверить: один endpoint, все endpoint, только Nginx или также app.

## Гипотезы

- неправильный upstream host/port;
- app не запущен или unhealthy;
- приложение слушает только `127.0.0.1`;
- ошибка DNS Compose;
- timeout или protocol mismatch.

## Проверка

```bash
curl -v http://127.0.0.1:8080/health
docker compose ps
docker compose logs --tail=100 nginx app
ss -lntp
docker compose exec nginx getent hosts app
docker compose exec nginx wget -qO- http://app:8000/health
```

Если `app` недоступен, смотрим `docker inspect app` и health status. Если app отвечает
внутри сети, проверяем Nginx config и `docker compose logs nginx`.

## Исправление

Исправить upstream на `app:8000`, проверить, что приложение слушает `0.0.0.0:8000`,
и пересоздать только Nginx:

```bash
docker compose exec nginx nginx -t
docker compose up -d --no-deps nginx
```

## Верификация

```bash
curl -fsS http://127.0.0.1:8080/health
./scripts/check-services.sh
```

## Профилактика

Healthcheck, smoke test в CI, alert на 5xx и runbook с request ID/логами.
