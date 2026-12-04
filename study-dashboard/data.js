// Данные инфраструктурного учебного маршрута TeAIcher.
// Стенд junior-infra-lab используется как практический лабораторный кейс.

const WEEK_PLAN = [
  {
    id: 1,
    date: "2026-11-13",
    dateLabel: "Пт, 13 ноября",
    title: "Linux: load average, systemd, память и диск",
    goal: "Уметь за 60 секунд объяснить load average и довести расследование до первопричины, а не до «перезагрузил».",
    blocks: [
      {
        time: "17:00–18:00",
        kind: "theory",
        title: "Теория по карточкам 1–6",
        details: "Разобрать в приложении вкладку «Карточки»: 1–6 (Linux). Каждый ответ прочитать вслух на русском, затем пересказать своими словами без подглядывания. Ключевые связи: load average = очередь R + D задач; %iowait ≠ доказательство поломки диска; free смотреть по available; systemctl enable ≠ start; daemon-reload нужен после правки unit, а не всегда.",
        audio: "LearnLinuxTV «Linux Crash Course: Understanding Load Averages» + KodeKloud «Linux Troubleshooting» на скорости 1.25x",
        audioLink: "https://www.youtube.com/results?search_query=learnlinuxtv+load+average"
      },
      {
        time: "18:05–19:30",
        kind: "practice",
        title: "Практика: 15 CLI-команд + ломающийся сервис",
        details: "1) Пройти все 15 команд из шпаргалки README (uptime, vmstat, mpstat, iostat, pidstat, ss, lsof, df/du, journalctl, systemctl...). 2) Намеренно сломать стенд: docker compose stop postgres → увидеть /ready 503 и метрику database_ready 0. 3) Поднять postgres, доказать /ready 200. 4) Устроить «deleted-open file»: открыть большой файл в контейнере, удалить его, найти через lsof +L1 внутри хоста/контейнера.",
        audio: "Без аудио — нужна концентрация в терминале"
      },
      {
        time: "19:30–20:00",
        kind: "walk",
        title: "Собака + аудио на английском",
        details: "Прогулка 20–30 минут. Слушать Darknet Diaries (любой эпизод про ransomware/incident response) — живой технический английский B1–B2, попутно запоминать слова incident, breach, patch, exfiltrate.",
        audio: "Darknet Diaries (1 эпизод целиком)",
        audioLink: "https://darknetdiaries.com/"
      },
      {
        time: "20:00–20:30",
        kind: "portfolio",
        title: "Портфолио: incident runbooks",
        details: "Дописать/проверить docs/incidents/failed-systemd.md и oom-killed.md: убедиться, что есть все 9 блоков шаблона и команды дают ожидаемый вывод. Локальный git add + commit (без push).",
        audio: "Без аудио"
      },
      {
        time: "21:00–22:00",
        kind: "english",
        title: "Английский (оф топ, до 1 часа)",
        details: "1) 10 терминов дня из вкладки «Английский» — повторить вслух. 2) Прочитать вслух man page: man 5 systemd.service (2 абзаца). 3) Записать на диктофон 60-секундный ответ «What is load average?» — прослушать себя.",
        audio: "Своё чтение + самопрослушивание"
      }
    ],
    theory: [
      "Load average 1/5/15 — среднее число runnable + uninterruptible (D) задач, нормируется на logical CPU",
      "Высокий load при низком CPU → проверяем %iowait, %steal, cgroup, disk await",
      "free: смотреть available, а не used; cgroup OOM бывает при свободной памяти хоста",
      "df vs du: расхождение = удалённый открытый файл (lsof +L1) или inode exhaustion",
      "systemd: status/journalctl -u/systemctl cat/systemd-analyze verify; enable ≠ start; daemon-reload после правки unit"
    ],
    practice: [
      "Выполнить все 15 команд диагностики из README шпаргалки",
      "Сломать и восстановить postgres → доказать /ready 503 → 200",
      "Найти удалённый открытый файл через lsof +L1",
      "Пройти 2 сценария Killercoda Linux-101 про troubleshooting"
    ],
    platforms: [
      { name: "Killercoda", url: "https://killercoda.com/linux", task: "Сценарии Linux-101: processes, systemd, troubleshooting" },
      { name: "OverTheWire Bandit", url: "https://overthewire.org/wargames/bandit/", task: "Уровни 0–10 — скорость и точность работы в CLI" }
    ],
    portfolio: "docs/incidents/failed-systemd.md + docs/incidents/oom-killed.md дописаны, команды проверены живьём, локальный commit",
    howItWorks: "Команды опрашивают ядро (/proc, cgroups, journald) и дают снимок состояния: очередь планировщика, ожидание I/O, занятые дескрипторы. systemd хранит unit-файлы, состояние сервиса и журнал; journalctl читает бинарный журнал journald.",
    whyNeeded: "В вакансиях Travelata/Fraxis прямо написано «разбираться до причины, а не перезагрузить и забыть». Это самый частый блок технического интервью на junior-уровне: кандидат, который объясняет load и D-state, сразу выделяется.",
    checkpoints: [
      { id: "d1-c1", text: "Записал голосом 60-секундное объяснение load average и прослушал его" },
      { id: "d1-c2", text: "Прогнал все 15 CLI-команд из шпаргалки и понимаю вывод каждой" },
      { id: "d1-c3", text: "Сломал postgres, увидел /ready 503 и database_ready 0, восстановил до /ready 200" },
      { id: "d1-c4", text: "Нашёл удалённый открытый файл через lsof +L1" },
      { id: "d1-c5", text: "2 runbook-файла в портфолио дополнены и закоммичены локально" }
    ],
    selfCheck: "Вопрос вслух: «На сервере load 8, CPU загружен на 20%. Что делаешь?» — ответ должен пройти путь: нормирую на число CPU → vmstat/mpstat (%wa, %steal) → iostat → pidstat → cgroup/PSI, без «перезагружу».",
    lessons: [{"name": "Brendan Gregg — Linux Load Averages", "url": "https://www.brendangregg.com/blog/2017-08-08/linux-load-averages.html", "note": "База: почему load ≠ CPU, R и D состояния"}, {"name": "Linux Journey — Process Utilization", "url": "https://linuxjourney.com/lesson/process-utilization", "note": "top/load average/iostat — интерактивно"}, {"name": "man 5 systemd.service", "url": "https://man7.org/linux/man-pages/man5/systemd.service.5.html", "note": "ExecStart, Type, Restart, After — читать выборочно"}, {"name": "Killercoda — Linux 101", "url": "https://killercoda.com/linux-101", "note": "Тренажёр в браузере без установки"}, {"name": "LearnLinuxTV — ролик про load average", "url": "https://www.youtube.com/results?search_query=learnlinuxtv+load+average", "note": "Короткое видео перед практикой"}]
  },
  {
    id: 2,
    date: "2026-11-14",
    dateLabel: "Сб, 14 ноября",
    title: "Linux: права, процессы, расследование инцидентов в CLI",
    goal: "Уверенно читать ps/STAT/права и вести расследование по методике «симптом → гипотеза → измерение → исправление → верификация».",
    blocks: [
      {
        time: "17:00–18:00",
        kind: "theory",
        title: "Теория: права, процессы, топ-15 команд",
        details: "Права: uid/gid, rwx, sticky bit, SUID/SGID, ACL, POSIX capabilities (важно для Docker-темы завтра). Процессы: STAT (R/S/D/Z), PPID, zombie — сигналами не убить, нужен wait() родителя. Пройти глазами шпаргалку 15 команд и отметить те, что ещё не пробовал.",
        audio: "KodeKloud «Linux Permissions & Ownership» + «Linux Troubleshooting» лаба",
        audioLink: "https://linuxjourney.com/lesson/file-permissions"
      },
      {
        time: "18:05–19:30",
        kind: "practice",
        title: "Практика: сбор диагностики + Bandit",
        details: "1) Запустить ./scripts/collect-host-diagnostics.sh и прочитать каждый файл результата. 2) Самостоятельно устроить инцидент: занять порт другим контейнером (вспомнить реальный кейс порта 8080), найти его через ss -lntp, починить. 3) OverTheWire Bandit уровни 11–20 (base64, ROT13, tar, ssh key, nc).",
        audio: "Без аудио"
      },
      {
        time: "19:30–20:00",
        kind: "walk",
        title: "Собака + аудио",
        details: "Прогулка. Слушать «The Linux Experiment» (YouTube audio) — эпизод про systemd или файловую систему. Цель — привыкнуть к техническому английскому темпа речи.",
        audio: "The Linux Experiment (1 видео)",
        audioLink: "https://www.youtube.com/@LearnLinuxTV"
      },
      {
        time: "20:00–20:30",
        kind: "portfolio",
        title: "Портфолио: диагностика + volume permissions",
        details: "Проверить, что collect-host-diagnostics.sh не собирает секреты (прочитать его внимательно). Дописать docs/incidents/volume-permission.md на основе UID/GID разбора. Commit.",
        audio: "Без аудио"
      },
      {
        time: "21:00–22:00",
        kind: "english",
        title: "Английский",
        details: "Термины дня (10 шт.) вслух + прочитать вслух страницу man 7 credentials. Записать на диктофон ответ: «Walk me through how you troubleshoot a stuck process».",
        audio: "Самопрослушивание"
      }
    ],
    theory: [
      "STAT: R=выполняется, S=спит, D=непрерываемый I/O, Z=zombie",
      "Zombie не ест ресурсы, но держит запись в таблице процессов до wait() родителя",
      "SUID/SGID/sticky и зачем контейнеру capabilities",
      "Методика расследования: симптом → scope → гипотезы → измерение → локализация → исправление → верификация",
      "df/du/inode, lsof, find с -exec, журналы"
    ],
    practice: [
      "Запустить collect-host-diagnostics.sh и разобрать все выходные файлы",
      "Устроить инцидент с занятым портом и починить по runbook",
      "Bandit уровни 11–20",
      "Просмотреть ps output: найти zombie и D-state"
    ],
    platforms: [
      { name: "OverTheWire Bandit", url: "https://overthewire.org/wargames/bandit/", task: "Уровни 11–20: кодирование, архивы, SSH-ключи, netcat" },
      { name: "Killercoda", url: "https://killercoda.com/linux", task: "Сценарии: permissions, processes, monitoring utils" }
    ],
    portfolio: "scripts/collect-host-diagnostics.sh проверен на отсутствие секретов; docs/incidents/volume-permission.md готов",
    howItWorks: "Ядро отдаёт состояние через /proc и journald; права проверяются при каждом syscall (euid/fsuid); утилиты вроде ps/lsof только читают эти данные и форматируют их.",
    whyNeeded: "Junior-роль на 80% состоит из расследований: сисадмин, который умеет методично проверять гипотезы, нужнее «девопса-теоретика». Обе ключевые вакансии (Travelata, Fraxis) требуют диагностику по логам и понимание прав.",
    checkpoints: [
      { id: "d2-c1", text: "Прогнал collect-host-diagnostics.sh и могу объяснить каждый файл результата" },
      { id: "d2-c2", text: "Устроил инцидент с портом и починил его по методике из runbook" },
      { id: "d2-c3", text: "Прошёл Bandit уровни 11–20" },
      { id: "d2-c4", text: "Могу объяснить разницу между D-state и zombie вслух за 40 секунд" }
    ],
    selfCheck: "Вопрос вслух: «Процесс висит, сигналы не работают. Что происходит?» — должен прозвучать D-state, непрерываемый syscall, смотрим /proc/PID/wchan, strace, lsof, а не «kill -9 ещё раз».",
    lessons: [{"name": "Linux Journey — File Permissions", "url": "https://linuxjourney.com/lesson/file-permissions", "note": "chmod/chown/umask + SUID/SGID"}, {"name": "Linux Journey — Process Signals", "url": "https://linuxjourney.com/lesson/process-signals", "note": "kill, сигналы, статусы процессов"}, {"name": "Brendan Gregg — strace", "url": "https://www.brendangregg.com/blog/2014-05-11/strace-wow-much-syscall.html", "note": "когда процесс «висит»: syscall-трейс"}, {"name": "SadServers", "url": "https://sadservers.com/", "note": "реалистичные сломанные серверы — 1–2 кейса"}, {"name": "OverTheWire — Bandit 11–20", "url": "https://overthewire.org/wargames/bandit/", "note": "архивы, base64, ssh-ключи"}]
  },
  {
    id: 3,
    date: "2026-11-15",
    dateLabel: "Вс, 15 ноября",
    title: "Docker: слои, сети, оптимизация образов",
    goal: "Объяснить whiteout/layer-модель, отличить bridge/host/none и уменьшить образ лаборатории на практике.",
    blocks: [
      {
        time: "17:00–18:00",
        kind: "theory",
        title: "Теория по карточкам 7–12",
        details: "Карточки 7–12: слои и почему RUN rm не уменьшает образ; exec-form CMD/ENTRYPOINT и сигналы PID 1; bridge vs host vs none; -p 8080:80 и EXPOSE; Compose DNS и localhost; volumes; OOM/throttling/healthcheck.",
        audio: "Docker Docs «Dockerfile best practices» вслух + TechWorld with NANA «Docker layers» на 1.25x",
        audioLink: "https://docs.docker.com/build/building/best-practices/"
      },
      {
        time: "18:05–19:30",
        kind: "practice",
        title: "Практика: история слоёв и уменьшение образа",
        details: "1) docker history junior-infra-lab-app — найти самые толстые слои. 2) Замерить размер образа до оптимизации. 3) Убрать кэш pip в том же RUN, проверить --no-cache-dir, пересобрать, сравнить размер. 4) docker network inspect junior-infra-lab_backend — показать, что postgres не виден снаружи. 5) Проверить docker stats и mem_limit на app.",
        audio: "Без аудио"
      },
      {
        time: "19:30–20:00",
        kind: "walk",
        title: "Собака + аудио",
        details: "Подкаст Backend Engineering Show (Hussein Nasser) про контейнеры либо Darknet Diaries про supply chain атаки (SolarWinds) — связка Docker + безопасность.",
        audio: "Backend Engineering Show",
        audioLink: "https://www.youtube.com/@HusseinNasser"
      },
      {
        time: "20:00–20:30",
        kind: "portfolio",
        title: "Портфолио: Dockerfile + документация оптимизации",
        details: "Внести в README раздел «Docker hardening» замеры до/после (размер, число слоёв). Проверить docker build --check. Commit.",
        audio: "Без аудио"
      },
      {
        time: "21:00–22:00",
        kind: "english",
        title: "Английский",
        details: "Термины дня (layer, whiteout, ephemeral, mount, throttling). Записать ответ: «Why doesn't deleting a file in a Dockerfile reduce the image size?»",
        audio: "Самопрослушивание"
      }
    ],
    theory: [
      "Образ = стопка неизменяемых слоёв, контейнер добавляет writable CoW-слой",
      "RUN rm создаёт whiteout, байты нижнего слоя остаются в образе",
      "-p 8080:80 публикует порт хоста; EXPOSE — только метаданные",
      "localhost внутри контейнера = сам контейнер; service DNS в Compose",
      "HEALTHCHECK меняет статус, но не перезапускает контейнер; restart ≠ health"
    ],
    practice: [
      "docker history + замер размера образа до и после оптимизации",
      "docker network inspect — доказать изоляцию postgres",
      "Убедиться, что app работает от UID 10001 (non-root)",
      "3 сценария Killercoda Docker (layers, CMD vs ENTRYPOINT, networks)"
    ],
    platforms: [
      { name: "Killercoda", url: "https://killercoda.com/osm59docker", task: "Сценарии: Dockerfile best practices, network drivers, volumes" },
      { name: "KodeKloud", url: "https://kodekloud.com/free-courses", task: "Crash Course: Docker For Absolute Beginners + Docker labs" }
    ],
    portfolio: "README: раздел Docker hardening с замерами до/после; app/Dockerfile оптимизирован",
    howItWorks: "Docker использует overlayfs: слои объединяются в один корень, удаление файла создаёт whiteout marker. BuildKit кэширует шаги по содержимому; секреты нельзя класть в слои — используются secret mounts.",
    whyNeeded: "Docker — гарантированный вопрос в обеих целевых вакансиях. Юниор, который говорит «RUN rm не уменьшает образ», транслирует понимание внутренностей, а не заученных команд — именно это отличает от других кандидатов.",
    checkpoints: [
      { id: "d3-c1", text: "Замерил образ до и после оптимизации, могу показать цифры" },
      { id: "d3-c2", text: "Объясняю whiteout и слои вслух за 45 секунд" },
      { id: "d3-c3", text: "Проверил изоляцию postgres через docker network inspect" },
      { id: "d3-c4", text: "Прошёл 3 Docker-сценария Killercoda" }
    ],
    selfCheck: "Вопрос вслух: «В Dockerfile сначала скачал архив, потом удалил. Образ не похудел. Почему и что делать?»",
    lessons: [{"name": "Docker Docs — Dockerfile best practices", "url": "https://docs.docker.com/build/building/best-practices/", "note": "обязательное чтение перед практикой"}, {"name": "Docker Docs — OverlayFS driver", "url": "https://docs.docker.com/storage/storagedriver/overlayfs-driver/", "note": "как устроены слои и whiteout"}, {"name": "Docker Docs — Network overview", "url": "https://docs.docker.com/network/", "note": "bridge/host/none, DNS в Compose"}, {"name": "Killercoda — Docker scenarios", "url": "https://killercoda.com/osm59docker", "note": "слои, CMD vs ENTRYPOINT, volumes"}, {"name": "dive", "url": "https://github.com/wagoodman/dive", "note": "визуальный разбор слоёв образа"}]
  },
  {
    id: 4,
    date: "2026-11-16",
    dateLabel: "Пн, 16 ноября",
    title: "Сети: жизненный цикл HTTP, TCP, DNS + Nginx",
    goal: "Разложить HTTP-запрос на этапы и локализовать задержку; знать разницу 502/503/504 и timeout/refused/reset.",
    blocks: [
      {
        time: "17:00–18:00",
        kind: "theory",
        title: "Теория по карточкам 13–18",
        details: "Этапы запроса: DNS → маршрут/ARP → TCP handshake → TLS/ALPN → HTTP; HTTP/3 = QUIC/UDP. DNS: NXDOMAIN vs NODATA vs SERVFAIL. TCP: timeout vs refused vs reset. Маршрутизация: longest prefix, default gateway. 502/503/504 у reverse proxy.",
        audio: "Stanford/cs144 «TCP handshake» лекция (YouTube) + Cloudflare Learning «What happens in a TLS handshake»",
        audioLink: "https://www.youtube.com/results?search_query=cloudflare+tls+handshake+explained"
      },
      {
        time: "18:05–19:30",
        kind: "practice",
        title: "Практика: curl -w, dig, tcpdump + Nginx 502",
        details: "1) curl -w с разбивкой time_namelookup/connect/appconnect/starttransfer/total — замерить каждый этап. 2) dig +trace, resolvectl. 3) Воспроизвести 502: сломать upstream в nginx (неправильный порт), увидеть 502, вернуть, проверить. 4) Прочитать nginx/conf.d/app.conf и объяснить каждый security header.",
        audio: "Без аудио"
      },
      {
        time: "19:30–20:00",
        kind: "walk",
        title: "Собака + аудио",
        details: "Подкаст «The Changelog» или эпизод Cloudflare blog audio про HTTP/3. Цель — услышать термины handshake, round trip, packet loss в живой речи.",
        audio: "Changelog / Cloudflare",
        audioLink: "https://www.youtube.com/results?search_query=changelog+podcast+http3"
      },
      {
        time: "20:00–20:30",
        kind: "portfolio",
        title: "Портфолио: nginx-502 runbook",
        details: "Проверить docs/incidents/nginx-502.md по реальному опыту: добавить свои команды и наблюдённые выводы. Commit.",
        audio: "Без аудио"
      },
      {
        time: "21:00–22:00",
        kind: "english",
        title: "Английский",
        details: "Термины (handshake, latency, throughput, upstream, gateway). Записать ответ: «A user reports slow response times. How do you localize the delay?»",
        audio: "Самопрослушивание"
      }
    ],
    theory: [
      "DNS → ARP/ND → TCP → TLS (SNI/ALPN) → HTTP → proxy → upstream",
      "NXDOMAIN = нет имени, NODATA = нет записи типа, SERVFAIL = резолвер не смог",
      "refused = RST сразу (нет listener), timeout = потеря/фильтрация, reset после установления = обрыв peer",
      "502 = proxy не подключился/плохой ответ, 503 = нет здорового backend, 504 = timeout proxy",
      "curl -w разбивает время на фазы — основной инструмент локализации"
    ],
    practice: [
      "curl -w разбор фаз запроса к стенду",
      "dig +trace и resolvectl query",
      "Воспроизвести и починить 502 по runbook",
      "Объяснить все security headers в nginx/conf.d/app.conf"
    ],
    platforms: [
      { name: "Killercoda", url: "https://killercoda.com/linux", task: "Networking Practical Labs из Online Marathon" },
      { name: "OverTheWire Natas", url: "https://overthewire.org/wargames/natas/", task: "Уровни 0–4: HTTP, заголовки, базовая web-логика" }
    ],
    portfolio: "docs/incidents/nginx-502.md обогащён реальным опытом воспроизведения 502",
    howItWorks: "Каждый этап имеет свою стоимость времени; curl -w отдаёт доли секунды по фазам, поэтому видно, где именно — DNS, connect, TLS или backend. Nginx как reverse proxy формирует 502/503/504 по своему состоянию upstream.",
    whyNeeded: "Сети — второй по частоте блок после Linux. Вопрос «что происходит после ввода URL» задают почти на каждом junior-собеседовании, а умение локализовать задержку через curl -w сразу показывает практика, а не зубрёжка.",
    checkpoints: [
      { id: "d4-c1", text: "Сделал curl -w разбор и могу объяснить каждую фазу" },
      { id: "d4-c2", text: "Воспроизвёл 502 и починил по своему runbook" },
      { id: "d4-c3", text: "Объясняю разницу timeout/refused/reset вслух" },
      { id: "d4-c4", text: "Прошёл Natas уровни 0–4" }
    ],
    selfCheck: "Вопрос вслух: «Пользователь жалуется на таймаут. curl показал time_connect 0.001, time_starttransfer 30. Где проблема?» — ответ: не в сети до proxy, а во времени ответа backend/приложения.",
    lessons: [{"name": "Cloudflare — What happens when you type a URL", "url": "https://www.cloudflare.com/learning/ddos/glossary/what-happens-when-you-type-a-url-in-your-browser/", "note": "DNS → TCP → TLS → HTTP по шагам"}, {"name": "Cloudflare — TCP three-way handshake", "url": "https://www.cloudflare.com/learning/ddos/glossary/tcp-three-way-handshake/", "note": "SYN/SYN-ACK/ACK и состояния"}, {"name": "curl — write-out", "url": "https://everything.curl.dev/usingcurl/verbose/writeout", "note": "разбор фаз времени запроса"}, {"name": "nginx — Beginner's Guide", "url": "https://nginx.org/en/docs/beginners_guide.html", "note": "reverse proxy, location, upstream"}, {"name": "MDN — HTTP Status", "url": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Status", "note": "502/503/504 у прокси"}]
  },
  {
    id: 5,
    date: "2026-11-17",
    dateLabel: "Вт, 17 ноября",
    title: "Мониторинг: USE/RED, Prometheus, Grafana, алертинг",
    goal: "Считать RED-метрики, объяснить pull vs push и настроить осмысленный алерт вместо шумного порога.",
    blocks: [
      {
        time: "17:00–18:00",
        kind: "theory",
        title: "Теория по карточкам 19–24",
        details: "Pull/push в Prometheus и роль Pushgateway; USE (Utilization/Saturation/Errors) vs RED (Rate/Errors/Duration); Alertmanager: группировка, дедупликация, inhibition, silences; cardinality и опасные labels; SLI/SLO/error budget; up == 1 не значит «приложение здорово».",
        audio: "Prometheus docs «Overview» вслух + Robust Perception (Brian Brazil) «USE method» блог-аудио",
        audioLink: "https://prometheus.io/docs/introduction/overview/"
      },
      {
        time: "18:05–19:30",
        kind: "practice",
        title: "Практика: PromQL и ломающийся алерт",
        details: "1) Запросы в Prometheus UI: rate(http_requests_total[5m]), histogram_quantile по bucket. 2) Проверить alerts.yml: заставить DatabaseNotReady сработать (stop postgres) и посмотреть в /alerts. 3) Убедиться, что Alertmanager принял алерт (local-sink, ничего не уходит наружу). 4) Проверить cardinality: сколько series даёт app.",
        audio: "Без аудио"
      },
      {
        time: "19:30–20:00",
        kind: "walk",
        title: "Собака + аудио",
        details: "Подкаст «Screaming in the Cloud» или эпизод про observability/SLO. Цель — термины SLI, error budget, alert fatigue в живом контексте.",
        audio: "Screaming in the Cloud",
        audioLink: "https://www.lastweekinaws.com/podcast/screaming-in-the-cloud/"
      },
      {
        time: "20:00–20:30",
        kind: "portfolio",
        title: "Портфолио: мониторинг-документация",
        details: "Дописать в README, какие RED-метрики собирает app и почему labels ограничены. Проверить docs/incidents/prometheus-target-down.md. Commit.",
        audio: "Без аудио"
      },
      {
        time: "21:00–22:00",
        kind: "english",
        title: "Английский",
        details: "Термины (saturation, cardinality, scrape, scrape interval, burn rate). Записать ответ: «What's the difference between USE and RED methods?»",
        audio: "Самопрослушивание"
      }
    ],
    theory: [
      "Prometheus сам scrapes /metrics по HTTP; push — только для короткоживущих jobs через Pushgateway",
      "USE — про ресурсы, RED — про запросы; они дополняют друг друга",
      "Alertmanager маршрутизирует alerts; Prometheus вычисляет условия и for",
      "Cardinality = число уникальных комбинаций labels; user_id/request_id в labels = взрыв TSDB",
      "up == 1 означает успешный scrape, а не здоровье бизнес-функции"
    ],
    practice: [
      "Выполнить PromQL запросы rate и histogram_quantile",
      "Заработать и погасить DatabaseNotReady алерт",
      "Посчитать cardinality приложения",
      "Проверить Grafana dashboard через /api/health"
    ],
    platforms: [
      { name: "Killercoda", url: "https://killercoda.com/online-marathon", task: "Prometheus Practical Labs + Grafana Loki Practical Labs" },
      { name: "KodeKloud", url: "https://kodekloud.com/free-courses", task: "Free labs: мониторинг (Linux/Docker контекст)" }
    ],
    portfolio: "README: раздел мониторинга с RED-метриками; prometheus-target-down.md проверен",
    howItWorks: "Prometheus хранит временные ряды (TSDB), каждая серия = имя метрики + labels; rate/increase считаются по окну; Alertmanager получает alerts и группирует их по routing tree; Grafana рисует dashboard поверх PromQL.",
    whyNeeded: "Мониторинг — то, что отличает сисадмина от devops-инженера. Обе вакансии требуют Prometheus/Grafana; умение объяснить «почему 95-й перцентиль нельзя усреднять» даёт ощущение глубины, которое лиды очень ценят.",
    checkpoints: [
      { id: "d5-c1", text: "Выполнил PromQL rate и histogram_quantile и понимаю результат" },
      { id: "d5-c2", text: "Заработал алерт DatabaseNotReady и погасил его" },
      { id: "d5-c3", text: "Могу объяснить pull vs push и USE vs RED вслух" },
      { id: "d5-c4", text: "Посчитал cardinality приложения и объясняю, какие labels опасны" }
    ],
    selfCheck: "Вопрос вслух: «У вас алерт на CPU > 80%. Это хорошо?» — ответ должен увести к SLO, шуму алертов, saturation и user-impact.",
    lessons: [{"name": "Prometheus — Overview", "url": "https://prometheus.io/docs/introduction/overview/", "note": "архитектура pull-модели"}, {"name": "Prometheus — Querying basics", "url": "https://prometheus.io/docs/prometheus/latest/querying/basics/", "note": "rate, increase, histogram_quantile"}, {"name": "Brendan Gregg — USE Method", "url": "https://www.brendangregg.com/usemethod.html", "note": "Utilization/Saturation/Errors"}, {"name": "Google SRE Book — Monitoring", "url": "https://sre.google/sre-book/monitoring-distributed-systems/", "note": "SLI/SLO и алерты без шума"}, {"name": "PromQL Cheat Sheet", "url": "https://promlabs.com/promql-cheat-sheet/", "note": "шпаргалка под рукой"}]
  },
  {
    id: 6,
    date: "2026-11-18",
    dateLabel: "Ср, 18 ноября",
    title: "Безопасность: секреты, hardening, Vault, сканеры",
    goal: "Уметь ответить на вопросы про секреты, least privilege и supply chain без «я бы поставил антивирус».",
    blocks: [
      {
        time: "17:00–18:00",
        kind: "theory",
        title: "Теория по карточкам 25–30",
        details: "Cloudflare Tunnel и его границы; Nginx hardening (trusted proxy headers, HSTS, upstream allowlist); Ansible Vault — защита at rest, не runtime; OWASP ZAP в CI/CD (baseline vs active scan); секреты: не в ENV/ARG/словах/layers; SSRF, least privilege, supply chain (pinning, SBOM, provenance).",
        audio: "OWASP Top 10 overview (YouTube, официальный OWASP) + HashiCorp Vault intro",
        audioLink: "https://owasp.org/www-project-top-ten/"
      },
      {
        time: "18:05–19:30",
        kind: "practice",
        title: "Практика: сканеры + Vault",
        details: "1) Запустить gitleaks/trivy по проекту (или через Docker, если локально нет). 2) ansible-vault encrypt/decrypt локального файла с секретом, проверить no_log. 3) Проверить compose.yaml на принципы least privilege (non-root, cap_drop, read_only, no-new-privileges) — найти 3 места и объяснить. 4) PortSwigger Web Security Academy: 2 лабы (SQL injection login bypass + XSS reflected).",
        audio: "Без аудио"
      },
      {
        time: "19:30–20:00",
        kind: "walk",
        title: "Собака + аудио",
        details: "Darknet Diaries (эпизод про supply chain / утечку секретов). Термины: breach, credential, leak, rotation, revoke.",
        audio: "Darknet Diaries",
        audioLink: "https://darknetdiaries.com/"
      },
      {
        time: "20:00–20:30",
        kind: "portfolio",
        title: "Портфолио: security-документация",
        details: "Проверить docs/security.md и docs/incidents/nginx-capabilities.md. Убедиться, что секрет-скан проходит чисто. Commit.",
        audio: "Без аудио"
      },
      {
        time: "21:00–22:00",
        kind: "english",
        title: "Английский",
        details: "Термины (least privilege, rotation, revocation, provenance, SBOM, scanner). Записать ответ: «How do you handle secrets in a CI/CD pipeline?»",
        audio: "Самопрослушивание"
      }
    ],
    theory: [
      "Секрет в Docker-слое/ENV/истории Git остаётся навсегда — только ротация",
      "Ansible Vault шифрует at rest; при выполнении секрет расшифровывается и может попасть в логи",
      "least privilege = минимальные права identity + сети, не только non-root",
      "OWASP ZAP — DAST для работающего приложения; active scan опасен для данных",
      "SSRF: allowlist схем/хостов, защита от DNS rebinding, egress control"
    ],
    practice: [
      "Прогнать gitleaks/trivy по проекту",
      "ansible-vault encrypt/decrypt + no_log",
      "Найти в compose.yaml 3 реализации least privilege",
      "2 лабы PortSwigger (SQLi + XSS)"
    ],
    platforms: [
      { name: "PortSwigger Web Security Academy", url: "https://portswigger.net/web-security", task: "Лабы: SQL injection login bypass, Reflected XSS" },
      { name: "TryHackMe", url: "https://tryhackme.com/free-rooms", task: "Free rooms: Web Application Basics, Pre Security" }
    ],
    portfolio: "docs/security.md + nginx-capabilities.md проверены; секрет-скан чистый",
    howItWorks: "Секрет-сканеры ищут паттерны токенов в diff/словах; Vault шифрует содержимое, ключ подаётся отдельно; container security = слои возможностей ядра (namespaces, capabilities, seccomp), а не «изоляция виртуалки».",
    whyNeeded: "Безопасность — сильная сторона кандидата с образованием по ИБ. Это твой конкурентный аргумент: вакансии Fraxis ищут «уклон в DevOps + безопасность», и понимание секретов/least privilege выделяет на фоне других джунов.",
    checkpoints: [
      { id: "d6-c1", text: "Секрет-скан проекта проходит чисто" },
      { id: "d6-c2", text: "Провёл ansible-vault encrypt/decrypt и объясняю границы защиты" },
      { id: "d6-c3", text: "Нашёл 3 реализации least privilege в compose.yaml" },
      { id: "d6-c4", text: "Прошёл 2 лабы PortSwigger" }
    ],
    selfCheck: "Вопрос вслух: «Разработчик положил токен в Dockerfile ENV. Чем это опасно и что делаешь?»",
    lessons: [{"name": "OWASP Top 10", "url": "https://owasp.org/www-project-top-ten/", "note": "база по классам уязвимостей"}, {"name": "PortSwigger — SQL injection", "url": "https://portswigger.net/web-security/sql-injection", "note": "лаба login bypass"}, {"name": "PortSwigger — XSS", "url": "https://portswigger.net/web-security/cross-site-scripting", "note": "reflected XSS лаба"}, {"name": "gitleaks", "url": "https://github.com/gitleaks/gitleaks", "note": "скан секретов по проекту"}, {"name": "trivy", "url": "https://github.com/aquasecurity/trivy", "note": "скан образов/зависимостей/IaC"}, {"name": "ssh-audit — hardening guides", "url": "https://www.sshaudit.com/hardening_guides.html", "note": "чеклист SSH hardening"}]
  },
  {
    id: 7,
    date: "2026-11-19",
    dateLabel: "Чт, 19 ноября",
    title: "Репетиция интервью + финализация портфолио и резюме",
    goal: "Пройти все 30 карточек без подсказок, записать мок-интервью и подготовить ссылку на репозиторий к отклику.",
    blocks: [
      {
        time: "17:00–18:00",
        kind: "theory",
        title: "Повторение: все 30 карточек",
        details: "Пройти в приложении все 30 карточек подряд: сначала только вопрос → ответ вслух → проверка. Отметить слабые места (их должно стать < 6). Второй круг — только по слабым.",
        audio: "Своё чтение вслух"
      },
      {
        time: "18:05–19:30",
        kind: "practice",
        title: "Мок-интервью вслух + практический блок",
        details: "1) Записать на диктофон ответы на 10 вопросов (по 2 из каждой категории) — строго вслух, без пауз > 5 сек. 2) Прослушать себя и отметить слова-паразиты и «ну это...». 3) Практика: пройти Killercoda troubleshooting сценарий на скорость.",
        audio: "Самопрослушивание"
      },
      {
        time: "19:30–20:00",
        kind: "walk",
        title: "Собака + аудио",
        details: "Любой англоязычный эпизод про tech interview («The Pragmatic Engineer» подкаст). Цель — фразы для интервью: «Let me walk you through...», «I'd start by checking...».",
        audio: "The Pragmatic Engineer",
        audioLink: "https://blog.pragmaticengineer.com/"
      },
      {
        time: "20:00–20:30",
        kind: "portfolio",
        title: "Портфолио: финальная полировка",
        details: "Прочитать README глазами рекрутера: первые 30 строк понятны? Есть ли таблица «требование вакансии → где доказано»? Проверить git status, финальный commit. Подготовить 2–3 предложения в резюме со ссылкой на репозиторий.",
        audio: "Без аудио"
      },
      {
        time: "21:00–22:00",
        kind: "english",
        title: "Английский: мок-интервью",
        details: "Записать ответы на 5 вопросов на английском: Tell me about yourself / What is load average / Docker layers / How do you monitor a service / How do you handle a secret leak. Прослушать и выписать 5 фраз для запоминания.",
        audio: "Самопрослушивание"
      }
    ],
    theory: [
      "Свободный пересказ всех 30 карточек без подсказок ≥ 80%",
      "Слабые места < 6 и план их закрытия",
      "Умение связать ответ с опытом проекта («в моём лабе я делал так...»)"
    ],
    practice: [
      "10 ответов вслух на диктофон по 2 из каждой категории",
      "Прослушать себя и вычистить слова-паразиты",
      "Тренировочный Killercoda troubleshooting сценарий на время"
    ],
    platforms: [
      { name: "Killercoda", url: "https://killercoda.com/linux", task: "Финальный troubleshooting сценарий на скорость" },
      { name: "The Pragmatic Engineer", url: "https://pragmaticengineer.com/", task: "Чтение/прослушание про tech interviews" }
    ],
    portfolio: "README отполирован, commit готов, 2–3 фразы для резюме подготовлены",
    howItWorks: "Мок-интервью с записью создаёт «объективную» картину: слышны паузы, повторы, неуверенность. Прослушивание себя — самый быстрый способ улучшить подачу без преподавателя.",
    whyNeeded: "Знание без подачи на собеседовании не работает. День 7 превращает знания в навык отвечать — то, что наниматель реально проверяет. Также это момент, когда резюме и GitHub начинают работать как единое целое.",
    checkpoints: [
      { id: "d7-c1", text: "Прогнал все 30 карточек: ≥ 80% ответов уверенных без подсказок" },
      { id: "d7-c2", text: "Записал и прослушал 10 ответов вслух, выписал слова-паразиты" },
      { id: "d7-c3", text: "README отполирован глазами рекрутера" },
      { id: "d7-c4", text: "Записал 5 ответов на английском и выписал 5 фраз" },
      { id: "d7-c5", text: "Финальный commit; подготовлена ссылка на репозиторий для отклика" }
    ],
    selfCheck: "Финальный тест: включи диктофон и ответь на любые 5 случайных карточек подряд без пауз. Если получилось — неделя закрыта.",
    lessons: [{"name": "Tech Interview Handbook", "url": "https://www.techinterviewhandbook.org/", "note": "структура ответов и поведенческие"}, {"name": "test-your-sysadmin-skills", "url": "https://github.com/trimstray/test-your-sysadmin-skills", "note": "банк вопросов SysAdmin — пройди выборочно"}, {"name": "roadmap.sh — DevOps", "url": "https://roadmap.sh/devops", "note": "финальная сверка навыков"}, {"name": "Google Interview Warmup", "url": "https://grow.google/interview-warmup/", "note": "тренировка ответов на английском"}]
  }
];

// Словарь технического английского: термин, транскрипция, перевод, пример фразы.
const VOCAB = [
  { term: "load average", transcription: "/loʊd ˈævərɪdʒ/", ru: "средняя загрузка системы (очередь задач)", example: "The load average is high because of D-state processes." },
  { term: "uninterruptible sleep", transcription: "/ˌʌnɪnˈtʌrʌptəbəl sliːp/", ru: "непрерываемый сон (D-state, обычно I/O)", example: "The process is stuck in uninterruptible sleep waiting for disk." },
  { term: "saturation", transcription: "/ˌsætʃəˈreɪʃən/", ru: "насыщение ресурса (очереди, ожидания)", example: "Saturation means the resource cannot accept more work." },
  { term: "throughput", transcription: "/ˈθruːpʊt/", ru: "пропускная способность (объём работы в единицу времени)", example: "Throughput dropped after the deploy." },
  { term: "latency", transcription: "/ˈleɪtənsi/", ru: "задержка отклика", example: "We track p95 latency for every endpoint." },
  { term: "whiteout", transcription: "/ˈwaɪtaʊt/", ru: "маркер удаления файла в слое Docker", example: "Deleting a file creates a whiteout, but the bytes stay in the lower layer." },
  { term: "ephemeral", transcription: "/ɪˈfemərəl/", ru: "краткоживущий, недолговечный", example: "Containers are ephemeral; state belongs in volumes." },
  { term: "idempotent", transcription: "/aɪˈdempətənt/", ru: "идемпотентный (повтор не меняет результат)", example: "An idempotent playbook can run twice safely." },
  { term: "immutable", transcription: "/ɪˈmjuːtəbəl/", ru: "неизменяемый", example: "We use immutable images and roll forward instead of patching." },
  { term: "cardinality", transcription: "/ˌkɑːdɪˈnæləti/", ru: "кардинальность (число уникальных комбинаций меток)", example: "Never put user_id into metrics labels; cardinality will explode." },
  { term: "scrape", transcription: "/skreɪp/", ru: "сбор метрик (Prometheus опрашивает target)", example: "Prometheus scrapes /metrics every 15 seconds." },
  { term: "provisioning", transcription: "/prəˈvɪʒənɪŋ/", ru: "предоставление/подготовка ресурсов", example: "Terraform handles provisioning of the infrastructure." },
  { term: "least privilege", transcription: "/liːst ˈprɪvəlɪdʒ/", ru: "минимальные привилегии", example: "Run the container with least privilege: non-root, no capabilities." },
  { term: "rotation", transcription: "/roʊˈteɪʃən/", ru: "ротация (смена секретов/ключей)", example: "Secret rotation should be automated and audited." },
  { term: "revocation", transcription: "/ˌrevəˈkeɪʃən/", ru: "отзыв (доступа/сертификата)", example: "Immediate revocation of leaked credentials." },
  { term: "provenance", transcription: "/ˈprɒvənəns/", ru: "происхождение артефакта (кем и как собран)", example: "Verify the provenance of container images with signatures." },
  { term: "SBOM", transcription: "/es-biː-oʊ-em/", ru: "список компонентов ПО (Software Bill of Materials)", example: "Generate an SBOM for every release." },
  { term: "blast radius", transcription: "/blɑːst ˈreɪdiəs/", ru: "радиус поражения (масштаб последствий сбоя)", example: "Smaller blast radius with per-service credentials." },
  { term: "runbook", transcription: "/ˈrʌnbʊk/", ru: "сводка действий при инциденте", example: "Every alert should link to a runbook." },
  { term: "postmortem", transcription: "/ˈpoʊstmɔːrtəm/", ru: "разбор инцидента после восстановления", example: "Blameless postmortem with corrective actions." },
  { term: "rollout", transcription: "/ˈroʊlaʊt/", ru: "постепенный выпуск изменений", example: "The rollout of the new version is at 25%." },
  { term: "rollback", transcription: "/ˈroʊlbæk/", ru: "откат к предыдущей версии", example: "We had to rollback after the error rate spiked." },
  { term: "high availability", transcription: "/haɪ əˌveɪləˈbɪləti/", ru: "высокая доступность", example: "High availability requires redundancy and health checks." },
  { term: "handshake", transcription: "/ˈhændʃeɪk/", ru: "рукопожатие (установление соединения)", example: "The TLS handshake takes 200 ms." },
  { term: "upstream", transcription: "/ˈʌpstriːm/", ru: "апстрим (backend за прокси)", example: "Nginx returns 502 when the upstream is down." },
  { term: "gateway", transcription: "/ˈɡætweɪ/", ru: "шлюз (маршрутизатор/прокси между зонами)", example: "504 means the gateway timed out waiting for the upstream." },
  { term: "exfiltrate", transcription: "/ˈeksfɪltreɪt/", ru: "похищать/выкачивать данные", example: "The attacker tried to exfiltrate data over DNS." },
  { term: "breach", transcription: "/briːtʃ/", ru: "нарушение безопасности, утечка", example: "The breach exposed customer records." },
  { term: "patch", transcription: "/pætʃ/", ru: "патч, исправление", example: "We patch systems on a regular schedule." },
  { term: "observability", transcription: "/ˌɒbzɜːvəˈbɪləti/", ru: "наблюдаемость (метрики/логи/трейсы)", example: "Observability is more than just metrics." }
];

// Английский на каждый день недели (оф топ, до 1 часа).
const ENGLISH_PLAN = [
  { day: 1, focus: "Базовый словарный запас CLI", tasks: ["10 терминов вслух", "Linux Journey раздел вслух", "Запись: Describe your current environment"] },
  { day: 2, focus: "Сети и диагностика", tasks: ["10 терминов вслух", "Cloudflare Learning вслух", "Запись: Explain ping/traceroute difference"] },
  { day: 3, focus: "Docker и контейнеры", tasks: ["10 терминов вслух", "Docker docs Getting Started вслух", "Запись: Container vs VM"] },
  { day: 4, focus: "Диагностика по времени отклика", tasks: ["10 терминов вслух", "Cloudflare blog вслух", "Запись: How do you localize a slow response?"] },
  { day: 5, focus: "Метрики и алертинг", tasks: ["10 терминов вслух", "Prometheus docs вслух", "Запись: USE vs RED"] },
  { day: 6, focus: "Безопасность и секреты", tasks: ["10 терминов вслух", "OWASP Top 10 страница вслух", "Запись: Handling secrets in CI/CD"] },
  { day: 7, focus: "Полное мок-интервью на английском", tasks: ["Повтор всех 30 терминов", "5 ответов подряд на диктофон", "Выписать 5 полезных фраз"] }
];

// Подборка ссылок под каждый день подготовки
// Максимально конкретные ресурсы - теория, практика, тренажёры
const RESOURCES = [
  {
    day: 1,
    title: "Linux основы, CLI, файлы, права, процессы",
    description: "Фокус: навигация, работа с файлами, права доступа, пользователи, процессы",
    links: [
      { name: "Linux Journey", url: "https://linuxjourney.com/", type: "Интерактивный курс", icon: "fas fa-graduation-cap" },
      { name: "LinuxCommand.org", url: "https://linuxcommand.org/", type: "Учебник", icon: "fas fa-book" },
      { name: "TLDP: Bash Guide", url: "https://tldp.org/LDP/Bash-Beginners-Guide/html/", type: "Документация", icon: "fas fa-file-alt" },
      { name: "ExplainShell", url: "https://explainshell.com/", type: "Тренажёр (разбор команд)", icon: "fas fa-terminal" },
      { name: "Man7.org", url: "https://man7.org/linux/man-pages/", type: "man-страницы", icon: "fas fa-book-open" },
      { name: "Linux Handbook", url: "https://linuxhandbook.com/", type: "Практические гайды", icon: "fas fa-laptop-code" },
      { name: "OverTheWire: Bandit", url: "https://overthewire.org/wargames/bandit/", type: "Практика (CTF)", icon: "fas fa-flag" }
    ]
  },
  {
    day: 2,
    title: "Сети, DNS, диагностика, firewall",
    description: "Фокус: TCP/IP, DNS, маршрутизация, утилиты диагностики, iptables/nftables",
    links: [
      { name: "Cloudflare Learning Center", url: "https://www.cloudflare.com/learning/", type: "Теория (очень доступно)", icon: "fas fa-cloud" },
      { name: "Practical Networking", url: "https://www.practicalnetworking.net/", type: "Глубокая теория по сетям", icon: "fas fa-network-wired" },
      { name: "Computer Networking: A Top-Down Approach", url: "https://gaia.cs.umass.edu/kurose_ross/index.php", type: "Классика", icon: "fas fa-book" },
      { name: "nixCraft Network Guides", url: "https://www.cyberciti.biz/faq/category/networking/", type: "Практические гайды Linux-сети", icon: "fas fa-server" },
      { name: "iproute2 документация", url: "https://man7.org/linux/man-pages/man8/ip.8.html", type: "Документация", icon: "fas fa-file-alt" },
      { name: "Wireshark", url: "https://www.wireshark.org/", type: "Анализ трафика", icon: "fas fa-search" },
      { name: "PingPlotter Learning", url: "https://www.pingplotter.com/wisdom/", type: "Диагностика сети", icon: "fas fa-chart-line" }
    ]
  },
  {
    day: 3,
    title: "Git, SSH, Ansible основы",
    description: "Фокус: Git workflow, SSH ключи, базовые плейбуки Ansible",
    links: [
      { name: "Learn Git Branching", url: "https://learngitbranching.js.org/", type: "Интерактивный тренажёр", icon: "fas fa-code-branch" },
      { name: "Pro Git Book", url: "https://git-scm.com/book/ru/v2", type: "Книга (на русском)", icon: "fas fa-book" },
      { name: "Git Cheat Sheet", url: "https://training.github.com/downloads/ru/github-git-cheat-sheet/", type: "Шпаргалка", icon: "fas fa-sticky-note" },
      { name: "Ansible Documentation", url: "https://docs.ansible.com/", type: "Официальная документация", icon: "fas fa-cogs" },
      { name: "Ansible Getting Started", url: "https://docs.ansible.com/ansible/latest/getting_started/", type: "Стартовый гайд", icon: "fas fa-rocket" },
      { name: "SSH.com Learning", url: "https://www.ssh.com/academy/ssh", type: "SSH теория и практика", icon: "fas fa-key" },
      { name: "Codecademy Learn Git", url: "https://www.codecademy.com/learn/learn-git", type: "Интерактив", icon: "fas fa-graduation-cap" }
    ]
  },
  {
    day: 4,
    title: "Docker, Docker Compose, контейнеризация",
    description: "Фокус: образы, контейнеры, volumes, сети, Dockerfile, Compose",
    links: [
      { name: "Docker Get Started", url: "https://docs.docker.com/get-started/", type: "Официальный туториал", icon: "fab fa-docker" },
      { name: "Docker Docs", url: "https://docs.docker.com/", type: "Документация", icon: "fas fa-file-alt" },
      { name: "Docker Curriculum", url: "https://docker-curriculum.com/", type: "Пошаговый курс", icon: "fas fa-graduation-cap" },
      { name: "Play with Docker", url: "https://labs.play-with-docker.com/", type: "Онлайн-тренажёр", icon: "fas fa-terminal" },
      { name: "Awesome Docker", url: "https://github.com/veggiemonk/awesome-docker", type: "Подборка ресурсов", icon: "fab fa-github" },
      { name: "Docker Compose Docs", url: "https://docs.docker.com/compose/", type: "Документация Compose", icon: "fas fa-layer-group" },
      { name: "DevHints Docker", url: "https://devhints.io/docker", type: "Шпаргалка", icon: "fas fa-sticky-note" }
    ]
  },
  {
    day: 5,
    title: "Мониторинг, метрики, логи",
    description: "Фокус: Prometheus, Node Exporter, Grafana, базовые алерты",
    links: [
      { name: "Prometheus Docs", url: "https://prometheus.io/docs/introduction/overview/", type: "Официальная дока", icon: "fas fa-chart-line" },
      { name: "Prometheus Tutorial", url: "https://prometheus.io/docs/tutorials/getting_started/", type: "Туториал", icon: "fas fa-rocket" },
      { name: "Grafana Docs", url: "https://grafana.com/docs/", type: "Grafana документация", icon: "fas fa-chart-bar" },
      { name: "Grafana Tutorials", url: "https://grafana.com/tutorials/", type: "Интерактивные туториалы", icon: "fas fa-graduation-cap" },
      { name: "Node Exporter", url: "https://github.com/prometheus/node_exporter", type: "Метрики Linux", icon: "fab fa-github" },
      { name: "Robust Perception Blog", url: "https://www.robustperception.io/blog", type: "Практика Prometheus", icon: "fas fa-blog" },
      { name: "Awesome Prometheus Alerts", url: "https://samber.github.io/awesome-prometheus-alerts/", type: "Готовые алерты", icon: "fas fa-bell" }
    ]
  },
  {
    day: 6,
    title: "Бэкапы, безопасность, SSH hardening",
    description: "Фокус: backup/restore, файрвол, права, секреты, базовый аудит",
    links: [
      { name: "CIS Benchmarks", url: "https://www.cisecurity.org/cis-benchmarks", type: "Best practices", icon: "fas fa-shield-alt" },
      { name: "SSH Hardening Guide", url: "https://www.sshaudit.com/hardening_guides.html", type: "Hardening чеклист", icon: "fas fa-key" },
      { name: "Linux Hardening Guide (nixCraft)", url: "https://www.cyberciti.biz/tips/linux-security.html", type: "Практические советы", icon: "fas fa-lock" },
      { name: "OWASP Top 10", url: "https://owasp.org/www-project-top-ten/", type: "Критичные уязвимости", icon: "fas fa-exclamation-triangle" },
      { name: "rsync документация", url: "https://linux.die.net/man/1/rsync", type: "Бэкапы через rsync", icon: "fas fa-copy" },
      { name: "Restic", url: "https://restic.net/", type: "Современный бэкап-инструмент", icon: "fas fa-archive" },
      { name: "Lynis", url: "https://cisofy.com/lynis/", type: "Аудит безопасности", icon: "fas fa-search-plus" }
    ]
  },
  {
    day: 7,
    title: "Проект, портфолио, подготовка к собеседованию",
    description: "Фокус: привести junior-infra-lab в порядок, описать в README, отработать вопросы",
    links: [
      { name: "Tech Interview Handbook", url: "https://www.techinterviewhandbook.org/", type: "Подготовка к интервью", icon: "fas fa-comments" },
      { name: "SysAdmin Interview Questions", url: "https://github.com/trimstray/test-your-sysadmin-skills", type: "Вопросы и ответы", icon: "fab fa-github" },
      { name: "DevOps Roadmap", url: "https://roadmap.sh/devops", type: "Roadmap с ссылками", icon: "fas fa-map-signs" },
      { name: "How to Write a Great README", url: "https://www.makeareadme.com/", type: "README гайд", icon: "fas fa-file-alt" },
      { name: "Awesome Sysadmin", url: "https://github.com/awesome-foss/awesome-sysadmin", type: "Крутая подборка инструментов", icon: "fab fa-github" },
      { name: "RedHat SysAdmin Resources", url: "https://www.redhat.com/en/topics/linux", type: "Enterprise-гайды", icon: "fas fa-server" },
      { name: "HackerRank Linux", url: "https://www.hackerrank.com/domains/shell", type: "Тренировка в тестовом формате", icon: "fas fa-code" }
    ]
  },
  {
    group: "Общие полезные",
    title: "Must-have инструменты и справочники",
    description: "Используй ежедневно параллельно с планом",
    links: [
      { name: "Regex101", url: "https://regex101.com/", type: "Тестер regex", icon: "fas fa-code" },
      { name: "Crontab.guru", url: "https://crontab.guru/", type: "Генератор cron", icon: "fas fa-clock" },
      { name: "JSON Formatter", url: "https://jsonformatter.org/", type: "Форматтер JSON/YAML", icon: "fas fa-brackets-curly" },
      { name: "Can I use...", url: "https://caniuse.com/", type: "Совместимость (меньше релевантно но полезно)", icon: "fas fa-browser" },
      { name: "ExplainShell", url: "https://explainshell.com/", type: "Разбор любой shell-команды", icon: "fas fa-terminal" },
      { name: "Cheat.sh", url: "https://cheat.sh/", type: "Шпаргалки в терминале/браузере", icon: "fas fa-sticky-note" },
      { name: "tldr pages", url: "https://tldr.sh/", type: "Краткие man-страницы", icon: "fas fa-list" },
      { name: "DevDocs", url: "https://devdocs.io/", type: "Вся документация оффлайн-подобно", icon: "fas fa-book-open" }
    ]
  }
];



// Курсы (пошаговые) — куда идти после уроков дня.
const COURSES = [
  { day: 1, name: "Linux Journey — Journeyman", url: "https://linuxjourney.com/#journeyman", note: "Углубление: процессы, файловая система, boot" },
  { day: 2, name: "Linux Journey — Networking Nomad", url: "https://linuxjourney.com/#networking-nomad", note: "Сети, маршрутизация, DNS — мост к дню 4" },
  { day: 3, name: "Docker Get Started (официальный курс)", url: "https://docs.docker.com/get-started/", note: "Пройти Part 1–3 к концу дня 3" },
  { day: 4, name: "Cloudflare Learning Center — DNS", url: "https://www.cloudflare.com/learning/dns/what-is-dns/", note: "Серия статей: читать до практики" },
  { day: 5, name: "Grafana Tutorials", url: "https://grafana.com/tutorials/", note: "Пройти «Get started with Grafana» после PromQL" },
  { day: 6, name: "TryHackMe — Pre Security", url: "https://tryhackme.com/path/outline/presecurity", note: "Первые комнаты бесплатны, идёт параллельно с PortSwigger" },
  { day: 7, name: "KodeKloud Engineer", url: "https://kodekloud-engineer.com/", note: "Реальные задачи DevOps — финальная проверка навыков" }
];

// Обучающие карточки для самопроверки: вопрос → эталонный ответ.
const FLASHCARDS = [
  { id: 1, day: 1, topic: "Linux", question: "Что означает load average 1/5/15 и почему он может быть высоким при низком CPU?" },
  { id: 2, day: 1, topic: "Linux", question: "Сервис systemd не запускается после изменения конфигурации. Как искать причину?" },
  { id: 3, day: 1, topic: "Linux", question: "Как отличить CPU-bound проблему от I/O-bound, steal time или проблем планировщика?" },
  { id: 4, day: 1, topic: "Linux", question: "Как разбирать нехватку памяти и OOM?" },
  { id: 5, day: 1, topic: "Linux", question: "df показывает заполненный диск, а du не находит столько файлов. Почему?" },
  { id: 6, day: 1, topic: "Linux", question: "Процесс жив, но не отвечает. Как различить зависание, zombie и обычный sleep?" },
  { id: 7, day: 2, topic: "Linux", question: "Что означают состояния процессов R, S, D, Z и как по ним вести расследование?" },
  { id: 8, day: 2, topic: "Linux", question: "SUID/SGID/sticky bit: что делает каждый и где это критично в эксплуатации?" },
  { id: 9, day: 2, topic: "Linux", question: "Как устроены POSIX capabilities и зачем контейнеру их ограничивать?" },
  { id: 10, day: 2, topic: "Linux", question: "Как собрать быструю диагностику хоста для инцидента и что в неё включать?" },
  { id: 11, day: 2, topic: "Linux", question: "Как найти, какой процесс занял порт, и безопасно его локализовать?" },
  { id: 12, day: 3, topic: "Docker", question: "Как устроены image layers и почему RUN rm не уменьшает большой image?" },
  { id: 13, day: 3, topic: "Docker", question: "Контейнер сразу завершается. Что проверять?" },
  { id: 14, day: 3, topic: "Docker", question: "Чем отличаются Docker network modes и что означает -p 8080:80?" },
  { id: 15, day: 3, topic: "Docker", question: "Как контейнеры в Compose должны общаться друг с другом?" },
  { id: 16, day: 3, topic: "Docker", question: "Чем отличаются bind mount и named volume и где часто ошибаются?" },
  { id: 17, day: 3, topic: "Docker", question: "Как диагностировать OOM, CPU throttling и нездоровый контейнер?" },
  { id: 18, day: 4, topic: "Сети", question: "Что происходит после ввода URL и как локализовать задержку?" },
  { id: 19, day: 4, topic: "Сети", question: "Как работает DNS и что означают NXDOMAIN, NODATA и SERVFAIL?" },
  { id: 20, day: 4, topic: "Сети", question: "Как отличить timeout, connection refused и reset в TCP?" },
  { id: 21, day: 4, topic: "Сети", question: "Как диагностировать проблему маршрутизации, когда адрес кажется правильным?" },
  { id: 22, day: 4, topic: "Сети", question: "Что обычно означают 502, 503 и 504 у reverse proxy?" },
  { id: 23, day: 4, topic: "Сети", question: "Как проверять intermittent packet loss, MTU и высокую latency?" },
  { id: 24, day: 5, topic: "Мониторинг", question: "Что такое метод USE и как его применять?" },
  { id: 25, day: 5, topic: "Мониторинг", question: "Что такое RED и чем он отличается от USE?" },
  { id: 26, day: 5, topic: "Мониторинг", question: "Как выбрать тип метрики и не получить ложный p95?" },
  { id: 27, day: 5, topic: "Мониторинг", question: "Как строить полезные алерты: порог ресурса или SLO?" },
  { id: 28, day: 5, topic: "Мониторинг", question: "Как устроен Prometheus и какие у его pull-модели ограничения?" },
  { id: 29, day: 5, topic: "Мониторинг", question: "CPU и память нормальны, но p95 API вырос. Как расследовать?" },
  { id: 30, day: 6, topic: "Безопасность", question: "Как хранить и передавать секреты, чтобы они не утекли?" },
  { id: 31, day: 6, topic: "Безопасность", question: "Что даёт Ansible Vault и каковы его границы?" },
  { id: 32, day: 6, topic: "Безопасность", question: "Как применять OWASP ZAP в CI/CD и каковы его ограничения?" },
  { id: 33, day: 6, topic: "Безопасность", question: "Как защищаться от SSRF и реализовать least privilege?" },
  { id: 34, day: 6, topic: "Безопасность", question: "Как строить supply-chain security для образов и зависимостей?" },
  { id: 35, day: 7, topic: "Интервью", question: "Как структурировать ответ на собеседовании, чтобы показать глубину за 60 секунд?" },
  { id: 36, day: 7, topic: "Интервью", question: "Какие слабые места остались после недели подготовки и как их закрыть?" }
];

// Эталонные ответы по карточкам (2–4 ключевых тезиса каждая).
const FLASHCARD_ANSWERS = {
  1: "Это среднее число задач в состоянии runnable (R) или uninterruptible sleep (D) за 1/5/15 минут, нормированное на число логических CPU. Высокий load при низком CPU — почти всегда D-state из-за дискового I/O, блокировок или cgroup-ограничения. Путь проверки: uptime → vmstat 1 (r, b) → mpstat (%iowait, %steal) → iostat -xz → pidstat. %iowait сам по себе не доказывает поломку диска.",
  2: "Порядок: systemctl status unit → journalctl -u unit -b / -xeu → systemctl cat unit. Проверить ExecStart, User, WorkingDirectory, EnvironmentFile, права, зависимости, занятый порт и тест конфига от сервисного пользователя; полезен systemd-analyze verify. После правки unit/drop-in — daemon-reload, затем restart. enable ≠ start, а restart может упереться в StartLimit — reset-failed очищает счётчик, но не причину.",
  3: "Сопоставить очередь vmstat/load с mpstat: высокий %usr/%sys и r — CPU/планировщик; высокий %wa и b, большие await/util в iostat — I/O; высокий %steal — гипервизор отнял vCPU. На уровне процесса: top -H, pidstat -u -w -d, при необходимости strace/perf. «100% CPU» в контейнере может означать 100% разрешённой квоты при почти свободном хосте.",
  4: "В free -h смотреть available, а не used: часть used — это файловый кэш. Проверить swap и vmstat (si/so), memory PSI, dmesg/journalctl на OOM, а также лимиты cgroup (memory.current, memory.events) — cgroup может убить процесс при свободной RAM хоста. Разделять утечку RSS процесса (smaps_rollup, pmap) и давление кэша. drop_caches утечку не чинит, а постоянный swap-in/out — признак thrashing.",
  5: "Проверить блоки и inode отдельно: df -h и df -i. Частая причина — удалённый, но открытый файл: lsof +L1; место освободится только после закрытия дескриптора (корректный рестарт/reload логирования). Также проверить reserved blocks, другую точку монтирования/namespace, sparse-файлы. Если заполнены inode — удаление большого файла не поможет.",
  6: "Смотреть STAT/PPID/WCHAN: R — выполняется, S — ждёт, D — непрерываемый syscall (обычно I/O), Z — zombie. Zombie уже завершился и не ест память/CPU, но держит запись до wait() родителя; сигналом его не убить — чинить родителя. Процесс в D может игнорировать даже SIGKILL, пока ядро не выйдет из syscall: смотреть /proc/PID/wchan, lsof, strace -p, а не долбить kill.",
  7: "R — runnable, S — ожидание (сна), D — непрерываемый I/O, Z — zombie. D-state сгущает load average без роста CPU: это диски, сетевые mount, блокировки. Zombie — «мертвый» процесс, ждущий wait() родителя; не убивается сигналом. Расследование: ps STAT → /proc/PID/wchan → lsof → strace -p → iostat. Родителя zombie чинят рестартом или wait().",
  8: "SUID — исполнять файл с правами владельца (root SUID = привилегии), SGID — с правами группы или наследование группы каталога, sticky bit на каталоге (например /tmp) — удалять файлы может только владелец. В эксплуатации: контроль SUID-бинарей (find -perm -4000), потому что это частый путь privilege escalation, а в контейнерах capabilities/сканирование заменяют SUID.",
  9: "Capabilities — разбиение root-привилегий на атомарные права (NET_BIND_SERVICE, CHOWN, SETUID...). Контейнер по умолчанию может получить лишнее; хорошая практика — cap_drop: ALL + cap_add только нужных. Это уменьшает blast radius компрометации: даже root внутри контейнера не получит опасные права ядра. Связка с read-only fs и no-new-privileges даёт defense in depth.",
  10: "Скрипт диагностики: uname, uptime/load, free -h, df -hT/-ih, ps по CPU, ss -lntup, ip route/addr, journalctl -p warning..alert, systemctl --failed, docker ps/stats. Всё в отдельный каталог с меткой времени, без секретов и содержимого .env. Цель — быстро увидеть узкое место и иметь «до/после» для сравнения.",
  11: "ss -lntp (Linux) / netstat -ano (Windows) → найти PID → ps -p PID / tasklist → понять владельца. Если это чужой контейнер/процесс — согласовать и остановить, а не убивать вслепую. Для Docker: docker ps → docker inspect → docker compose ps. Затем переназначить порт (например NGINX_PORT=18080) и пересоздать сервис, проверить health.",
  12: "Образ — стопка неизменяемых content-addressed слоёв; контейнер добавляет writable CoW-слой. RUN rm создаёт whiteout: имя файла исчезает, но байты нижнего слоя остаются в истории образа. Решения: multi-stage build, чистить кэш в том же RUN, .dockerignore, BuildKit secret mounts для секретов. Проверять docker history; кэш — не механизм защиты.",
  13: "Контейнер живёт, пока жив PID 1. Проверить docker ps -a (ExitCode, OOMKilled), docker logs, docker inspect, команду/аргументы, зависимости. Для диагностики временно переопределить entrypoint. Приложение должно работать в foreground, корректно обрабатывать SIGTERM; exec-форма и tini помогают. restart policy не чинит нездоровый процесс, healthcheck не перезапускает сам.",
  14: "user-defined bridge — изоляция и встроенный DNS (по имени сервиса); host — без сетевой изоляции, namespace хоста; none — без сети. -p 8080:80 публикует порт хоста в порт контейнера (DNAT), 127.0.0.1:8080:80 — только локально. EXPOSE — метаданные, ничего не открывает. localhost внутри контейнера — сам контейнер; до хоста — host-gateway/host.docker.internal.",
  15: "На общей user-defined сети — по DNS-имени сервиса (db:5432) с внутренним портом контейнера; localhost — текущий контейнер. ports нужен для доступа с хоста и не нужен для service-to-service. IP эфемерен, приложение должно переразрешать имя и переподключаться. links устарел: явные сети, aliases, health/readiness.",
  16: "Bind mount — конкретный путь хоста; named volume — управляется Docker и переживает удаление контейнера; ни тот, ни другой — не автоматическая резервная копия. Mount скрывает содержимое image в точке монтирования; пустой named volume в некоторых сценариях наполняется данными из image, bind mount — просто заслоняет. Проверять UID/GID, права, SELinux-метки (:Z/:z), read-only, бэкапы отдельно.",
  17: "Сопоставить docker stats и inspect (State.OOMKilled, health), лимиты cgroup (memory.current/events, cpu.stat: nr_throttled, throttled_usec) и логи. --memory вызывает OOM контейнера даже при свободной RAM хоста; --cpus даёт throttling — отличать нехватку CPU от лимита. HEALTHCHECK выставляет healthy/unhealthy, но Engine сам не рестартует unhealthy — нужна политика/оркестратор.",
  18: "hosts/кэш → DNS → выбор маршрута → ARP/ND → TCP handshake → TLS (SNI/ALPN) → HTTP → proxy/балансировщик → upstream. HTTP/1.1/2 обычно TCP, HTTP/3 — QUIC/UDP. Локализация: curl -w по фазам (namelookup/connect/appconnect/starttransfer/total), dig, ss, tcpdump, логи proxy; keep-alive и HTTP/2 могут исключать новый handshake.",
  19: "Stub resolver (hosts, resolv.conf/systemd-resolved) → recursive resolver → authoritative; кэширование по TTL, включая негативные по SOA. UDP 53 — обычно, TCP — при truncation/zone transfer; DoT/DoH меняют транспорт. NXDOMAIN — имени нет; NODATA — имя есть, записи такого типа нет; SERVFAIL — резолвер не смог получить/проверить ответ; timeout — чаще путь/ACL. dig +trace, resolvectl query.",
  20: "Timeout — SYN/ответы потеряны или отброшены (маршрут, security group, firewall, перегрузка). Connection refused — быстрый RST/активный reject или нет listener (проверять ss -lntp). Reset после установления — аварийное закрытие peer, приложение, firewall или нарушение протокола. Проверять ip route get, правила, tcpdump, retransmissions, counters.",
  21: "Маршрутизатор выбирает longest prefix match; для внешней подсети кадр уходит на MAC default gateway. Проверять ip route get DEST, маску, ip neigh (ARP/ND), VLAN/bridge, policy routing, host firewall, NAT и обратный маршрут — асимметрия и reverse-path filtering ломают трафик. ARP incomplete, неверная default route, конфликт адресов — разные симптомы.",
  22: "502 — proxy не подключился к upstream или получил некорректный ответ; 503 — нет здорового backend/перегрузка/maintenance; 504 — proxy не дождался upstream по своему timeout. Это практическая интерпретация, не доказательство единственной причины: сверять access/error logs, health checks, DNS, Host/SNI, X-Forwarded-*, request ID, логи приложения. Увеличивать timeout без поиска медленного backend опасно.",
  23: "ICMP ping может блокироваться/лимитироваться; потеря только на промежуточном hop в mtr не доказывает потерю до назначения — смотреть конечный хост, TCP retransmissions, duplicate ACKs. MTU: DF-пакеты (tracepath, ping -M do -s, ping -f -l), особенно через VPN/overlay; PMTUD black hole лечится правильным MTU/MSS, а не отключением DF. Дополнительно: ip -s link, ethtool -S, счётчики switch/cloud.",
  24: "USE = Utilization, Saturation, Errors для каждого ресурса: CPU, память, диск, NIC, пул соединений/потоков, очередь. Utilization — занятость ёмкости, Saturation — очередь/ожидание, Errors — ошибки устройства. Для памяти used нельзя трактовать без cache/available/pressure. Метод находит ресурсную причину, но высокий utilization без saturation может быть штатным.",
  25: "RED для request-oriented сервиса: Rate (запросов/с), Errors (доля, отдельно клиентские/серверные), Duration (распределение задержки). RED — пользовательский симптом, применяется по endpoint/status/методу с ограниченными labels; retries искусственно завышают rate и errors. USE — состояние ресурсов, RED — состояние сервиса; дополняют друг друга и не заменяют логи/traces.",
  26: "Counter монотонно растёт и анализируется через rate()/increase() с обработкой reset; gauge читается напрямую. Latency: histogram buckets (_bucket/_sum/_count) и histogram_quantile; гистограммы агрегируются по инстансам, summary-квантили — нет. Среднее скрывает хвост; p95 зависит от окна и границ bucket. Не класть user ID/request ID/URL в labels — cardinality убьёт TSDB.",
  27: "Page должен означать действие и пользовательский риск: SLI/SLO и multi-window error-budget burn rate, а не один порог CPU. Разделять page/warn/info, указывать runbook, owner, query, impact; for подавляет всплески, но не должен скрывать быструю аварию. Учитывать no-data, scrape failure (up), дедупликацию/ингибцию Alertmanager. Высокий CPU может быть нормой; плохая latency при нормальном CPU — реальный инцидент.",
  28: "Prometheus периодически scrapes HTTP endpoints (service discovery targets), хранит временные ряды; exporters переводят данные ОС/приложений в метрики. up — успешность scrape, не здоровье сервиса: нужен synthetic/readiness сигнал. Критичны interval/timeout, retention, cardinality, стоимость запросов; recording rules выносят дорогие агрегации. Pull может пропустить короткий job: Pushgateway — для batch, remote_write — для передачи во внешнее хранилище.",
  29: "Сначала RED по endpoint/инстансам: rate, error, p50/p95/p99, queue time — среднее скрывает tail и один плохой инстанс. Коррелировать request ID/trace с логами и spans зависимостей: DB/cache, DNS/TCP, внешнее API, lock contention, GC, пулы, disk I/O, cgroup throttling; затем USE по каждому подозреваемому ресурсу. Нужен black-box synthetic извне — внутренние метрики могут быть «здоровы», пока пользователи не подключаются.",
  30: "Не коммитить и не класть в Dockerfile ARG/ENV, слои, command line, логи, артефакты CI: ENV виден через inspect, аргументы — в process list, удаление слоя не стирает историю. Хранить в secret manager/Vault/KMS, выдавать короткоживущий токен по identity, инжектировать через защищённый файл/FD/secret mount; для build — BuildKit secret mount. Шифрование in transit/at rest, аудит, ротация/отзыв, отсутствие секрета в кэше.",
  31: "Vault шифрует секреты at rest в файлах/переменных (в Git), но не является runtime secret manager: при выполнении playbook секрет расшифрован и может попасть в память, вывод, fact cache, артефакты. Практики: отдельные vault-id по окружениям, пароль через защищённый CI secret/FD, no_log: true, контроль debug/diff. Для динамических секретов и ротации — HashiCorp Vault/KMS с workload identity.",
  32: "ZAP — DAST для работающего HTTP-приложения: baseline/passive относительно безопасен, active scan отправляет атакующие payloads и может менять данные. В CI: staging-среда, тестовые данные, scope по hostname, rate limit, корректная аутентификация; API scan по OpenAPI для лучшего покрытия. ZAP не заменяет SAST/SCA/IaC scan; отчёт — чувствительный артефакт (URL, cookies, токены).",
  33: "SSRF: allowlist схем (https) и хостов, запрет loopback/RFC1918/link-local/metadata (169.254.169.254), учёт IPv6-эквивалентов, канонизация IP, повторная проверка после DNS и на каждом redirect, ограничение портов/времени/размера, egress proxy deny-by-default, защита от DNS rebinding. Least privilege: отдельная identity, deny-by-default, короткоживущие токены, MFA/JIT, минимизация IAM, сети, capabilities, read-only fs.",
  34: "Inventory хостов/пакетов/образов; приоритизация не только CVSS, но exploitability/эксплойт/exposure. Образы минимизировать, pin по digest, SBOM, сканировать build/registry/runtime, подписывать и проверять provenance (Sigstore/SLSA), регулярно rebuild из обновлённой базы. Pinning без provenance не защищает от компрометированного артефакта; scanner не видит runtime misconfiguration. Защищать CI как часть supply chain.",
  35: "Структура: 1) краткое определение (10–15 сек), 2) ключевое различие/нюанс, который отличает практика (20 сек), 3) конкретный опыт из проекта «в моём лабе я делал так...» (20 сек), 4) вывод/профилактика (10 сек). Не перескакивать, без пауз > 5 сек, слушать вопрос до конца. Если не знаешь точно — честно сказать и предложить способ проверить.",
  36: "Пройти все карточки, отметить уверенные/нет; слабые места — вторым кругом и практикой на платформах. Связать каждый ответ с артефактом проекта (README, runbook, скрипт). Подготовить 2–3 предложения в резюме со ссылкой на репозиторий. Финальная проверка — мок-интервью с записью на диктофон."
};
