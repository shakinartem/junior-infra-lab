# Incident: Nginx crash-loop из-за чрезмерного drop capabilities

## Симптом

После добавления `read_only`, tmpfs и `cap_drop: ALL` Nginx завершается с ошибкой:

```text
chown("/var/cache/nginx/client_temp", 101) failed (1: Operation not permitted)
```

## Причина

Официальный Nginx image стартует master-процессом, создаёт/меняет владельца временных
каталогов и сбрасывает worker-процессы к пользователю `nginx`. Полное удаление capabilities
ломает этот startup path.

## Проверка

```bash
docker compose ps nginx
docker compose logs --tail=100 nginx
docker inspect nginx --format '{{json .HostConfig.CapDrop}}'
```

Важно: если контейнер crash-loopится, ответ на выбранном host-порту может принадлежать
другому локальному процессу. Проверяйте container status и источник ответа отдельно.

## Исправление

Сохранить `cap_drop: ALL`, но добавить только capabilities, необходимые официальному
образу для запуска и сброса привилегий:

```yaml
cap_add:
  - CHOWN
  - SETGID
  - SETUID
  - NET_BIND_SERVICE
```

Альтернатива для отдельного hardening milestone — непривилегированный Nginx image с
конфигурацией, рассчитанной на non-root startup. Его нужно отдельно проверить на права
PID/cache/temp directories.

## Верификация

```bash
docker compose up -d --force-recreate nginx
docker compose ps nginx
curl -fsS http://127.0.0.1:18080/health
```

## Профилактика

- проверять capability set на конкретном image, а не копировать `cap_drop: ALL` вслепую;
- добавлять startup smoke-test в CI;
- тестировать read-only rootfs и non-root отдельно от сетевой доступности;
- документировать trade-off между минимальными capabilities и образом запуска.
