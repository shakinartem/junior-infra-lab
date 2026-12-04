# Deployment runbook

## Prerequisites

- Docker Engine с Compose v2;
- Python 3.12+ для unit-тестов;
- Git;
- Linux VM для Ansible-практики; на Windows можно выполнять Compose и тесты локально.

## Локальный запуск

```bash
cp .env.example .env
make config
make build
make up
./scripts/check-services.sh
```

Проверки:

```bash
curl -fsS http://127.0.0.1:18080/health
curl -fsS http://127.0.0.1:18080/ready
curl -fsS http://127.0.0.1:18080/api/v1/items
curl -fsS http://127.0.0.1:9090/-/healthy
curl -fsS http://127.0.0.1:3000/api/health
```

Порты локального стенда задаются через `.env`. Не публикуйте `.env` и не используйте
реальные пароли в учебном репозитории.

## Ansible-проверка

```bash
cd ansible
ansible-playbook -i inventories/dev/hosts.yml playbooks/site.yml --syntax-check
ansible-playbook -i inventories/dev/hosts.yml playbooks/site.yml --check --diff
```

## Остановка

```bash
cd ..
make down
```

`make clean` удаляет volumes и данные PostgreSQL. Используйте его только если данные
стенда больше не нужны.
