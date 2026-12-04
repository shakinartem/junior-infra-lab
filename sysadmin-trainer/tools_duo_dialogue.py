"""Разговор двух ИИ — тестовый прогон живого диалога без человека.

Партнёра играет модель через мост с ТЕМ ЖЕ промптом, что в js/ai.js, а студента —
вторая модель: отвечает разговорным английским, в половине реплик специально делает
типичную ошибку русскоязычного («I am agree», «Yesterday I go»). Так проверяется и
задержка каждой реплики, и качество разбора: FIX должен появляться на ошибки и
молчать на разговорных формах.

Запуск: python tools_duo_dialogue.py [--turns 8] [--model <id>] [--topic "small talk"]
Отчёт: .duo-report.md (перезаписывается), краткая сводка — в консоль.
"""
import argparse
import io
import os
import re
import statistics
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tools_bridge import fix_stdout, stream_chat  # noqa: E402

LANG = "English"

PARTNER_SYSTEM = """You are a friendly native English speaker chatting with a Russian IT student, like two people talking over coffee.
The student's level is {level}. Keep {lang} simple but SPOKEN, not textbook: everyday words, contractions (I'm, it's, gonna, wanna, kinda), short reactions (oh nice, right, hmm, got it).
Sound like a real casual human: natural rhythm, small interjections, no academic or formal wording (avoid: "furthermore", "regarding", "it is necessary to", "one should consider").
The conversation topic is: "{topic}".
Rules:
- Always stay in character as a conversation partner; never mention that you are an AI language model.
- Do not invent a name for the student. If the name is unknown, greet without any name.
- Reply ONLY in {lang}, one or two short sentences (this reply is read aloud by TTS), and always end with exactly one question to keep the conversation going.
- Be warm and curious; react to what the student said before asking.
- Correct the student only in the FIX field, never inside NEXT.
- FIX is only for real mistakes: wrong word, wrong/missing verb, broken meaning, or grammar that a native speaker would notice. Casual spoken forms, contractions, fillers (um, well, like), short answers, informal word order and simple vocabulary are NORMAL in spoken language - do NOT report them. If the phrase only sounds informal, set FIX to -.
Respond in this exact format, on four lines, no markdown:
NEXT: <your reply in {lang}, 1-2 sentences, ending with one question>
RU: <точный перевод строки NEXT на русский>
FIX: <краткий разбор по-русски: только реальные ошибки - что неверно и как правильно; разговорные/неформальные формы ошибкой не считай; если всё ок - просто ->
SCORE: <целое 0-100: насколько понятно студент выразил мысль на {lang}; живая разговорная речь - это плюс, не снижай балл за неформальность>
If this is the very first message, greet the student, introduce the topic with one short line and ask your first question; set FIX to - and SCORE to -."""

START_DIRECTIVE = "Start the conversation: greet me in one short line and ask your first question."

STUDENT_SYSTEM = """You are Alex, a Russian IT student at English level A2-B1, having a casual English conversation with a friendly native speaker.
Rules:
- Reply in 1-2 short SPOKEN sentences. Contractions are fine. Never use markdown.
- Always answer the partner's question directly and add one small personal detail (your work, servers, coffee, weekend, games).
- {mode}
- Stay in character as a person, never as an assistant: no explanations, no meta talk, no grammar comments.
- Do not ask more than one short question back."""

MODE_BROKEN = "In this reply make exactly ONE typical Russian-speaker mistake: choose from «I am agree», «Yesterday I go to work», «I have much tasks», «I very like it», «He don't know». Keep the sentence understandable."
MODE_CLEAN = "In this reply write clean but clearly conversational English: use contractions, «gonna», «kinda», «yeah» where natural."

TURNS = 8
LABELS = ("NEXT", "RU", "FIX", "SCORE")


def parse_partner(text):
    """Порт js/ai.js parsePartner: терпимый разбор NEXT/RU/FIX/SCORE."""
    raw = str(text or "").replace("\r", "")
    fields = {k: "" for k in LABELS}
    pattern = re.compile(r"^\s*(?:\*\*)?(NEXT|RU|FIX|SCORE)(?:\*\*)?\s*[:\-]\s*", re.IGNORECASE | re.MULTILINE)
    marks = list(pattern.finditer(raw))
    for i, m in enumerate(marks):
        end = marks[i + 1].start() if i + 1 < len(marks) else len(raw)
        fields[m.group(1).upper()] = raw[m.end():end].strip()
    if not fields["NEXT"]:
        # Модель не соблюла формат: берём первую осмысленную строку как реплику.
        for line in raw.split("\n"):
            line = line.strip()
            if line and not re.match(r"^(NEXT|RU|FIX|SCORE)\b", line, re.I):
                fields["NEXT"] = line
                break
    fix = fields["FIX"].strip()
    if fix in ("-", "—", "", "нет"):
        fix = ""
    score_txt = re.search(r"\d{1,3}", fields["SCORE"])
    score = int(score_txt.group(0)) if score_txt else None
    if score is not None:
        score = max(0, min(100, score))
    return {"next": fields["NEXT"].strip(), "ru": fields["RU"].strip(), "fix": fix, "score": score, "raw": raw}


def clean_reply(text):
    """Ответ студента: одна-две строки без служебных префиксов."""
    t = str(text or "").strip()
    t = re.sub(r"^\s*(NEXT|REPLY|STUDENT)\s*[:\-]\s*", "", t, flags=re.I)
    lines = [ln.strip() for ln in t.split("\n") if ln.strip()]
    out = " ".join(lines[:2]).strip()
    # Модель иногда отдаёт мусор («,», «SPOKEN sentences.») или пустоту — это не реплика.
    if len(out) < 12 or not re.search(r"[A-Za-z]{2,}", out):
        return ""
    return out


def student_reply(partner_line, mode, attempts=3):
    """Реплика студента с повторами: пул «дышит», и первая попытка бывает пустой."""
    msgs = [
        {"role": "system", "content": STUDENT_SYSTEM.format(mode=mode)},
        {"role": "user", "content": "The partner just said: \"%s\"\nAnswer as Alex." % partner_line},
    ]
    for i in range(attempts):
        r = stream_chat(msgs, max_tokens=120)
        reply = clean_reply(r["text"])
        if reply:
            return reply, r
        time.sleep(0.8)
    return "(студент промолчал)", r


def main():
    fix_stdout()
    ap = argparse.ArgumentParser()
    ap.add_argument("--turns", type=int, default=TURNS)
    ap.add_argument("--model", default=None, help="модель собеседника (по умолчанию — выбор моста)")
    ap.add_argument("--topic", default="small talk about everyday life")
    ap.add_argument("--level", default="A2")
    args = ap.parse_args()

    partner_sys = PARTNER_SYSTEM.format(lang=LANG, level=args.level, topic=args.topic)
    partner_msgs = [
        {"role": "system", "content": partner_sys},
        {"role": "user", "content": START_DIRECTIVE},
    ]

    rows = []
    transcript = []
    print("=== Разговор двух ИИ: партнёр ↔ студент ===")
    print("тема: %s · реплик: %d · модель партнёра: %s\n" % (args.topic, args.turns, args.model or "по выбору моста"))

    for turn in range(1, args.turns + 1):
        # --- ход партнёра (с повторами: пул пульсирует, 502 — обычное дело) ---
        r = stream_chat(partner_msgs, model=args.model, max_tokens=260)
        tries = 0
        while (r["error"] or not r["text"].strip()) and tries < 2:
            tries += 1
            print("      ⏳ пул не ответил (%s) — повтор %d" % ((r["error"] or "пусто")[:60], tries))
            time.sleep(2.0)
            r = stream_chat(partner_msgs, model=args.model, max_tokens=260)
        if r["error"] or not r["text"].strip():
            print("[%d] ПАРТНЁР НЕ ОТВЕТИЛ (%.1f с): %s" % (turn, r["t_all"], r["error"] or "пустой ответ"))
            rows.append({"turn": turn, "mode": "—", "t_first": r["t_first"], "t_all": r["t_all"], "model": r["model"],
                         "score": None, "fix": "", "question": False, "next": "(нет ответа)", "ru": "", "error": r["error"]})
            break
        p = parse_partner(r["text"])
        expect_fix = (turn % 2 == 0)  # чётные реплики студента — с ошибкой
        rows.append({"turn": turn, "mode": "ожид. ошибка" if expect_fix else "чистая речь",
                     "t_first": r["t_first"], "t_all": r["t_all"], "model": r["model"],
                     "score": p["score"], "fix": p["fix"], "question": ("?" in p["next"]),
                     "next": p["next"], "ru": p["ru"], "error": ""})
        # Как и в приложении: реплика без вопроса подвесила бы разговор — добавляем подхват.
        if p["next"] and "?" not in p["next"]:
            p["next"] = p["next"].rstrip() + " What about you?"
            print("      (подхват: реплика без вопроса, добавлено «What about you?»)")
        transcript.append((turn, "партнёр", p["next"], p["fix"], p["score"]))
        print("[%d] Партнёр (%.1f с, %s): %s" % (turn, r["t_first"] or r["t_all"], r["model"] or "?", p["next"]))
        if p["fix"]:
            print("      FIX: %s" % p["fix"])
        if p["score"] is not None:
            print("      SCORE: %d" % p["score"])
        if not p["next"]:
            break

        if turn == args.turns:
            break

        # --- ход студента (вторая модель) ---
        mode = MODE_BROKEN if (turn % 2 == 1) else MODE_CLEAN
        reply, sr = student_reply(p["next"], mode)
        if not reply:
            reply = "(студент промолчал)"
        print("      Студент (%.1f с): %s" % (sr["t_all"], reply))
        transcript.append((turn, "студент", reply, "", None))
        partner_msgs.append({"role": "assistant", "content": p["next"]})
        partner_msgs.append({"role": "user", "content": reply})
        time.sleep(0.5)

    # --- сводка ---
    print("\n=== Сводка ===")
    lat = [r["t_first"] for r in rows if r["t_first"]]
    allt = [r["t_all"] for r in rows if r["t_all"]]
    graded = [r for r in rows if r.get("score") is not None]
    with_question = [r for r in rows if r.get("question")]

    def stat(vals):
        if not vals:
            return "нет данных"
        return "средн %.2f · медиана %.2f · макс %.2f с" % (statistics.mean(vals), statistics.median(vals), max(vals))

    print("Первый кусок текста: %s" % stat(lat))
    print("Вся реплика:         %s" % stat(allt))
    print("Реплик с вопросом:   %d из %d" % (len(with_question), len(rows)))
    bad_fix = []
    missed_fix = []
    for r in rows:
        if r["mode"] == "—":
            continue
        if r["mode"] == "чистая речь" and r["fix"]:
            bad_fix.append(r)
        if r["mode"] == "ожид. ошибка" and "ошибка" in r["mode"] and not r["fix"] and r.get("score") is not None:
            missed_fix.append(r)
    print("Придирки к разговорной речи: %d" % len(bad_fix))
    for r in bad_fix:
        print("   [%d] %s → FIX: %s" % (r["turn"], r["next"][:60], r["fix"][:90]))
    print("Пропущенные ошибки (FIX пуст там, где ждали): %d" % len(missed_fix))
    for r in missed_fix:
        print("   [%d] реплика партнёра после «ожид. ошибка»: %s" % (r["turn"], r["next"][:60]))

    lines = ["# Отчёт «ИИ против ИИ»", "",
             "Тема: %s · реплик партнёра: %d · уровень: %s · модель: %s" % (args.topic, len(rows), args.level, args.model or "по выбору моста"),
             "", "Первый кусок текста: %s" % stat(lat), "", "Вся реплика: %s" % stat(allt), "",
             "Реплик с вопросом: %d из %d" % (len(with_question), len(rows)),
             "Придирки к разговорной речи: %d" % len(bad_fix),
             "Пропущенные ошибки: %d" % len(missed_fix), "", "## Диалог", ""]
    for row in rows:
        lines.append("**%d. Партнёр** (%.2f с, %s): %s" % (row["turn"], row["t_first"] or row["t_all"], row["model"] or "?", row["next"]))
        if row["ru"]:
            lines.append("  - RU: %s" % row["ru"])
        if row["fix"]:
            lines.append("  - FIX: %s" % row["fix"])
        if row.get("score") is not None:
            lines.append("  - SCORE: %d" % row["score"])
        lines.append("")
    for turn, who, text, fix, score in transcript:
        if who == "студент":
            lines.append("_Студент:_ %s" % text)
    io.open(".duo-report.md", "w", encoding="utf-8").write("\n".join(lines) + "\n")
    print("\nОтчёт: .duo-report.md")


if __name__ == "__main__":
    main()
