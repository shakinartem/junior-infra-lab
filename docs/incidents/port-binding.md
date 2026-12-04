# Incident: port binding conflict on host

## Симптом

Compose не запускает Nginx и сообщает:

```text
Bind for 0.0.0.0:8080 failed: port is already allocated
```

## Scope

Проверить только публикацию порта host; остальные сервисы могут быть healthy.

## Проверка

```bash
docker compose ps
# Windows/Git Bash:
netstat -ano | grep ':8080'
# Linux:
ss -lntp | grep ':8080'
```

Также проверить, не занят ли выбранный альтернативный порт: ответ другого сервиса на
`/health` не доказывает, что отвечает текущий Compose-стенд.

## Исправление

Выбрать свободный локальный порт в `.env`, например:

```dotenv
NGINX_PORT=18080
```

После изменения пересоздать только Nginx:

```bash
docker compose up -d --force-recreate nginx
```

## Верификация

```bash
docker compose ps nginx
./scripts/check-services.sh http://127.0.0.1:18080
```

## Профилактика

- не предполагать, что `8080` свободен;
- документировать host-порты в `.env.example`;
- перед smoke-тестом проверять, что отвечает именно контейнер проекта;
- для CI использовать isolated runner или случайный свободный порт.
