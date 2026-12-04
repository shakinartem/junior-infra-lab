#!/usr/bin/env bash
set -Eeuo pipefail

OUTPUT_DIR="${OUTPUT_DIR:-./reports/diagnostics-$(date -u +%Y%m%dT%H%M%SZ)}"

usage() {
    cat <<'EOF'
Собрать безопасный набор host/container diagnostics без секретов.

Опции:
  --output DIR  каталог результата; по умолчанию ./reports/diagnostics-UTC_TIMESTAMP
  --help        показать справку

Скрипт не собирает содержимое .env, credentials, process environment и private keys.
EOF
}

while [[ $# -gt 0 ]]; do
    case "$1" in
        --output)
            [[ $# -ge 2 ]] || { printf 'Для --output нужен каталог.\n' >&2; exit 2; }
            OUTPUT_DIR="$2"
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

mkdir -p "$OUTPUT_DIR"

run_capture() {
    local name="$1"
    shift
    {
        printf '$'
        printf ' %q' "$@"
        printf '\n'
        "$@"
    } >"$OUTPUT_DIR/$name.txt" 2>&1 || true
}

run_capture system-info uname -a
run_capture uptime uptime
run_capture memory free -h
run_capture mounts df -hT
run_capture inodes df -ih
run_capture processes ps -eo pid,ppid,user,stat,%cpu,%mem,etime,cmd --sort=-%cpu
run_capture sockets ss -lntup
run_capture routes ip route
run_capture addresses ip -br address
run_capture neighbors ip neigh
run_capture failed-units systemctl list-units --failed --no-pager
run_capture journal-warnings journalctl -b -p warning..alert --no-pager -n 200

if command -v docker >/dev/null 2>&1; then
    run_capture docker-ps docker ps -a --format '{{.ID}} {{.Names}} {{.Status}}'
    run_capture docker-stats docker stats --no-stream --format '{{.Name}} {{.CPUPerc}} {{.MemUsage}}'
fi

cat >"$OUTPUT_DIR/README.txt" <<EOF
Диагностика собрана: $(date -u +%Y-%m-%dT%H:%M:%SZ)
Каталог: $OUTPUT_DIR

Проверьте файлы перед передачей наружу: даже диагностические данные могут содержать
имена хостов, IP-адреса и пути файловой системы.
EOF

printf 'Диагностика сохранена в %s\n' "$OUTPUT_DIR"
