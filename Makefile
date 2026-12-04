.PHONY: help test lint config build up down logs clean backup restore

ifneq ($(wildcard .venv/Scripts/python.exe),)
PYTHON := .venv/Scripts/python.exe
else ifneq ($(wildcard .venv/bin/python),)
PYTHON := .venv/bin/python
else
PYTHON := python
endif

help:
	@printf '%s\n' 'Доступные команды:' '  make test    - unit-тесты' '  make lint    - базовая проверка YAML/Ansible' '  make config   - проверка Compose' '  make build    - сборка образов' '  make up       - запуск стенда' '  make down     - остановка стенда' '  make logs     - логи приложения и Nginx' '  make backup   - backup PostgreSQL'

test:
	$(PYTHON) -m pytest app/tests -q

lint:
	$(PYTHON) -m compileall -q app/src
	command -v yamllint >/dev/null && yamllint . || true
	command -v ansible-lint >/dev/null && ansible-lint ansible || true

config:
	docker compose config -q

build:
	docker compose build

up:
	docker compose up -d

down:
	docker compose down

logs:
	docker compose logs --tail=100 app nginx

clean:
	docker compose down -v --remove-orphans

backup:
	./scripts/backup-postgres.sh

restore:
	./scripts/restore-postgres.sh --help
