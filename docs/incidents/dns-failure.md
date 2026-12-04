# Incident: DNS/service discovery failure

## Симптом

App не подключается к PostgreSQL или Nginx не резолвит upstream.

## Проверка

```bash
docker compose ps
docker compose exec app getent hosts postgres
docker compose exec app cat /etc/resolv.conf
docker network inspect junior-infra-lab_backend
getent hosts postgres
```

`localhost` внутри app указывает на app, а не на PostgreSQL. В Compose нужно использовать
service name `postgres:5432`, а не эфемерный IP.

## Исправление

Проверить, что сервисы подключены к одной сети, имя и порт совпадают, а база healthy.
Перезапускать только затронутый сервис после изменения конфигурации.

## Верификация

```bash
docker compose exec app getent hosts postgres
curl -fsS http://127.0.0.1:8080/ready
```

## Профилактика

User-defined networks, healthcheck, retry/backoff и отсутствие hardcoded container IP.
