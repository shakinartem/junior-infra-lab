# Incident/DR: PostgreSQL backup и restore

## Цель

Подтвердить, что backup пригоден для восстановления, а не только успешно создан.

## Проверка доступности

```bash
docker compose exec postgres pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"
curl -fsS http://127.0.0.1:8080/ready
```

## Создание backup

```bash
./scripts/backup-postgres.sh --output ./backups --retention 7
```

Скрипт использует custom format, не печатает пароль и не сохраняет данные в Git.

## Restore в отдельную базу

```bash
./scripts/restore-postgres.sh backups/infra_lab_<timestamp>.dump
```

Скрипт создаёт новую тестовую базу и не перезаписывает исходную. После проверки базу
удаляют отдельной согласованной командой.

## Проверка результата

- `pg_restore` завершился без ошибки;
- таблица `service_items` существует;
- число ожидаемых строк совпадает;
- приложение может подключиться к исходной базе;
- restore не изменил production-like базу.

## DR-параметры

Для лаборатории: RPO и RTO должны быть явно записаны перед тестом. Backup без регулярного
restore-теста не считается доказанным. Production-процесс дополнительно требует 3-2-1,
offline/immutable copy, шифрование и отдельные credentials.
