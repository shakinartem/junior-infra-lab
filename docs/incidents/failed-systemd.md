# Incident: failed systemd service

## Симптом

Сервис не запускается или ушёл в failed state.

## Проверка

```bash
systemctl status <unit> --no-pager
journalctl -xeu <unit> -b --no-pager
systemctl cat <unit>
systemd-analyze verify /etc/systemd/system/<unit>.service
ss -lntup
```

Проверить `ExecStart`, `User`, `WorkingDirectory`, `EnvironmentFile`, права, зависимости,
порт и тест конфигурации приложения. После изменения unit/drop-in нужен:

```bash
sudo systemctl daemon-reload
sudo systemctl restart <unit>
```

`enable` только добавляет запуск при boot и не запускает сервис прямо сейчас.

## Исправление и верификация

Исправить первопричину, перезапустить, проверить `systemctl is-active`, журнал и реальный
health endpoint. Не очищать failed state через `reset-failed` вместо устранения причины.
