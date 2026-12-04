#!/usr/bin/env python3
"""Локальный ИИ-мост для тренажёра (ai_server.py).

Зачем: тренажёр — статическая страница на http://127.0.0.1:8890. Браузеру нельзя
давать доступа к ключам шлюзов, поэтому рядом крутится этот маленький мост:

  • слушает только 127.0.0.1 (снаружи недоступен);
  • проксирует запросы в Pool Gateway (по умолчанию http://127.0.0.1:8090) —
    OpenAI-совместимый /v1/chat/completions с виртуальными пулами:
      pool-tier1 / pool-tier2 / pool-tier3 — Gateway сам выбирает живой провайдер
      и делает failover, если один упал;
  • при ошибке модели автоматически повторяет запрос на следующем пуле/модели
    (--fallback), поэтому разговор не рвётся из-за одного упавшего провайдера;
  • умеет стриминг: POST /api/chat/stream отдаёт текст по мере генерации,
    чтобы реплика появлялась на экране сразу, а не через минуту;
  • отдаёт браузеру CORS только для локальных страниц.

Запуск (обычно запускается автоматически через start-trainer.cmd):

    python ai_server.py                       # порт 8891, upstream 127.0.0.1:8090, pool-tier1
    python ai_server.py --model pool-tier2    # другой пул по умолчанию
    python ai_server.py --fallback pool-tier2,pool-tier3,qwen/qwen3.7-plus
    python ai_server.py --key-file <файл>     # если шлюзу нужен Bearer

Порядок поиска ключа (если ключа нет — запросы идут без Authorization,
Pool Gateway на 8090 работает и так):
    1. --key-file / MYAI_KEY_FILE
    2. MYAI_API_KEY
    3. ~/.zcode/secrets/pool-admin-token.key
    4. ~/.zcode/secrets/pool-my-ai-gateway.key
    5. WAA_API_KEY из ~/.zcode/workspace/*/.env.docker

Секреты в логи не пишутся: печатается только факт «ключ найден».
"""

import argparse
import json
import os
import queue
import sys
import threading
import time
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

# Windows-консоль по умолчанию в cp1251: русский текст и символы вроде «->»
# роняли процесс с UnicodeEncodeError. Переводим вывод в UTF-8.
for _stream in (sys.stdout, sys.stderr):
    try:
        _stream.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa: BLE001 — старые сборки/перенаправленный вывод
        pass

DEFAULT_UPSTREAM = "http://127.0.0.1:8090"
# Резервный шлюз: если весь пул 8090 лежит (провайдеры отваливаются),
# мост уходит на веб-аккаунты (8082) — они обслуживаются другим стеком.
BACKUP_UPSTREAM = "http://127.0.0.1:8082"
BACKUP_MODELS = ["qwen/qwen3.7-plus", "claude/haiku-5-5"]
# Модели выбираются по ЖИВОМУ замеру задержки (tools_probe_latency.py), а не по паспорту:
# на 2026-11-19 быстрее всех отвечали deepseek-v4-1-flash-1017 (1.6 с), qwen3-8-omni-flash (3.0 с),
# deepseek-v4-pro (4.2 с), kimi-k3-1-pro (4.3 с), agnes-2-5-flash (4.3 с).
# Прежний лидер deepseek-v4-1-flash в тот момент отвечал 28 с — в живом разговоре это провал.
# Конкретные id идут первыми (они не ждут роутер тира с подвисшими провайдерами),
# а виртуальные пулы остаются последней страховкой.
# Замеры показали: конкретная модель часто стоит (её провайдер лежит), а виртуальный
# тир пула отвечает быстро — роутер сам ищет живого провайдера. Замер 2026-11-19:
# pool-smart 2.08 с, pool-tier2 3.33 с, pool-tier1 10.0 с — при том, что почти все
# конкретные модели в тот момент отдавали 502/503.
# Замер 2026-11-19 вечером (tools_probe_latency.py через мост): pool-ai 2.11 с
# (20/20 маршрутов живы), pool-fast 1.49 с, pool-smart 4.19 с, конкретные id —
# от 0.8 до 7.8 с в зависимости от того, какой провайдер пула сейчас стоит.
# Виртуальные тиры идут первыми: роутер пула сам выбирает живого провайдера,
# конкретные id — кандидаты на случай, когда тиры молчат.
DEFAULT_MODEL = "pool-ai"
DEFAULT_FALLBACKS = [
    "pool-fast",
    "pool-smart",
    "pool-tier1",
    "deepseek-v4-1-flash-1017",
    "pool-tier2",
    "solar-mini-4",
    "gpt-6-luna",
    "mimo-2-6-pro",
    "deepseek-v4-pro",
    "pool-tier3",
]
# Гонка запросов (hedging): первые две модели стартуют сразу параллельно,
# остальные подключаются с этим интервалом, если лидер молчит.
HEDGE_AFTER_MS = 600    # живой разговор: молчащую модель меняем быстро
RACE_FIRST = 6  # сколько кандидатов запускать одновременно на старте (живому разговору нужен быстрый)
FIRST_TOKEN_MS = 6000   # если кандидат молчит дольше — закрываем его и берём следующего
DEFAULT_PORT = 8891
UPSTREAM_TIMEOUT = 240  # у веб-аккаунтов ответы бывают небыстрыми

# Замеры «кто ответил быстро» (см. note_win) нужны уже при создании STATE.
WIN_STATS: dict = {}
WIN_LOCK = threading.Lock()

# Независимый канал: любой OpenAI-совместимый эндпоинт, который укажет владелец
# (свой ключ). Хранится только в памяти процесса и (по явной просьбе) в
# ~/.zcode/secrets/trainer-ai-channel.json с правами владельца. Ключи никогда
# не попадают в браузер, в логи и в этот репозиторий. Канал выключен по умолчанию;
# когда включён — идёт в гонке ПЕРВЫМ (свой эндпоинт предсказуемее пула).
CHANNEL = {
    "base": None,       # например https://api.example.com/v1
    "key": None,
    "model": None,
    "enabled": False,
}
CHANNEL_FILE = Path.home() / ".zcode" / "secrets" / "trainer-ai-channel.json"
# Автосохранение прогресса тренажёра: файл рядом с проектом (в .gitignore родителя),
# чтобы чистка браузера не убивала многодневную работу. Только локально.
PROGRESS_FILE = Path(__file__).resolve().parent / "trainer-progress.json"
PROGRESS_MAX_BYTES = 3 * 1024 * 1024


def load_channel() -> None:
    """Подхватить сохранённый канал (если владелец его когда-либо сохранял)."""
    try:
        if CHANNEL_FILE.is_file():
            data = json.loads(CHANNEL_FILE.read_text(encoding="utf-8"))
            if data.get("base") and data.get("key"):
                CHANNEL["base"] = str(data["base"]).rstrip("/")
                CHANNEL["key"] = str(data["key"]).strip()
                CHANNEL["model"] = data.get("model") or None
                CHANNEL["enabled"] = bool(data.get("enabled", True))
    except (OSError, json.JSONDecodeError):
        pass


def save_channel() -> bool:
    """Сохранить канал в файл секретов (0600). False — если не удалось."""
    try:
        CHANNEL_FILE.parent.mkdir(parents=True, exist_ok=True)
        payload = {"base": CHANNEL["base"], "key": CHANNEL["key"],
                   "model": CHANNEL["model"], "enabled": CHANNEL["enabled"]}
        tmp = CHANNEL_FILE.with_suffix(".tmp")
        fd = os.open(str(tmp), os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(payload, fh, ensure_ascii=False)
        os.replace(str(tmp), str(CHANNEL_FILE))
        return True
    except OSError:
        return False

STATE = {
    "key": None,
    "key_source": None,
    "upstream": DEFAULT_UPSTREAM,
    "model": DEFAULT_MODEL,
    "fallbacks": list(DEFAULT_FALLBACKS),
    "hedge_ms": HEDGE_AFTER_MS,
    "win_stats": WIN_STATS,
    "backup": {
        "upstream": BACKUP_UPSTREAM,
        "models": list(BACKUP_MODELS),
        "key": None,
        "key_source": None,
    },
}


def find_key(key_file: str | None) -> tuple[str | None, str | None]:
    """Найти ключ шлюза (если он вообще нужен). Возвращает (ключ, источник)."""
    secrets = Path.home() / ".zcode" / "secrets"
    tools = Path.home() / ".zcode" / "tools"
    if key_file:
        p = Path(os.path.expanduser(key_file))
        if p.is_file():
            return p.read_text(encoding="utf-8").strip(), f"file:{p}"
    env_key = os.environ.get("MYAI_API_KEY")
    if env_key:
        return env_key.strip(), "env:MYAI_API_KEY"
    env_file = os.environ.get("MYAI_KEY_FILE")
    if env_file:
        p = Path(os.path.expanduser(env_file))
        if p.is_file():
            return p.read_text(encoding="utf-8").strip(), f"file:{p}"
    # Pool Gateway (8090): клиентский ключ лежит в pool-config.json (clientApiKey),
    # а если его там нет — используется стандартный 'local-pool-key' из pool-mcp.js.
    pool_cfg = tools / "pool-config.json"
    if pool_cfg.is_file():
        try:
            cfg = json.loads(pool_cfg.read_text(encoding="utf-8"))
            if cfg.get("clientApiKey"):
                return str(cfg["clientApiKey"]).strip(), f"file:{pool_cfg} (clientApiKey)"
            return "local-pool-key", f"pool-config.json без clientApiKey -> стандартный local-pool-key"
        except (OSError, json.JSONDecodeError):
            return "local-pool-key", "pool-config.json нечитаем -> стандартный local-pool-key"
    for name in ("pool-admin-token.key", "pool-my-ai-gateway.key"):
        p = secrets / name
        if p.is_file():
            return p.read_text(encoding="utf-8").strip(), f"file:{p}"
    for env_path in (Path.home() / ".zcode" / "workspace").glob("*/.env.docker"):
        try:
            for line in env_path.read_text(encoding="utf-8", errors="ignore").splitlines():
                if line.startswith("WAA_API_KEY="):
                    return line.split("=", 1)[1].strip(), f"file:{env_path} (WAA_API_KEY)"
        except OSError:
            continue
    return None, None


def find_backup_key() -> tuple[str | None, str | None]:
    """Ключ резервного шлюза (веб-аккаунты на 8082)."""
    p = Path.home() / ".zcode" / "secrets" / "pool-my-ai-gateway.key"
    if p.is_file():
        return p.read_text(encoding="utf-8").strip(), f"file:{p}"
    for env_path in (Path.home() / ".zcode" / "workspace").glob("*/.env.docker"):
        try:
            for line in env_path.read_text(encoding="utf-8", errors="ignore").splitlines():
                if line.startswith("WAA_API_KEY="):
                    return line.split("=", 1)[1].strip(), f"file:{env_path} (WAA_API_KEY)"
        except OSError:
            continue
    return None, None


def _open_upstream(path: str, payload: dict | None, method: str = "POST",
                   upstream: str | None = None, key: str | None = "__state__",
                   timeout: int | None = None):
    """Открыть соединение со шлюзом. upstream/key/timeout можно задать явно."""
    base = (upstream if upstream is not None else STATE["upstream"]).rstrip("/")
    # Канал указывают как «https://…/v1» — тогда лишний /v1 в пути убираем,
    # иначе получится /v1/v1/chat/completions и 404.
    if base.endswith("/v1") and path.startswith("/v1/"):
        url = base + path[3:]
    else:
        url = base + path
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    auth = STATE["key"] if key == "__state__" else key
    if auth:
        req.add_header("Authorization", "Bearer " + auth)
    req.add_header("Content-Type", "application/json")
    return urllib.request.urlopen(req, timeout=timeout or UPSTREAM_TIMEOUT)


def upstream_json_with_timeout(method: str, path: str, payload: dict | None, timeout: int):
    """То же, что upstream_json, но с ограничением времени одной попытки."""
    try:
        with _open_upstream(path, payload, method, timeout=timeout) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            return resp.status, json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", errors="replace")
        try:
            parsed = json.loads(body)
        except json.JSONDecodeError:
            parsed = {"error": {"message": body[:400]}}
        return e.code, parsed
    except Exception as e:  # noqa: BLE001 - таймаут/сеть: идём к следующей модели
        return 599, {"error": {"message": f"нет ответа за {timeout} с: {e}"}}


def upstream_json(method: str, path: str, payload: dict | None):
    """Запрос в шлюз с разбором JSON. Возвращает (status, json)."""
    try:
        with _open_upstream(path, payload, method) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            return resp.status, json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", errors="replace")
        try:
            parsed = json.loads(body)
        except json.JSONDecodeError:
            parsed = {"error": {"message": body[:400]}}
        return e.code, parsed
    except Exception as e:  # сеть, таймаут и т.п.
        return 599, {"error": {"message": f"шлюз недоступен: {e}"}}


# Живой разговор требует ответа за секунды, а пул «дышит»: одна и та же модель
# сегодня отвечает за 1.5 с, завтра за 25 с. Поэтому мост запоминает, кто реально
# отвечал быстро (скользящее среднее по времени до первого куска) и ставит таких
# кандидатов первыми в гонке. Замеры живут только в памяти процесса.


def note_win(model: str, seconds: float) -> None:
    if not model:
        return
    with WIN_LOCK:
        prev = WIN_STATS.get(model)
        WIN_STATS[model] = seconds if prev is None else prev * 0.6 + seconds * 0.4


def order_fast_first(models: list) -> list:
    """Сначала те, что уже отвечали быстро; ничего не переставляем при равенстве."""
    if not WIN_STATS:
        return list(models)

    def key(m):
        name = m["model"] if isinstance(m, dict) else m
        return WIN_STATS.get(name, 999.0)

    return sorted(models, key=key)


def channel_candidates() -> list:
    """Кандидаты собственного канала: [{model, upstream, key}] или [].

    Канал — обычный OpenAI-совместимый эндпоинт владельца. Он предсказуемее пула,
    поэтому в гонке идёт первым. Пусто — если владелец ничего не включал.
    """
    if not (CHANNEL["enabled"] and CHANNEL["base"] and CHANNEL["key"]):
        return []
    models = []
    if CHANNEL["model"]:
        models.append(CHANNEL["model"])
    else:
        models.extend(["gpt-4o-mini", "deepseek-chat"])
    return [{"model": m, "upstream": CHANNEL["base"], "key": CHANNEL["key"]} for m in models]


def chat_with_fallback(messages: list, model: str | None, max_tokens: int, temperature):
    """Один запрос к модели с перебором fallback-моделей.

    Возвращает (ok, text, used_model, attempts, elapsed_ms). Перебираем:
    выбранную модель -> fallback-пулы/модели. Это спасает разговор, когда
    конкретный провайдер отвалился (HTTP 5xx/таймаут).
    """
    chain = []
    for m in [model or STATE["model"]] + list(STATE["fallbacks"]):
        if m and m not in chain:
            chain.append(m)
    chain = order_fast_first(chain)
    started = time.time()
    attempts = []

    def _try(candidate, upstream=None, key=None):
        """Одна попытка с выбранным шлюзом. Возвращает True — если получили текст."""
        body = {"model": candidate, "messages": messages, "max_tokens": max_tokens}
        if temperature is not None:
            body["temperature"] = temperature
        t0 = time.time()
        if upstream is None:
            status, resp = upstream_json_with_timeout("POST", "/v1/chat/completions", body, 45)
        else:
            try:
                with _open_upstream("/v1/chat/completions", body, "POST",
                                    upstream=upstream, key=key, timeout=45) as r:
                    raw = r.read().decode("utf-8", errors="replace")
                    status, resp = r.status, (json.loads(raw) if raw else {})
            except urllib.error.HTTPError as e:
                status, resp = e.code, {"error": {"message": f"HTTP {e.code}"}}
            except Exception as e:  # noqa: BLE001
                status, resp = 599, {"error": {"message": str(e)[:200]}}
        ms = int((time.time() - t0) * 1000)
        if status == 200:
            try:
                text = resp["choices"][0]["message"]["content"] or ""
            except (KeyError, IndexError, TypeError):
                attempts.append({"model": candidate, "ms": ms, "error": "неожиданный формат ответа"})
                return None
            if not text:
                attempts.append({"model": candidate, "ms": ms, "error": "пустой ответ"})
                return None
            attempts.append({"model": candidate, "ms": ms, "ok": True})
            note_win(candidate, ms / 1000.0)
            return (text, resp.get("model", candidate))
        err = resp.get("error") if isinstance(resp, dict) else None
        msg = (err.get("message") if isinstance(err, dict) else err) or f"HTTP {status}"
        attempts.append({"model": candidate, "ms": ms, "error": str(msg)[:200]})
        return None

    # Собственный канал — до пула: он предсказуемее и не зависит от чужих провайдеров.
    for cand in channel_candidates():
        got = _try(cand["model"], cand["upstream"], cand["key"])
        if got:
            return True, got[0], got[1], attempts, int((time.time() - started) * 1000)
    for candidate in chain:
        got = _try(candidate)
        if got:
            return True, got[0], got[1], attempts, int((time.time() - started) * 1000)
    # Основной шлюз не ответил ни одной моделью - пробуем резервный (веб-аккаунты).
    backup = STATE.get("backup") or {}
    if backup.get("upstream") and backup.get("models") and STATE["upstream"] != backup["upstream"]:
        for candidate in backup["models"]:
            body = {"model": candidate, "messages": messages, "max_tokens": max_tokens}
            if temperature is not None:
                body["temperature"] = temperature
            t0 = time.time()
            text = None
            ms = 0
            parsed = {}
            try:
                with _open_upstream("/v1/chat/completions", body, "POST",
                                    upstream=backup["upstream"], key=backup.get("key")) as resp:
                    raw = resp.read().decode("utf-8", errors="replace")
                    parsed = json.loads(raw) if raw else {}
                    ms = int((time.time() - t0) * 1000)
                    text = parsed["choices"][0]["message"]["content"] or ""
            except urllib.error.HTTPError as e:
                attempts.append({"model": candidate, "ms": int((time.time() - t0) * 1000),
                                 "error": f"HTTP {e.code} (backup)"})
                continue
            except Exception as e:  # noqa: BLE001
                attempts.append({"model": candidate, "ms": int((time.time() - t0) * 1000),
                                 "error": f"backup: {str(e)[:160]}"})
                continue
            attempts.append({"model": candidate + " (backup)", "ms": ms, "ok": True})
            return True, text, parsed.get("model", candidate), attempts, int((time.time() - started) * 1000)
    return False, "", None, attempts, int((time.time() - started) * 1000)


def _pump_stream(candidate: str, body: dict, out_q: "queue.Queue", registry: dict,
                 upstream: str | None = None, key: str | None = "__state__", real_models: dict | None = None):
    """Читает SSE-поток одной модели и кладёт куски текста в общую очередь.

    Живёт в отдельном потоке: так несколько моделей можно запускать параллельно
    (гонка) и брать ту, что ответила первой, вместо ожидания таймаута подвисшей.
    upstream/key позволяют гонять кандидатов и на резервном шлюзе.
    """
    try:
        resp = _open_upstream("/v1/chat/completions", body, upstream=upstream, key=key)
    except Exception as e:  # noqa: BLE001
        out_q.put(("error", candidate, str(e)[:200]))
        return
    registry[candidate] = resp
    try:
        ctype = (resp.headers.get("Content-Type") or "").lower()
        if "text/event-stream" not in ctype:
            # Не все апстримы умеют стриминг: шлюз тогда отдаёт обычный JSON.
            # Принимаем его как один большой «кусок» — разговор всё равно работает.
            raw = resp.read().decode("utf-8", errors="replace")
            try:
                obj = json.loads(raw)
                msg = obj["choices"][0]["message"] or {}
                text = msg.get("content") or ""
            except (json.JSONDecodeError, KeyError, IndexError, TypeError):
                out_q.put(("error", candidate, "ответ не в формате SSE/JSON"))
                return
            if not text and (msg.get("reasoning") or msg.get("reasoning_content")):
                # Модель ушла целиком в размышления и не оставила ответа — честно
                # сообщаем пустым ответом, чтобы гонка взяла следующего кандидата.
                out_q.put(("done", candidate, None))
                return
            if text:
                out_q.put(("delta", candidate, text))
            out_q.put(("done", candidate, None))
            return
        last_alive = [0.0]
        for raw in resp:
            # Шлюз присылает ": ping" как heartbeat — просто пропускаем.
            line = raw.decode("utf-8", errors="replace").strip()
            if not line or line.startswith(":"):
                continue
            if not line.startswith("data:"):
                continue
            data = line[5:].strip()
            if data == "[DONE]":
                break
            try:
                chunk = json.loads(data)
                delta_obj = chunk["choices"][0].get("delta") or {}
                delta = delta_obj.get("content") or ""
                thinking = delta_obj.get("reasoning") or delta_obj.get("reasoning_content") or ""
            except (json.JSONDecodeError, KeyError, IndexError, TypeError):
                continue
            if not delta and thinking:
                # «Думающая» модель: рассуждения клиенту не отдаём, но это значит,
                # что кандидат жив и работает. Иначе его убивал бы сторож тишины —
                # так и появлялись «пустые ответы» при живых моделях.
                now = time.time()
                if now - last_alive[0] > 1.0:
                    last_alive[0] = now
                    out_q.put(("alive", candidate, None))
                continue
            if real_models is not None:
                # Виртуальный тир пула отвечает от имени конкретной модели — покажем её.
                mm = chunk.get("model")
                if mm:
                    real_models[candidate] = str(mm)
            if delta:
                out_q.put(("delta", candidate, delta))
        out_q.put(("done", candidate, None))
    except Exception as e:  # noqa: BLE001 — соединение могли закрыть как проигравшего
        out_q.put(("error", candidate, str(e)[:200]))
    finally:
        try:
            resp.close()
        except Exception:  # noqa: BLE001
            pass


class Handler(BaseHTTPRequestHandler):
    server_version = "TrainerAIBridge/2.0"
    protocol_version = "HTTP/1.1"

    # --- утилиты ---
    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")

    def _send(self, status: int, obj: dict):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self._cors()
        self.end_headers()
        self.wfile.write(body)

    def _local_only(self) -> bool:
        host = (self.client_address[0] or "").replace("::ffff:", "")
        if host in ("127.0.0.1", "::1", "localhost"):
            return True
        self._send(403, {"ok": False, "error": "мост доступен только с 127.0.0.1"})
        return False

    def log_message(self, fmt, *args):  # тихий лог
        sys.stderr.write("[ai_server] %s %s\n" % (self.command, self.path.split("?")[0]))

    # --- маршруты ---
    def do_OPTIONS(self):  # noqa: N802
        if not self._local_only():
            return
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):  # noqa: N802
        if not self._local_only():
            return
        path = self.path.split("?")[0]
        if path in ("/", "/api/health"):
            # /v1/models дергается на каждый опрос страницы — кэшируем на 15 с.
            now = time.time()
            cache = STATE.get("models_cache")
            if cache and now - cache["at"] < 15:
                status, models = cache["status"], cache["models"]
            else:
                status, models = upstream_json("GET", "/v1/models", None)
                STATE["models_cache"] = {"at": now, "status": status, "models": models}
            ids = [m.get("id") for m in (models.get("data") or [])] if status == 200 else []
            self._send(200, {
                "ok": status == 200,
                "bridge": "trainer-ai-bridge",
                "version": 2,
                "upstream": STATE["upstream"],
                "model": STATE["model"],
                "fallbacks": STATE["fallbacks"],
                "key_found": bool(STATE["key"]),
                "key_source": STATE["key_source"],
                "upstream_status": status,
                "models_available": len(ids),
                "streaming": True,
                "backup": {"upstream": STATE["backup"]["upstream"], "models": STATE["backup"]["models"],
                           "key_found": bool(STATE["backup"]["key"])},
                "channel": {"enabled": CHANNEL["enabled"], "base": CHANNEL["base"],
                            "model": CHANNEL["model"], "key_found": bool(CHANNEL["key"])},
                "win_stats": {k: round(v, 2) for k, v in list(WIN_STATS.items())[:12]},
                "error": None if status == 200 else (
                    models.get("error", {}).get("message") if isinstance(models.get("error"), dict) else models.get("error")
                ),
            })
            return
        if path == "/api/progress":
            info = {"ok": True, "exists": PROGRESS_FILE.is_file()}
            if info["exists"]:
                try:
                    raw = PROGRESS_FILE.read_text(encoding="utf-8")
                    info["bytes"] = len(raw.encode("utf-8"))
                    info["modified"] = time.strftime("%Y-%m-%d %H:%M", time.localtime(PROGRESS_FILE.stat().st_mtime))
                except OSError as e:
                    info = {"ok": False, "error": str(e)[:120], "exists": False}
            self._send(200, info)
            return
        if path == "/api/models":
            status, models = upstream_json("GET", "/v1/models", None)
            if status != 200:
                self._send(502, {"ok": False, "status": status, "error": models})
                return
            ids = sorted(set(m.get("id") for m in (models.get("data") or []) if m.get("id")))
            # Сначала виртуальные пулы (failover), потом обычные модели.
            tiers = ["pool-ai", "pool-fast", "pool-smart", "pool-tier1", "pool-tier2", "pool-tier3", "zcode-my-ai"]
            self._send(200, {
                "ok": True,
                "default": STATE["model"],
                "tiers": [t for t in tiers],
                "models": tiers + [i for i in ids if i not in tiers][:120],
                "total": len(ids),
            })
            return
        self._send(404, {"ok": False, "error": "неизвестный путь"})

    def _read_payload(self):
        try:
            length = int(self.headers.get("Content-Length") or 0)
            payload = json.loads(self.rfile.read(length).decode("utf-8") or "{}")
        except (ValueError, json.JSONDecodeError) as e:
            self._send(400, {"ok": False, "error": f"плохой JSON: {e}"})
            return None
        messages = payload.get("messages")
        if not isinstance(messages, list) or not messages:
            self._send(400, {"ok": False, "error": "нужен непустой список messages"})
            return None
        return payload

    def do_POST(self):  # noqa: N802
        if not self._local_only():
            return
        path = self.path.split("?")[0]
        if path == "/api/chat":
            return self._handle_chat()
        if path == "/api/chat/stream":
            return self._handle_chat_stream()
        if path == "/api/channel":
            return self._handle_channel()
        if path == "/api/progress":
            return self._handle_progress()
        self._send(404, {"ok": False, "error": "неизвестный путь"})

    def _handle_progress(self):
        """Сохранить/отдать снапшот прогресса тренажёра (локальный файл рядом с проектом).

        Тело: {"snapshot": {...}} — записать; {} — прочитать обратно.
        Приватность: файл лежит только на этой машине, наружу не уходит.
        """
        try:
            length = int(self.headers.get("Content-Length") or 0)
            payload = json.loads(self.rfile.read(length).decode("utf-8") or "{}") if length else {}
        except (ValueError, json.JSONDecodeError) as e:
            self._send(400, {"ok": False, "error": f"плохой JSON: {e}"})
            return
        snapshot = payload.get("snapshot")
        if snapshot is None:
            # Чтение: вернуть сохранённый снапшот.
            if not PROGRESS_FILE.is_file():
                self._send(404, {"ok": False, "error": "сохранённого прогресса нет"})
                return
            try:
                raw = PROGRESS_FILE.read_text(encoding="utf-8")
                self._send(200, {"ok": True, "snapshot": json.loads(raw)})
            except (OSError, json.JSONDecodeError) as e:
                self._send(500, {"ok": False, "error": str(e)[:160]})
            return
        blob = json.dumps(snapshot, ensure_ascii=False)
        if len(blob.encode("utf-8")) > PROGRESS_MAX_BYTES:
            self._send(413, {"ok": False, "error": "снапшот слишком большой"})
            return
        try:
            tmp = PROGRESS_FILE.with_suffix(".tmp")
            tmp.write_text(blob, encoding="utf-8")
            os.replace(str(tmp), str(PROGRESS_FILE))
        except OSError as e:
            self._send(500, {"ok": False, "error": str(e)[:160]})
            return
        keys = snapshot.get("keys") if isinstance(snapshot, dict) else None
        self._send(200, {"ok": True, "saved": True, "keys": len(keys) if isinstance(keys, dict) else 0,
                         "at": time.strftime("%Y-%m-%d %H:%M:%S")})

    def _handle_channel(self):
        """Включить/выключить/сохранить собственный OpenAI-совместимый канал.

        Тело: {base?, key?, model?, enabled?, save?}. Ключ принимается только с
        loopback и нигде не печатается. save=true — пишет файл 0600 в secrets.
        """
        try:
            length = int(self.headers.get("Content-Length") or 0)
            payload = json.loads(self.rfile.read(length).decode("utf-8") or "{}")
        except (ValueError, json.JSONDecodeError) as e:
            self._send(400, {"ok": False, "error": f"плохой JSON: {e}"})
            return
        if payload.get("base") is not None:
            CHANNEL["base"] = str(payload["base"]).strip().rstrip("/") or None
        if payload.get("key") is not None:
            CHANNEL["key"] = str(payload["key"]).strip() or None
        if payload.get("model") is not None:
            CHANNEL["model"] = str(payload["model"]).strip() or None
        if payload.get("enabled") is not None:
            CHANNEL["enabled"] = bool(payload["enabled"])
        saved = False
        if payload.get("save"):
            saved = save_channel() if (CHANNEL["base"] and CHANNEL["key"]) else False
        self._send(200, {
            "ok": True,
            "enabled": CHANNEL["enabled"],
            "base": CHANNEL["base"],
            "model": CHANNEL["model"],
            "key_found": bool(CHANNEL["key"]),
            "saved": saved,
        })

    def _handle_chat(self):
        payload = self._read_payload()
        if payload is None:
            return
        ok, text, used, attempts, elapsed = chat_with_fallback(
            payload["messages"],
            payload.get("model"),
            int(payload.get("max_tokens") or 500),
            payload.get("temperature"),
        )
        if not ok:
            self._send(502, {
                "ok": False,
                "error": "все модели из цепочки не ответили",
                "attempts": attempts,
            })
            return
        self._send(200, {
            "ok": True,
            "text": text,
            "model": used,
            "attempts": attempts,
            "elapsed_ms": elapsed,
        })

    def _handle_chat_stream(self):
        """Стриминг с гонкой моделей: текст отдаём по мере генерации.

        Кандидаты запускаются с опережением: если текущая модель молчит дольше
        hedge_ms, параллельно стартует следующая. Победитель — та, чей первый
        кусок текста пришёл раньше; проигравшие соединения закрываются. Поэтому
        «живой разговор» не встаёт на 30–40 секунд из-за подвисшего провайдера.
        """
        payload = self._read_payload()
        if payload is None:
            return
        messages = payload["messages"]
        model = payload.get("model") or STATE["model"]
        max_tokens = int(payload.get("max_tokens") or 500)
        # Кандидаты: {model, upstream, key}. Основной шлюз + резервный (веб-аккаунты)
        # вперемешку: разные стеки в одной гонке — если пул стоит, быстрый веб-аккаунт
        # выигрывает, а не ждёт, пока переберутся все модели пула.
        seen_models = set()

        def _cand(m, upstream=None, key="__state__"):
            if not m or m in seen_models:
                return None
            seen_models.add(m)
            return {"model": m, "upstream": upstream, "key": key}

        primary = []
        for m in [model] + list(STATE["fallbacks"]):
            c = _cand(m)
            if c:
                primary.append(c)
        backup = STATE.get("backup") or {}
        backups = []
        # Без ключа резервный шлюз отвечает 401 — не занимаем им слот в гонке.
        if backup.get("key") and backup.get("upstream") and backup.get("models") and STATE["upstream"] != backup["upstream"]:
            for m in backup["models"]:
                c = _cand(m, backup["upstream"], backup.get("key"))
                if c:
                    backups.append(c)
        # Собственный канал (если включён) — вне конкуренции: он идёт первым в списке.
        for c in channel_candidates():
            cand = _cand(c["model"], c["upstream"], c["key"])
            if cand:
                primary.insert(0, cand)
        # Быстрые (по прошлым замерам) кандидаты — раньше, затем обычное чередование.
        primary = order_fast_first(primary)
        # Чередование: 2 основных, 1 резервный, далее остальные основные, потом резервные.
        chain = primary[:2] + backups[:1] + primary[2:3] + backups[1:2] + primary[3:] + backups[2:]

        started = time.time()
        out_q = queue.Queue()
        registry = {}
        race = {"winner": None, "started": [], "errors": {}, "first_at": {}, "dead": [], "pass": 0}
        real_models = {}
        hedge_ms = int(STATE.get("hedge_ms") or HEDGE_AFTER_MS)
        first_token_ms = int(STATE.get("first_token_ms") or FIRST_TOKEN_MS)

        def start_candidate(idx: int) -> bool:
            if idx >= len(chain):
                return False
            cand = chain[idx]
            candidate = cand["model"] if isinstance(cand, dict) else cand
            if candidate in race["started"]:
                return False
            race["started"].append(candidate)
            body = {"model": candidate, "messages": messages, "max_tokens": max_tokens, "stream": True}
            if payload.get("temperature") is not None:
                body["temperature"] = payload["temperature"]
            upstream = cand["upstream"] if isinstance(cand, dict) else None
            key = cand.get("key", "__state__") if isinstance(cand, dict) else "__state__"
            race["first_at"][candidate] = time.time()
            threading.Thread(target=_pump_stream,
                             args=(candidate, body, out_q, registry, upstream, key, real_models),
                             daemon=True).start()
            sys.stderr.write("[ai_server] stream: запускаю %s\n" % candidate)
            return True

        def restart_race(reason: str) -> bool:
            """Все кандидаты кончились без ответа. Одна полная повторная попытка:
            пул «дышит», и через секунду те же модели часто отвечают нормально.
            Клиент при этом ещё не получил ни одного байта — повтор для него незаметен."""
            if race["pass"] >= 1:
                return False
            race["pass"] += 1
            race["started"] = []
            race["dead"] = []
            race["first_at"] = {}
            race["errors"] = {}
            sys.stderr.write("[ai_server] stream: цепочка не ответила (%s) — вторая попытка\n" % reason)
            time.sleep(0.6)
            return True

        def sweep_silent():
            """Живой разговор не может ждать молчуна: закрываем и берём следующего."""
            if race["winner"] is not None:
                return
            now = time.time()
            for cand, at in list(race["first_at"].items()):
                if cand in race["dead"] or now - at < first_token_ms / 1000.0:
                    continue
                race["dead"].append(cand)
                race["errors"][cand] = "молчит дольше %d с" % (first_token_ms // 1000)
                resp = registry.get(cand)
                if resp is not None:
                    try:
                        resp.close()
                    except Exception:  # noqa: BLE001
                        pass
                sys.stderr.write("[ai_server] stream: %s молчит — закрываю\n" % cand)

        def close_losers(winner: str):
            for cand, resp in list(registry.items()):
                if winner and cand == winner:
                    continue
                try:
                    resp.close()
                except Exception:  # noqa: BLE001
                    pass

        def open_client_stream(winner: str):
            self.send_response(200)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Accel-Buffering", "no")
            self.send_header("X-Model", winner)
            self._cors()
            self.send_header("Transfer-Encoding", "chunked")
            self.end_headers()

        def write_chunk(obj: dict):
            blob = json.dumps(obj, ensure_ascii=False).encode("utf-8")
            self.wfile.write(b"%x\r\n%s\r\n" % (len(blob), blob))
            self.wfile.flush()

        def write_tail(winner: str, error=None):
            trail = {"done": True, "model": real_models.get(winner, winner),
                     "requested": winner, "elapsed_ms": int((time.time() - started) * 1000)}
            if error:
                trail["error"] = str(error)[:160]
            write_chunk(trail)
            self.wfile.write(b"0\r\n\r\n")
            self.wfile.flush()

        if not start_candidate(0):
            self._send(502, {"ok": False, "error": "нет моделей в цепочке"})
            return

        next_idx = 1
        # Стартуем сразу несколько кандидатов: у кого быстрее придёт первый кусок — тот и ведёт.
        while next_idx < min(RACE_FIRST, len(chain)) and start_candidate(next_idx):
            next_idx += 1
        hedge_deadline = time.time() + hedge_ms / 1000.0
        # Живой разговор не может ждать 4 минуты: после второго прохода отдаём ошибку,
        # а приложение уже само повторит запрос и извинится голосом.
        hard_deadline = started + min(UPSTREAM_TIMEOUT, 75)

        while True:
            if race["winner"] is None and time.time() - started > 0.5:
                sweep_silent()
            if time.time() > hard_deadline:
                if race["winner"]:
                    try:
                        write_tail(race["winner"], "превышено время ожидания")
                    except OSError:
                        pass
                else:
                    self._send(504, {"ok": False, "error": "модели не ответили (таймаут)"})
                close_losers(race["winner"] or "")
                return
            try:
                kind, candidate, data = out_q.get(timeout=0.25)
                if candidate in race["dead"]:
                    if kind == "alive":
                        continue
                    continue
                if kind == "alive":
                    # Кандидат думает — продлеваем ему срок, но клиенту ничего не шлём.
                    race["first_at"][candidate] = time.time()
                    continue
            except queue.Empty:
                if race["winner"] is None and time.time() >= hedge_deadline:
                    if start_candidate(next_idx):
                        next_idx += 1
                        hedge_deadline = time.time() + hedge_ms / 1000.0
                    elif next_idx >= len(chain):
                        hedge_deadline = time.time() + 1.0  # все запущены, просто ждём
                continue

            if kind == "delta":
                if race["winner"] is None:
                    race["winner"] = candidate
                    note_win(candidate, time.time() - started)
                    open_client_stream(candidate)
                    close_losers(candidate)
                if candidate == race["winner"]:
                    try:
                        write_chunk({"d": data})
                    except OSError:
                        close_losers(race["winner"])
                        return
                continue

            if kind == "error":
                race["errors"][candidate] = str(data)[:160]
                if race["winner"] is None:
                    sys.stderr.write("[ai_server] stream: %s ошибка (%s)\n" % (candidate, data))
                    if not start_candidate(next_idx) and next_idx >= len(chain):
                        if restart_race("ошибки моделей"):
                            next_idx = 0
                            while next_idx < min(RACE_FIRST, len(chain)) and start_candidate(next_idx):
                                next_idx += 1
                            hedge_deadline = time.time() + hedge_ms / 1000.0
                            continue
                        self._send(502, {"ok": False, "error": "все модели из цепочки не ответили (stream)",
                                         "attempts": race["errors"], "last_error": str(data)[:160]})
                        return
                    next_idx += 1
                continue

            if kind == "done":
                if race["winner"] is None:
                    if not start_candidate(next_idx) and next_idx >= len(chain):
                        if restart_race("пустые ответы"):
                            next_idx = 0
                            while next_idx < min(RACE_FIRST, len(chain)) and start_candidate(next_idx):
                                next_idx += 1
                            hedge_deadline = time.time() + hedge_ms / 1000.0
                            continue
                        self._send(502, {"ok": False, "error": "модели вернули пустой ответ",
                                         "attempts": race["errors"]})
                        return
                    next_idx += 1
                    continue
                if candidate == race["winner"]:
                    write_tail(candidate)
                    close_losers(candidate)
                    return
                continue


def main():
    ap = argparse.ArgumentParser(description="Локальный ИИ-мост для тренажёра")
    ap.add_argument("--port", type=int, default=DEFAULT_PORT)
    ap.add_argument("--upstream", default=DEFAULT_UPSTREAM)
    ap.add_argument("--model", default=DEFAULT_MODEL)
    ap.add_argument("--fallback", default=",".join(DEFAULT_FALLBACKS),
                    help="модели/пулы через запятую для повтора при сбое")
    ap.add_argument("--key-file", default=None, help="файл с ключом шлюза (если нужен)")
    ap.add_argument("--channel-base", default=os.environ.get("TRAINER_AI_CHANNEL_BASE"),
                    help="собственный OpenAI-совместимый эндпоинт (например https://api.example.com/v1)")
    ap.add_argument("--channel-key", default=os.environ.get("TRAINER_AI_CHANNEL_KEY"),
                    help="ключ собственного канала (в логи не печатается)")
    ap.add_argument("--channel-model", default=os.environ.get("TRAINER_AI_CHANNEL_MODEL"),
                    help="модель собственного канала")
    ap.add_argument("--backup-upstream", default=BACKUP_UPSTREAM)
    ap.add_argument("--backup-models", default=",".join(BACKUP_MODELS))
    ap.add_argument("--hedge-ms", type=int, default=HEDGE_AFTER_MS,
                    help="через сколько мс запускать следующую модель параллельно (гонка)")
    ap.add_argument("--no-key", action="store_true",
                    help="не отправлять Authorization вообще (Pool Gateway на 8090 принимает loopback-запросы без ключа)")
    args = ap.parse_args()

    STATE["upstream"] = args.upstream
    STATE["model"] = args.model
    STATE["fallbacks"] = [s.strip() for s in (args.fallback or "").split(",") if s.strip()]
    STATE["hedge_ms"] = int(args.hedge_ms)
    if args.backup_upstream:
        STATE["backup"]["upstream"] = args.backup_upstream
    if args.backup_models:
        STATE["backup"]["models"] = [m.strip() for m in args.backup_models.split(",") if m.strip()]
    bk, bk_src = find_backup_key()
    load_channel()  # сохранённый ранее канал (~/.zcode/secrets/trainer-ai-channel.json)
    if args.channel_base:
        CHANNEL["base"] = str(args.channel_base).strip().rstrip("/")
    if args.channel_key:
        CHANNEL["key"] = str(args.channel_key).strip()
    if args.channel_model:
        CHANNEL["model"] = str(args.channel_model).strip()
    if CHANNEL["base"] and CHANNEL["key"]:
        CHANNEL["enabled"] = True
    STATE["backup"]["key"] = bk
    STATE["backup"]["key_source"] = bk_src
    if args.no_key:
        STATE["key"], STATE["key_source"] = None, "отключён (--no-key)"
    else:
        STATE["key"], STATE["key_source"] = find_key(args.key_file)

    print(f"[ai_server] шлюз: {STATE['upstream']} · пул: {STATE['model']} · fallback: {STATE['fallbacks']}")
    if CHANNEL["enabled"]:
        print(f"[ai_server] свой канал включён: {CHANNEL['base']} · модель {CHANNEL['model'] or 'авто'} (ключ не печатается)")
    if STATE["key"]:
        print(f"[ai_server] ключ найден ({STATE['key_source']}) — значение не печатается")
    else:
        print("[ai_server] ключ не найден — работаю без Authorization (для Pool Gateway на 8090 это нормально)")

    srv = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    print(f"[ai_server] слушаю http://127.0.0.1:{args.port}")
    print("[ai_server] эндпоинты: GET /api/health · GET /api/models · POST /api/chat · POST /api/chat/stream")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\n[ai_server] остановлен")


if __name__ == "__main__":
    main()
