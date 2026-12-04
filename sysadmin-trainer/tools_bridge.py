"""Клиент локального ИИ-моста (127.0.0.1:8891) — общий для тестовых скриптов.

Важное: мост отдаёт поток СКЛЕЕННЫМИ JSON-объектами без переводов строк
({"d": "..."}{"done": true, ...}), поэтому читать его надо не по строкам,
а инкрементальным декодером. На этом легко получить «пустой ответ» там,
где на самом деле пришёл текст.
"""
import json
import sys
import time
import urllib.error
import urllib.request

BRIDGE = "http://127.0.0.1:8891"
_DEC = json.JSONDecoder()


def fix_stdout():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa: BLE001
        pass


def iter_stream(resp):
    """Разбирает поток моста: {"d": "..."} и финальный {"done": true, ...}."""
    buf = ""
    while True:
        raw = resp.read(2048)
        if not raw:
            break
        buf += raw.decode("utf-8", "replace")
        while buf:
            buf = buf.lstrip()
            if not buf:
                break
            if buf.startswith("data:"):
                buf = buf[5:].lstrip()
                continue
            if buf.startswith("[DONE]"):
                buf = buf[6:]
                yield {"done": True}
                continue
            try:
                obj, idx = _DEC.raw_decode(buf)
            except ValueError:
                break  # объект не дочитан — ждём следующий кусок
            buf = buf[idx:]
            yield obj
    buf = buf.strip()
    if buf:
        try:
            yield _DEC.raw_decode(buf)[0]
        except ValueError:
            pass


def stream_chat(messages, model=None, max_tokens=220, timeout=60):
    """Один запрос к мосту. Возвращает dict: text, model, t_first, t_all, error."""
    payload = {"messages": messages, "max_tokens": max_tokens}
    if model:
        payload["model"] = model
    req = urllib.request.Request(
        BRIDGE + "/api/chat/stream",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
    )
    t0 = time.time()
    text = ""
    winner = ""
    error = ""
    first = None
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            for obj in iter_stream(resp):
                if not isinstance(obj, dict):
                    continue
                piece = obj.get("d")
                if piece:
                    if first is None:
                        first = time.time() - t0
                    text += piece
                    continue
                if obj.get("done"):
                    winner = obj.get("model") or ""
                    if obj.get("error"):
                        error = str(obj["error"])[:200]
                    continue
                if obj.get("error"):
                    error = str(obj["error"])[:200]
    except urllib.error.HTTPError as exc:
        try:
            body = exc.read().decode("utf-8", "replace")[:300]
        except Exception:  # noqa: BLE001
            body = ""
        error = "HTTP %s %s" % (exc.code, body)
    except Exception as exc:  # noqa: BLE001
        error = repr(exc)[:200]
    return {"text": text, "model": winner, "t_first": first, "t_all": time.time() - t0, "error": error}


if __name__ == "__main__":
    fix_stdout()
    r = stream_chat([{"role": "user", "content": "Say exactly: PONG"}], max_tokens=20)
    print(json.dumps({k: v for k, v in r.items() if k != "text"}, ensure_ascii=False))
    print("текст:", r["text"][:120])
