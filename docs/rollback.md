# Rollback runbook

1. Остановить дальнейший rollout и зафиксировать время/commit SHA.
2. Проверить состояние:

```bash
docker compose ps
docker compose logs --tail=200 app nginx
```

3. Вернуть предыдущий образ или commit, не удаляя PostgreSQL volume.
4. Проверить конфигурацию:

```bash
docker compose config -q
nginx -t
```

5. Пересоздать только изменённый сервис:

```bash
docker compose up -d --no-deps app
```

6. Проверить `/health`, `/ready`, smoke test и метрики.
7. Если изменялась схема БД, использовать заранее проверенную обратную миграцию или
восстановление в отдельную тестовую базу. Не удалять production-like данные без
согласованной процедуры.
