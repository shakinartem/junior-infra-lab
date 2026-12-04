# Security checklist

## Container

- non-root UID/GID;
- read-only root filesystem;
- `cap_drop: ALL`;
- `no-new-privileges`;
- limits на memory/CPU/PIDs;
- минимальный build context;
- отсутствие secrets в `ARG`, `ENV`, слоях и Git.

## Web

- Nginx проверяется через `nginx -t`;
- неизвестные Host не должны маршрутизироваться в production;
- `X-Forwarded-*` доверяются только от известного proxy;
- `/metrics` не публикуется через внешний Nginx;
- body size и таймауты ограничены.

## CI/CD

- secrets хранятся в protected variables/secret manager;
- внешние pull requests не получают production credentials;
- Trivy/Gitleaks выполняются до release;
- CI artifacts проверяются на токены и cookies;
- GitHub Actions и внешние actions следует pin-ить по версии/commit SHA в production.

## Limitations

Учебный Compose-стенд не является production security baseline. cAdvisor использует
повышенные права для чтения host metrics; его нельзя публиковать наружу. Placeholder
пароли из `.env.example` допустимы только для локального теста и должны быть заменены
при запуске.
