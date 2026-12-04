#!/usr/bin/env bash
set -Eeuo pipefail

BASE_URL="${BASE_URL:-http://127.0.0.1:${NGINX_PORT:-18080}}"

usage() {
    cat <<'EOF'
Проверка локального стенда Junior Infra Lab.

Использование:
  ./scripts/check-services.sh [URL]

URL по умолчанию: http://127.0.0.1:18080
EOF
}

if [[ "${1:-}" == "--help" || "${1:-}" == "-h" ]]; then
    usage
    exit 0
fi

if [[ $# -gt 1 ]]; then
    printf 'Ошибка: допускается не более одного URL.\n' >&2
    exit 2
fi

BASE_URL="${1:-$BASE_URL}"

if ! command -v curl >/dev/null 2>&1; then
    printf 'Ошибка: curl не найден.\n' >&2
    exit 127
fi

check_endpoint() {
    local path="$1"
    local expected_status="$2"
    local status

    status="$(curl --silent --show-error --output /dev/null --write-out '%{http_code}' \
        --max-time 5 "${BASE_URL}${path}")"
    if [[ "$status" != "$expected_status" ]]; then
        printf 'FAIL %-10s ожидался HTTP %s, получен %s\n' "$path" "$expected_status" "$status" >&2
        return 1
    fi
    printf 'PASS %-10s HTTP %s\n' "$path" "$status"
}

check_endpoint /health 200
check_endpoint /ready 200
check_endpoint /api/v1/items 200

printf 'Проверка завершена: все обязательные endpoint доступны.\n'
