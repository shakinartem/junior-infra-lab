"""Замер задержки моделей через локальный мост (тот же путь, что у тренажёра).

Читает поток моста корректным парсером из tools_bridge.py: мост отдаёт склеенные
JSON-объекты без переводов строк, и чтение «по строкам» даёт ложные пустые ответы.

Запуск: python tools_probe_latency.py [модель ...]
"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tools_bridge import fix_stdout, stream_chat  # noqa: E402

fix_stdout()

DEFAULT_MODELS = [
    "deepseek-v4-1-flash-1017",
    "deepseek-v4-pro",
    "deepseek-v4-1-flash",
    "solar-mini-4",
    "gpt-6-luna",
    "muse-ember",
    "mimo-2-6-pro",
    "mimo-2-6-flash",
    "deepai-cyber",
    "crouton-alpha",
    "glyph-cluster",
    "glm-5-3",
    "qwen3-8-omni-flash",
    "gemini-3-8-flash",
    "kimi-k3-1-pro",
    "agnes-2-5-flash",
    "pool-fast",
    "pool-tier1",
    "pool-tier2",
]
MODELS = sys.argv[1:] or DEFAULT_MODELS

PROMPT = "You are chatting with a student. Reply with one short friendly question about their day."
results = {}


def probe(model):
    r = stream_chat([{"role": "user", "content": PROMPT}], model=model, max_tokens=60, timeout=45)
    results[model] = (r["t_first"], r["t_all"], r["model"], " ".join(r["text"].split())[:58], r["error"])


SERIAL = True
if SERIAL:
    for m in MODELS:
        probe(m)
        time.sleep(1.5)
else:
    threads = [threading.Thread(target=probe, args=(m,)) for m in MODELS]
    for t in threads:
        t.start()
    for t in threads:
        t.join()

rows = []
for m in MODELS:
    first, total, winner, text, err = results.get(m, (None, 0, "", "", "нет результата"))
    rows.append((m, first, total, winner, text, err))

# Последовательно: параллельный залп забивает пул и рождает ложные «все мертвы».

print(f"{'запрошено':26s} {'t_first':>8s} {'t_all':>7s}  ответила модель / текст")
for m, first, total, winner, text, err in rows:
    fs = f"{first:.2f}" if first is not None else "   —"
    who = winner or "(никто)"
    print(f"{m:26s} {fs:>8s} {total:7.2f}  {who:26s} {text or ('ОШИБКА: ' + err)}")

good = sorted([r for r in rows if r[1] is not None and r[1] < 8.0], key=lambda r: r[1])
print("\nБЫСТРЫЕ (первый кусок < 8 с):")
for r in good:
    print(f"  {r[0]:26s} {r[1]:5.2f} с → ответила {r[3] or '(?)'}")
if not good:
    print("  ни одной")
