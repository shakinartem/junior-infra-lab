# Архитектура

## Цель

Локальный учебный стенд имитирует минимальную эксплуатационную среду веб-сервиса:
приложение, база, reverse proxy, метрики и алертинг. Production credentials и
внешняя отправка данных намеренно отсутствуют.

```mermaid
flowchart LR
    Client[Local client] --> Nginx[Nginx reverse proxy]
    Nginx --> App[FastAPI app]
    App --> DB[(PostgreSQL)]
    Prometheus[Prometheus] --> App
    Prometheus --> Cadvisor[cAdvisor]
    Prometheus --> Alertmanager[Alertmanager]
    Grafana[Grafana] --> Prometheus
```

## Сети

- `frontend` — клиент и Nginx;
- `backend` — app и PostgreSQL, сеть internal;
- `monitoring` — Prometheus, Grafana, Alertmanager, cAdvisor и metrics endpoint app.

PostgreSQL не публикуется на host. Обращение к нему выполняется по Compose DNS имени
`postgres`. Сервис должен быть готов по healthcheck, а приложение повторяет readiness
проверку через `/ready`.

## Security decisions

- application запускается от UID/GID `10001`;
- read-only root filesystem и ограниченный `/tmp`;
- dropped Linux capabilities и `no-new-privileges`;
- Nginx ограничивает request body и добавляет security headers;
- secrets задаются через локальный `.env`, который исключён из Git;
- Alertmanager использует локальный sink и ничего не отправляет во внешние сервисы;
- cAdvisor требует повышенных прав для host metrics и является отдельным учебным
  компонентом, который нельзя публиковать в Internet.
