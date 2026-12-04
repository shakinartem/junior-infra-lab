#!/usr/bin/env python3
"""serve.py — запуск всего тренажёра одним процессом.

Поднимает два локальных сервера:
  • 127.0.0.1:8890 — статика тренажёра (index.html, js/, css/);
  • 127.0.0.1:8891 — ИИ-мост (ai_server) к Pool Gateway на 127.0.0.1:8090.

Зачем одним процессом: пользователю не нужно ничего запускать руками — этот файл
стартует автоматически при входе в Windows (задача «TrainerAI») и по ярлыку
start-trainer.cmd. Если порт уже занят (сервер уже работает), шаг пропускается:
повторный запуск безопасен.

Ручной запуск (если понадобится):
    python serve.py            # оба сервера
    python serve.py --no-ai    # только статика
"""

import argparse
import functools
import http.server
import json
import sys
import threading
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

STATIC_PORT = 8890
AI_PORT = 8891
LOG_FILE = ROOT / "trainer.log"

for _stream in (sys.stdout, sys.stderr):
    try:
        _stream.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa: BLE001
        pass


def log(message: str):
    line = time.strftime("[%Y-%m-%d %H:%M:%S] ") + message
    try:
        print(line, flush=True)
    except Exception:  # noqa: BLE001 — pythonw без консоли
        pass
    try:
        with LOG_FILE.open("a", encoding="utf-8") as fh:
            fh.write(line + "\n")
    except OSError:
        pass


def _port_busy(port: int) -> bool:
    import socket
    with socket.socket() as s:
        s.settimeout(0.4)
        return s.connect_ex(("127.0.0.1", port)) == 0


class TrainerStaticHandler(http.server.SimpleHTTPRequestHandler):
    """Статика тренажёра + /api/build (штамп версии для авто-обновления страницы)."""

    def do_GET(self):  # noqa: N802
        if self.path.split("?")[0] == "/api/build":
            stamp = ""
            try:
                stamp = (ROOT / "build.txt").read_text(encoding="utf-8").strip()
            except OSError:
                pass
            body = json.dumps({"build": stamp}).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        return super().do_GET()


def start_static(host="127.0.0.1", port=STATIC_PORT) -> bool:
    """Статика тренажёра (по умолчанию на 8890)."""
    if _port_busy(port):
        log(f"порт {port} уже занят — статика уже работает, пропускаю")
        return True
    try:
        handler = functools.partial(TrainerStaticHandler, directory=str(ROOT))
        srv = http.server.ThreadingHTTPServer((host, port), handler)
    except OSError as e:
        log(f"не удалось поднять статику на {port}: {e}")
        return False
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        stamp = (ROOT / "build.txt").read_text(encoding="utf-8").strip()
    except OSError:
        stamp = "?"
    log(f"тренажёр: http://{host}:{port} (папка {ROOT}, сборка {stamp})")
    return True


def _docker_up() -> bool:
    import subprocess
    try:
        r = subprocess.run(["docker", "info"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=15)
        return r.returncode == 0
    except Exception:  # noqa: BLE001 — docker CLI может отсутствовать
        return False


def ensure_ai_infrastructure():
    """Поднять ИИ-инфраструктуру, если она лежит: чтобы пользователю не запускать ничего руками.

    - Pool Gateway (8090) — обычный Node-процесс ~/.zcode/tools/pool-gateway.js;
    - шлюз веб-аккаунтов (8082) — контейнер my-ai-gate-1 (нужен Docker Desktop).

    Всё делается только если порты не отвечают; ничего не убиваем и не перезапускаем.
    """
    import subprocess
    import time as _time

    tools = Path.home() / ".zcode" / "tools"

    async_started = []

    # 1) Pool Gateway на 8090
    if not _port_busy(8090):
        gw = tools / "pool-gateway.js"
        if gw.is_file():
            try:
                subprocess.Popen(["node", str(gw)], cwd=str(tools),
                                 stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                                 creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
                log("Pool Gateway (8090) не отвечал — запускаю pool-gateway.js")
                async_started.append(8090)
            except Exception as e:  # noqa: BLE001
                log(f"не удалось запустить pool-gateway.js: {e}")
        else:
            log("pool-gateway.js не найден — пропускаю запуск пула")

    # 2) Шлюз веб-аккаунтов на 8082 (контейнер в Docker)
    if not _port_busy(8082):
        if not _docker_up():
            exe = Path.home() / "AppData" / "Local" / "Programs" / "DockerDesktop" / "Docker Desktop.exe"
            if exe.is_file():
                try:
                    subprocess.Popen([str(exe)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                    log("Docker Desktop не запущен — стартую его (подожди ~30-60 с)")
                except Exception as e:  # noqa: BLE001
                    log(f"не удалось запустить Docker Desktop: {e}")
            else:
                log("Docker Desktop не найден — контейнер шлюза не поднять автоматически")
        try:
            subprocess.Popen(["docker", "start", "my-ai-gate-1"],
                             stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                             creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
            log("контейнер my-ai-gate-1 не отвечал — прошу Docker поднять его")
            async_started.append(8082)
        except Exception as e:  # noqa: BLE001
            log(f"не удалось запустить контейнер шлюза: {e}")

    if async_started:
        log("ИИ-инфраструктура запускается в фоне: " + ", ".join(str(p) for p in async_started) +
            " (мост сам подключится, когда они поднимутся)")


def start_ai() -> bool:
    """ИИ-мост на 8891 (тот же код, что ai_server.py)."""
    if _port_busy(AI_PORT):
        log(f"порт {AI_PORT} уже занят — мост уже работает, пропускаю")
        return True
    try:
        import ai_server
    except Exception as e:  # noqa: BLE001
        log(f"не удалось импортировать ai_server.py: {e}")
        return False
    try:
        # Собственный OpenAI-совместимый канал владельца (необязательно): подхватить
        # сохранённый файл/переменные окружения. Ключ остаётся только в памяти моста.
        if hasattr(ai_server, "load_channel"):
            ai_server.load_channel()
        ai_server.STATE["upstream"] = ai_server.DEFAULT_UPSTREAM
        ai_server.STATE["model"] = ai_server.DEFAULT_MODEL
        ai_server.STATE["fallbacks"] = list(ai_server.DEFAULT_FALLBACKS)
        ai_server.STATE["key"], ai_server.STATE["key_source"] = ai_server.find_key(None)
        # Ключ резервного шлюза (веб-аккаунты на 8082) - нужен для fallback-а.
        if hasattr(ai_server, "find_backup_key"):
            bk, bk_src = ai_server.find_backup_key()
            ai_server.STATE["backup"]["key"] = bk
            ai_server.STATE["backup"]["key_source"] = bk_src
        srv = ai_server.ThreadingHTTPServer(("127.0.0.1", AI_PORT), ai_server.Handler)
    except OSError as e:
        log(f"не удалось поднять мост на {AI_PORT}: {e}")
        return False
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    log(f"ИИ-мост: http://127.0.0.1:{AI_PORT} · шлюз {ai_server.DEFAULT_UPSTREAM} · пул {ai_server.DEFAULT_MODEL}")
    if ai_server.STATE["key"]:
        log(f"ключ шлюза найден ({ai_server.STATE['key_source']}) — значение не печатается")
    else:
        log("ключ шлюза не найден — мост всё равно поднят, чат может быть недоступен")
    return True


def main():
    # Строчки самого ИИ-моста (он пишет в stderr) — в тот же лог: без них
    # диагностика «почему долго» невозможна, а консоль в автозапуске скрыта.
    try:
        _err_log = LOG_FILE.open("a", encoding="utf-8", errors="replace")

        class _Tee:
            def write(self, data):
                try:
                    _err_log.write(data)
                    _err_log.flush()
                except Exception:  # noqa: BLE001
                    pass

            def flush(self):
                try:
                    _err_log.flush()
                except Exception:  # noqa: BLE001
                    pass

        sys.stderr = _Tee()
    except OSError:
        pass

    ap = argparse.ArgumentParser(description="Запуск тренажёра целиком (статика + ИИ-мост)")
    ap.add_argument("--no-ai", action="store_true", help="не поднимать ИИ-мост")
    ap.add_argument("--once", action="store_true", help="запустить, проверить и выйти (для теста)")
    ap.add_argument("--host", default="127.0.0.1", help="адрес статики (0.0.0.0 — для Docker)")
    ap.add_argument("--port", type=int, default=STATIC_PORT, help="порт статики")
    args = ap.parse_args()

    ok_static = start_static(host=args.host, port=args.port)
    if not args.no_ai:
        try:
            ensure_ai_infrastructure()
        except Exception as e:  # noqa: BLE001 — не мешаем основному запуску
            log(f"проверка ИИ-инфраструктуры упала: {e}")
    ok_ai = True if args.no_ai else start_ai()
    if args.once:
        log("режим --once: проверка завершена")
        return 0 if (ok_static and ok_ai) else 1
    log("оба сервера работают. Ctrl+C — остановить. Лог: trainer.log")
    try:
        while True:
            time.sleep(3600)
    except KeyboardInterrupt:
        log("остановлено пользователем")
    return 0


if __name__ == "__main__":
    sys.exit(main())
