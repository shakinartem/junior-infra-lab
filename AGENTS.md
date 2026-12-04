# AGENTS.md — как поставить и вести тренажёр TeAIcher

Инструкция для любого агент-типа (Claude Code, Codex, Cursor, ZCode и др.).
Цель: развернуть локальный тренажёр и/или расширить его уроки. Никаких приватных
зависимостей: статика + Python, ИИ-мост опционален.

## 1. Установка (3 команды)

```bash
git clone https://github.com/shakinartem/junior-infra-lab.git
cd junior-infra-lab/sysadmin-trainer
python3 serve.py --no-ai            # статика на http://127.0.0.1:8890
```

Варианты:

- `python3 serve.py` — со статикой и ИИ-мостом на `127.0.0.1:8891` (живые диалоги);
- `./install.sh` / `.\install.ps1` — то же одной командой, с флагами `--with-ai` / `-WithAi`;
- `docker compose -f docker-compose.trainer.yml up -d` из корня — статика в контейнере на 8890;
- `HOST=0.0.0.0 python3 serve.py --no-ai` — открыть для других машин в сети (осознанно).

## 2. Проверка после установки

```bash
curl -fsS http://127.0.0.1:8890/api/build     # ожидается {"build": "..."}
cd sysadmin-trainer && for t in test-*.js; do node "$t" || exit 1; done
```

Ожидаемо: `test-courses.js` — 253 проверки, `test-app.js` — 48, остальные — без FAIL.

## 3. Где что лежит

- `sysadmin-trainer/js/courses/*.js` — уроки курсов (константы `*_LESSONS`, `*_EXAM`, `*_PLACEMENT`);
- `sysadmin-trainer/js/courses/registry.js` — реестр `COURSES` (метаданные курса);
- `sysadmin-trainer/index.html` — подключение скриптов курсов (порядок: курс → registry → app);
- `sysadmin-trainer/js/exercise.js` — движок упражнений и проверки (`ExerciseChecks`);
- `docs/install.md` — установка для людей; `sysadmin-trainer/README.md` — устройство платформы.

## 4. Как добавить курс (протокол)

1. Создать `sysadmin-trainer/js/courses/<id>.js`:
   - `const <ID>_LESSONS = [{ id, title, goal, steps: [{ title, theory, exercises: [...] }] }]`;
   - `const <ID>_EXAM = { title, intro, passScore, sections: [{ id, title, instructions, questions }] }`;
   - `const <ID>_PLACEMENT = { title, intro, levels: [{ min, name, startLesson, comment }], questions }`.
2. Типы упражнений: `choice` (options + answer-индекс), `input` (answer + accept[]),
   `translate` (answer + keywords[]), `order`, `written` (criteria:[{name, any:[...]}], minWords).
3. Зарегистрировать: запись в `COURSES` (registry.js) + `<script>` в `index.html`
   до `registry.js` + файл в списках `test-courses.js`, `test-app.js`, `tools_inventory.js`.
4. Обновить счётчики в тестах/README и прогнать: `node test-courses.js && node test-app.js`.

Требования теста: у курса ≥5 уроков, ≥10 шагов, placement ≥10 вопросов с ≥3 уровнями,
exam ≥3 секций и ≥12 вопросов, у каждого `step` есть `exercises` (type: 'study').

## 5. Ограничения

- Прогресс — в localStorage браузера, серверной учётки нет; не заявляйте multi-user.
- Секреты и токены не коммитить; `.env*` в `.gitignore`.
- ИИ-мост и Pool Gateway — внешние локальные зависимости, их доступность не гарантируется.
