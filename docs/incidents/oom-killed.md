# Incident: OOMKilled

## Симптом

Контейнер завершился, часто с exit code 137.

## Scope

Отличить OOM cgroup от OOM host: контейнер, node или несколько сервисов.

## Проверка

```bash
docker inspect app --format '{{.State.ExitCode}} oom={{.State.OOMKilled}}'
docker stats --no-stream
cat /sys/fs/cgroup/memory.current 2>/dev/null || true
cat /sys/fs/cgroup/memory.events 2>/dev/null || true
journalctl -k --no-pager | grep -i oom || true
docker compose logs --tail=200 app
```

`memory.events` и `State.OOMKilled` важнее простого `free -h` на host: cgroup может
убить процесс при свободной памяти на машине.

## Исправление

Сначала найти пик потребления и утечку. Нельзя бесконтрольно увеличивать лимит: это
может перенести проблему на host. Настроить bounded queue, исправить leak или изменить
лимит после измерения.

## Верификация

Повторить controlled load test, наблюдать `docker stats` и `memory.events`, проверить
отсутствие новых OOM events и успешный `/ready`.

## Профилактика

Memory limit, alert, load test, bounded concurrency и документированный rollback.
