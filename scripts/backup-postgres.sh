#!/usr/bin/env bash
set -Eeuo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
BACKUP_PREFIX="${BACKUP_PREFIX:-infra_lab}"
RETENTION_DAYS="${RETENTION_DAYS:-7}"

usage() {
    cat <<'EOF'
Создать logical backup PostgreSQL в custom format.

Опции:
  --output DIR       каталог backup-файлов (по умолчанию ./backups)
  --retention DAYS   удалить локальные *.dump старше DAYS дней (по умолчанию 7)
  --help             показать справку

Пароль не передаётся в аргументах pg_dump: используется переменная PostgreSQL
внутри контейнера. Не публикуйте backup-файлы и .env.
EOF
}

while [[ $# -gt 0 ]]; do
    case "$1" in
        --output)
            [[ $# -ge 2 ]] || { printf 'Для --output нужен каталог.\n' >&2; exit 2; }
            BACKUP_DIR="$2"
            shift 2
            ;;
        --retention)
            [[ $# -ge 2 && "$2" =~ ^[0-9]+$ ]] || { printf 'Для --retention нужны целые дни.\n' >&2; exit 2; }
            RETENTION_DAYS="$2"
            shift 2
            ;;
        --help|-h)
            usage
            exit 0
            ;;
        *)
            printf 'Неизвестный аргумент: %s\n' "$1" >&2
            usage >&2
            exit 2
            ;;
    esac
done

mkdir -p "$BACKUP_DIR"
timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
output_file="$BACKUP_DIR/${BACKUP_PREFIX}_${timestamp}.dump"

if ! command -v docker >/dev/null 2>&1; then
    printf 'Ошибка: docker не найден.\n' >&2
    exit 127
fi

# Переменные POSTGRES_* уже передаются в контейнер Compose. Секрет не попадает
# в локальную командную строку и не печатается в stdout.
docker compose exec -T postgres sh -c \
    'PGPASSWORD="$POSTGRES_PASSWORD" pg_dump --format=custom --no-owner --no-privileges --username="$POSTGRES_USER" --dbname="$POSTGRES_DB"' \
    >"$output_file"

find "$BACKUP_DIR" -type f -name '*.dump' -mtime "+$RETENTION_DAYS" -delete

printf 'Backup создан: %s\n' "$output_file"
printf 'Проверка размера в байтах: '
wc -c <"$output_file"
