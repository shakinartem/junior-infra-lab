# Incident: CPU throttling и рост latency

## Симптом

p95 API вырос, при этом общий CPU host может выглядеть свободным.

## Гипотезы

- cgroup CPU quota слишком мала;
- приложение CPU-bound;
- lock contention или внешняя зависимость;
- перегружен один поток.

## Проверка

```bash
docker stats --no-stream
cat /sys/fs/cgroup/cpu.stat 2>/dev/null || true
pidstat -u -w 1 5
vmstat 1 5
curl -sS -o /dev/null -w 'ttfb=%{time_starttransfer} total=%{time_total}\n' http://127.0.0.1:8080/health
```

В cgroup v2 ищем рост `nr_throttled` и `throttled_usec`. В контейнере 100% может означать
100% разрешённой квоты, а не 100% всех CPU host.

## Исправление

Профилировать приложение, убрать лишнюю работу и проверить quota. Менять `cpus` только
после измерения и вместе с проверкой latency/стоимости.

## Верификация

Сравнить p50/p95 до и после, проверить `cpu.stat`, Prometheus alert и отсутствие роста
ошибок.
