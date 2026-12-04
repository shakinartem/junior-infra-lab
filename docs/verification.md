# Verification report

Дата локальной проверки: 2026-11-13.

## Проверено успешно

- `.venv/Scripts/python.exe -m pytest app/tests -q` — `4 passed`, один warning от Starlette/AnyIO.
- `python -m compileall -q app/src app/tests` — успешно.
- `bash -n scripts/*.sh` — успешно.
- `docker compose config -q` — успешно.
- `docker build --check app` — успешно, Dockerfile warnings не обнаружены.
- `docker compose up -d` — все 7 контейнеров запущены; PostgreSQL, Prometheus,
  Alertmanager, Grafana, cAdvisor и app показывают healthy, Nginx работает.
- Smoke через Nginx на локальном `NGINX_PORT=18080`:
  - `/health` — HTTP 200;
  - `/ready` — HTTP 200;
  - `/api/v1/items` — HTTP 200;
  - тело ответа содержит 2 тестовые записи из PostgreSQL.
- Prometheus API: targets `app`, `prometheus`, `cadvisor` имеют `up = 1`.
- Grafana `/api/health` отвечает JSON со статусом базы `ok`.
- `backup-postgres.sh` создал custom-format dump размером 3395 байт.
- `restore-postgres.sh` восстановил dump в отдельную тестовую БД; проверено 2 строки,
  затем тестовая БД удалена.
- Явный поиск распространённых секретных шаблонов в рабочем tree не нашёл совпадений.

## Ограничения среды

- `make` не установлен в Git Bash Windows, поэтому Makefile-команды проверялись
  эквивалентными прямыми командами и через `.venv`.
- `ansible-core` установлен в `.venv`, но `ansible-playbook` на Windows завершился
  `WinError 87` внутри проверки stdin. Это ограничение control-node Windows. Для
  syntax-check/check-mode использовать Linux VM/WSL; playbook и inventory остаются
  частью проекта.
- Полный Trivy/Gitleaks scan не запускался локально в этой проверке: инструменты не
  обнаружены. Они настроены в GitLab/GitHub CI.
- Push в публичный GitHub-репозиторий не выполнялся.

## Реальные инциденты, найденные при запуске

1. Host port `8080` был занят. Порт стенда перенесён на `18080`, а runbook добавлен в
   `docs/incidents/port-binding.md`.
2. Полный `cap_drop: ALL` ломал startup официального Nginx image на `chown` cache
   directories. Добавлены минимальные `CHOWN/SETGID/SETUID/NET_BIND_SERVICE`; разбор
   добавлен в `docs/incidents/nginx-capabilities.md`.

Эти два случая оставлены в документации как доказательство цикла
`симптом → гипотеза → измерение → исправление → верификация`.
