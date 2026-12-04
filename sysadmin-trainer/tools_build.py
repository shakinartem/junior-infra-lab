#!/usr/bin/env python3
"""tools_build.py — поднять штамп сборки (build.txt + meta в index.html) одной командой.

Зачем: страница сама проверяет /api/build и обновляется, если штамп новее меты.
Если поднять только build.txt, не тронув мету, получится цикл перезагрузок —
поэтому меняем их всегда вместе.

Использование:
    python tools_build.py            # штамп = дата-время, например 20261118-1432
    python tools_build.py 2026-11-18.3   # задать штамп вручную
"""

import io
import re
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def main() -> int:
    stamp = sys.argv[1].strip() if len(sys.argv) > 1 else time.strftime("%Y%m%d-%H%M%S")
    (ROOT / "build.txt").write_text(stamp + "\n", encoding="utf-8")

    index = ROOT / "index.html"
    s = io.open(index, encoding="utf-8").read()
    s2, n = re.subn(r'(<meta name="trainer-build" content=")[^"]*(")', r'\g<1>' + stamp + r'\g<2>', s, count=1)
    if n == 0:
        s2 = s.replace('<meta name="viewport" content="width=device-width, initial-scale=1.0">',
                       '<meta name="viewport" content="width=device-width, initial-scale=1.0">\n'
                       f'    <meta name="trainer-build" content="{stamp}">', 1)
    # Все ссылки на скрипты и стили получают тот же штамп: смешение версий в кэше
    # (свежий index.html + старый app.js) больше невозможно.
    s2 = re.sub(r'\?v=[^"&]+', '?v=' + stamp, s2)
    io.open(index, "w", encoding="utf-8").write(s2)
    print(f"сборка обновлена: {stamp} (build.txt + meta в index.html)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
