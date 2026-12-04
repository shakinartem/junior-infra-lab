import io
import json
import sys
import time
import urllib.request

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

body = json.dumps({"messages": [{"role": "user", "content": "Say exactly: PONG"}], "max_tokens": 20}).encode("utf-8")
req = urllib.request.Request(
    "http://127.0.0.1:8891/api/chat/stream", data=body,
    headers={"Content-Type": "application/json"},
)
t0 = time.time()
try:
    with urllib.request.urlopen(req, timeout=240) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        print("HTTP", resp.status, "| model header:", resp.headers.get("X-Model"), "| bytes:", len(raw), "| sec:", round(time.time() - t0, 1))
        print(raw[:400])
except urllib.error.HTTPError as e:
    raw = e.read().decode("utf-8", errors="replace")
    print("HTTP ERROR", e.code, "| sec:", round(time.time() - t0, 1))
    print(raw[:800])
except Exception as e:  # noqa: BLE001
    print("EXC:", repr(e), "| sec:", round(time.time() - t0, 1))