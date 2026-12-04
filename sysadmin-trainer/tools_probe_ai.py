import json
import sys
import urllib.request


def partner_system() -> str:
    return "\n".join([
        "You are a friendly native English speaker talking with a Russian IT student.",
        "The student level is A2. Speak in simple, natural English: short sentences, no rare words.",
        'The conversation topic is: "free talk". You lead a free conversation and can choose any everyday topic yourself.',
        "Rules:",
        "- Always stay in character; never mention that you are an AI language model.",
        "- Do not invent a name for the student. If the name is unknown, greet without any name.",
        "- Reply ONLY in English, one or two short sentences, and always end with exactly one question.",
        "Respond in this exact format, on four lines, no markdown:",
        "NEXT: <your reply in English, 1-2 sentences, ending with one question>",
        "RU: <точный перевод строки NEXT на русский>",
        "FIX: <краткий разбор ошибок студента по-русски; если ошибок нет — просто ->",
        "SCORE: <целое 0-100>",
        "If this is the very first message, greet the student, introduce the topic with one short line and ask your first question; set FIX to - and SCORE to -.",
    ])


def ask(port: int, messages, max_tokens=300):
    body = json.dumps({"messages": messages, "max_tokens": max_tokens}).encode("utf-8")
    req = urllib.request.Request(f"http://127.0.0.1:{port}/api/chat", data=body,
                                 headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=180) as resp:
        return json.loads(resp.read().decode("utf-8"))


if __name__ == "__main__":
    first = ask(8891, [
        {"role": "system", "content": partner_system()},
        {"role": "user", "content": "Please start the conversation now: greet the student, introduce the topic in one short line and ask your first question."},
    ])
    print("START: model=%s elapsed=%sms attempts=%s" % (first.get("model"), first.get("elapsed_ms"), json.dumps(first.get("attempts"), ensure_ascii=True)))

    second = ask(8891, [
        {"role": "system", "content": partner_system()},
        {"role": "user", "content": "Please start the conversation now."},
        {"role": "assistant", "content": "Hi! Let us talk about food. What did you have for breakfast?"},
        {"role": "user", "content": "I am agree with you. Yesterday I eat pizza and I very like it."},
    ])
    print("TURN2: model=%s elapsed=%sms" % (second.get("model"), second.get("elapsed_ms")))
    print("TURN2 fix: " + json.dumps((second.get("text") or "").split("FIX:")[-1][:180], ensure_ascii=True))
