#!/usr/bin/env bash
# install.sh — поставить и запустить тренажёр TeAIcher у себя.
#
#   ./install.sh              # локально на 127.0.0.1:8890 (без ИИ-моста)
#   ./install.sh --with-ai    # + ИИ-мост (нужен Pool Gateway/ключ провайдера)
#   ./install.sh --docker     # запустить в Docker (порт 8890)
#   HOST=0.0.0.0 ./install.sh # открыть для других машин в сети (осознанно)
#
# Скрипт не трогает систему: только проверяет python3 и запускает serve.py.

set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HOST="${HOST:-127.0.0.1}"
PORT="${PORT:-8890}"

MODE="local"
for arg in "$@"; do
    case "$arg" in
        --with-ai) MODE="ai" ;;
        --docker) MODE="docker" ;;
        -h|--help)
            sed -n '2,10p' "$0"
            exit 0
            ;;
        *)
            echo "неизвестный аргумент: $arg (см. --help)" >&2
            exit 2
            ;;
    esac
done

if [ "$MODE" = "docker" ]; then
    command -v docker >/dev/null 2>&1 || { echo "docker не найден: поставь Docker Engine" >&2; exit 1; }
    exec docker run --rm -p "${PORT}:8890" -v "${ROOT}:/app:ro" -w /app \
        python:3.12-slim python serve.py --no-ai --host 0.0.0.0
fi

command -v python3 >/dev/null 2>&1 || { echo "python3 не найден: поставь Python 3.10+" >&2; exit 1; }

cd "$ROOT"
if [ "$MODE" = "ai" ]; then
    exec python3 serve.py --host "$HOST" --port "$PORT"
fi
exec python3 serve.py --no-ai --host "$HOST" --port "$PORT"
