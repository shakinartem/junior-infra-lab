# Установка тренажёра TeAIcher

Открыть тренажёр можно несколькими способами — без установки и в Docker.

## 1. Клонировать и запустить (самый простой)

```bash
git clone https://github.com/shakinartem/junior-infra-lab.git
cd junior-infra-lab/sysadmin-trainer
python3 serve.py --no-ai
```

Откройте http://127.0.0.1:8890. `--no-ai` убирает ИИ-мост (нужен для живых диалогов и микрофона); для них запускайте без флага.

## 2. Установить на себя

В каталоге `sysadmin-trainer` лежат установщики:

- Linux/macOS: `./install.sh` (локально, без ИИ) или `./install.sh --with-ai`
- Windows: `.\install.ps1` (или `.\install.ps1 -WithAi`)
- Доступ к другим машинам: `HOST=0.0.0.0 ./install.sh` (осознанный шаг: слушает 0.0.0.0)

Остановка: `Ctrl+C`.

## 3. Docker

Из корня репозитория:

```bash
docker compose -f docker-compose.trainer.yml up -d
```

Тренажёр поднимется на http://localhost:8890. Внутри контейнера статика на 0.0.0.0:8890.

## 4. ИИ-мост (живые диалоги)

ИИ-мост и инфраструктура пула идут на хосте (`~/.zcode/tools/pool-gateway.js`, Docker для шлюза). Запуск `python3 serve.py` без `--no-ai` пытается поднять их автоматически; если их нет — живые диалоги будут недоступны, а статика и тесты курсов работают.

## Проверка

```bash
cd sysadmin-trainer
node test-courses.js      # структура реестра, уроки, экзамены
node test-app.js           # движки статики
```
