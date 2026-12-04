# TeAIcher

**TeAIcher — локальная обучающая платформа** с курсами, практическими заданиями,
проверкой знаний и AI-диалогами. В одном репозитории находятся сам тренажёр,
учебная карта и отдельный стенд для практики эксплуатации веб-сервиса.

## Продуктовые части

| Часть | Назначение | Запуск / документация |
|---|---|---|
| `sysadmin-trainer/` | Браузерная платформа: Linux/SysAdmin, языки, Python, SQL, Git/CI/CD, пентест, математика и другие курсы; тесты уровня, упражнения, экзамены, прогресс и диалоги | `cd sysadmin-trainer && python serve.py`; [описание тренажёра](sysadmin-trainer/README.md) |
| `study-dashboard/` | План и карта подготовки по инфраструктурному направлению; вспомогательный раздел, не отдельный backend | Статические файлы; открывать через локальный HTTP-сервер |
| Инфраструктурная лаборатория | Отдельный практический стенд FastAPI + PostgreSQL + Nginx + Prometheus/Grafana/Alertmanager + Ansible и runbook-и | Compose из корня; [архитектура](docs/architecture.md), [инциденты](docs/incidents/) |

Платформа и инфраструктурная лаборатория — разные контуры: у тренажёра нет зависимости
от лабораторной PostgreSQL. Инфраструктурный Compose нужен для учебных упражнений и
демонстрации эксплуатационных практик, не является backend TeAIcher.

## Установка для других (без установки)

Самый простой способ: клонировать репозиторий и запустить тренажёр из папки `sysadmin-trainer`:

```bash
git clone https://github.com/shakinartem/junior-infra-lab.git
cd junior-infra-lab/sysadmin-trainer
python serve.py --no-ai
```

Откройте http://127.0.0.1:8890.

Для других пользователей / машинах есть установщики и Docker:

- `./install.sh` (Linux/macOS), `.\install.ps1` (Windows) в `sysadmin-trainer/`
- Docker: `docker compose -f docker-compose.trainer.yml up -d` из корня репозитория

Подробности: [docs/install.md](docs/install.md).

## Архитектура и интеграции

```text
Браузер ──HTTP──> локальный тренажёр (:8890)
   └────AI-диалог──> локальный мост (:8891)
                       ├──> Pool Gateway (:8090) ──> model providers
                       └──> QUAI / my-ai-gate (:8082), резервный маршрут

Учебная инфраструктурная лаборатория (отдельно):
Nginx → FastAPI → PostgreSQL; Prometheus → app/cAdvisor; Grafana и Alertmanager
```

AI-мост и Pool Gateway — внешние локальные зависимости, описанные в
[`sysadmin-trainer/README.md`](sysadmin-trainer/README.md). Они не входят в Compose
лаборатории. Тренажёр сохраняет основной учебный прогресс в браузерном хранилище;
локальный мост также поддерживает резервную копию прогресса на диск. Серверная
учётная запись, общий облачный прогресс и публичная multi-user эксплуатация здесь
не заявлены. Состояние провайдеров AI меняется; доступность конкретной модели
проверяется живым запросом, а не фактом наличия конфигурации.

## Локальный запуск тренажёра

Требуются Python 3 и Node.js для тестов. Для локальных AI-диалогов отдельно должны
работать настроенные Pool Gateway и/или резервный QUAI маршрут.

```bash
cd sysadmin-trainer
python serve.py
```

Откройте <http://127.0.0.1:8890>. Мост доступен на loopback `127.0.0.1:8891`.
Проверка его состояния: `curl -fsS http://127.0.0.1:8891/api/health`.
Без доступного AI-маршрута курсы и офлайн-сценарии остаются локальными; живая AI-беседа
требует работающего провайдера.

## Локальный запуск инфраструктурной лаборатории

Требуются Docker Engine с Compose v2 и Python 3.12+ для тестов.

```bash
cp .env.example .env
python -m pytest app/tests -q
docker compose config -q
docker compose up -d --build
```

Локальные endpoint-ы по умолчанию: Nginx `http://127.0.0.1:18080`, Prometheus
`:9090`, Grafana `:3000`, Alertmanager `:9093`. PostgreSQL не публикуется на host.
Остановка: `docker compose down`. `docker compose down -v` удаляет данные лабораторной БД.
Плейсхолдеры `.env.example` предназначены только для локального стенда.

## Проверки

- Python API: `python -m pytest app/tests -q`.
- Браузерный тренажёр: `cd sysadmin-trainer`, затем команды `node test-*.js` из
  раздела тестов в его README.
- Compose: `docker compose config -q`.
- CI: Python API-тесты, JS-тесты TeAIcher и render-тест study-dashboard, Compose config,
  сборка app-образа и security scan. CI не подтверждает работающий Pool Gateway,
  внешних AI-провайдеров или публичное размещение.
- Датированный отчёт локальной проверки лаборатории: [docs/verification.md](docs/verification.md).

## Границы продукта

- TeAIcher в этом checkout — локальная обучающая платформа и учебные материалы.
- AI-мост связывает браузер с отдельными локальными AI-сервисами; доступность зависит
  от состояния пула и его провайдеров.
- Инфраструктурный стенд — демонстрационная лаборатория. cAdvisor требует расширенного
  доступа к host и не предназначен для публикации в Internet.
- Наличие курса по технологии не означает, что соответствующий production-стек
  развёрнут или принят.
- Реальные credentials, токены, cookies и персональные данные не коммитить.
