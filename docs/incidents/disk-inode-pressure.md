# Incident: disk или inode pressure

## Симптом

Ошибки `No space left on device`, сервис не может создать файл или journal растёт.

## Проверка

```bash
df -hT
df -ih
sudo du -xhd1 /var 2>/dev/null | sort -h
sudo journalctl --disk-usage
sudo lsof +L1
lsblk -f
```

Если заполнены inode, удаление одного большого файла не решит проблему. Проверить mount
point, deleted-open files, логи, временные каталоги и reserved blocks.

## Исправление

Освободить место по согласованной процедуре: logrotate/journal vacuum, закрытие deleted
file, расширение filesystem или перенос данных. Не выполнять массовый `rm` без scope,
backup и проверки владельца файлов.

## Верификация

Повторить `df -hT` и `df -ih`, создать безопасный тестовый файл, проверить логи и
восстановить нормальную работу приложения.
