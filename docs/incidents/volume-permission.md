# Incident: permission denied на volume

## Симптом

Приложение от UID `10001` не может читать или писать `/data`.

## Проверка

```bash
docker compose exec app id
docker compose exec app ls -ldn /data 2>/dev/null || true
ls -ldn ./data 2>/dev/null || true
docker inspect app --format '{{json .Mounts}}'
```

Сравнить numeric UID/GID контейнера и владельца mount. Не исправлять проблему через
`chmod 777` без понимания модели доступа.

## Исправление

Выбрать явную модель: named volume с init-процедурой или host directory с владельцем
UID/GID приложения. Для чувствительных данных использовать read-only mount, если запись
не нужна.

## Верификация

Проверить запись тестового файла от имени application user, затем удалить только тестовый
файл и повторить health/readiness.
