# Веб-контейнер для тренажёра TeAIcher (статика, ИИ-мост опционален).
FROM python:3.12-slim
WORKDIR /app
COPY . /app
EXPOSE 8890
# Без ИИ-моста: static только. Для моста убери --no-ai.
CMD ["python", "serve.py", "--no-ai", "--host", "0.0.0.0", "--port", "8890"]
