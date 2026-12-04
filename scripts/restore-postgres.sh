#!/usr/bin/env bash
set -Eeuo pipefail

usage() {
    cat <<'EOF'
Восстановить PostgreSQL backup в новую тестовую базу.

Использование:
  ./scripts/restore-postgres.sh BACKUP.dump

Скрипт не перезаписывает рабочую базу: он создаёт новую базу вида
infra_lab_restore_UTC_TIMESTAMP. После проверки её нужно удалить вручную.
EOF
}

if [[ "${1:-}" == "--help" || "${1:-}" == "-h" || $# -eq 0 ]]; then
    usage
    [[ $# -eq 0 ]] && exit 2 || exit 0
fi

if [[ $# -ne 1 || ! -f "$1" ]]; then
    printf 'Укажите один существующий *.dump-файл.\n' >&2
    exit 2
fi

backup_file="$1"
restore_db="infra_lab_restore_$(date -u +%Y%m%d%H%M%S)"

if ! command -v docker >/dev/null 2>&1; then
    printf 'Ошибка: docker не найден.\n' >&2
    exit 127
fi

docker compose exec -T postgres sh -c \
    'PGPASSWORD="$POSTGRES_PASSWORD" createdb --username="$POSTGRES_USER" --owner="$POSTGRES_USER" "$1"' \
    sh "$restore_db"

docker compose exec -T postgres sh -c \
    'PGPASSWORD="$POSTGRES_PASSWORD" pg_restore --exit-on-error --no-owner --no-privileges --username="$POSTGRES_USER" --dbname="$1"' \
    sh "$restore_db" <"$backup_file"

printf 'Backup восстановлен в тестовую базу: %s\n' "$restore_db"
printf 'Проверка подключения:\n'
docker compose exec -T postgres sh -c \
    'PGPASSWORD="$POSTGRES_PASSWORD" psql --tuples-only --no-align --username="$POSTGRES_USER" --dbname="$1" --command="SELECT count(*) FROM service_items;"' \
    sh "$restore_db"
