# Incident: Prometheus target down

## Симптом

В Prometheus `up{job="app"} == 0`, но приложение может отвечать пользователю.

## Проверка

```bash
curl -fsS http://127.0.0.1:8080/health
curl -fsS http://127.0.0.1:9090/api/v1/targets
curl -fsS http://127.0.0.1:9090/api/v1/query?query=up

docker compose logs --tail=100 prometheus app
```

Проверить scrape path `/metrics`, network reachability из Prometheus и формат exposition.
`up == 1` означает успешный scrape, а не корректность бизнес-логики.

## Исправление

Починить target/network/configuration, затем проверить reload или безопасно перезапустить
Prometheus. Не превращать отсутствие ряда в ноль без понимания семантики.

## Верификация

Проверить API targets, `up == 1`, свежесть samples и отдельно пользовательский `/health`
или synthetic check.
