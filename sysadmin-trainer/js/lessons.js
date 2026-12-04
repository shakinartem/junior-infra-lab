// Уроки тренажёра: 10 дней, каждый день — шаги с теорией и задачами.
// Задача проверяется по состоянию сессии (файлы, сервисы) или по введённой команде.
// verify(session, lastCmd, out) => null (выполнено) | строка (подсказка, что не так).

const LESSONS = [
    {
        id: 1,
        title: 'Навигация и файлы',
        goal: 'Освоить базовую работу в консоли: где я нахожусь, как перемещаться, смотреть и создавать файлы.',
        steps: [
            {
                title: 'Где я нахожусь',
                theory: '<p>В Linux всё — файлы. Текущий каталог показывается командой <code>pwd</code> (print working directory). Ты начинаешь в домашнем каталоге пользователя <code>student</code> — это <code>/home/student</code>.</p><p>Символ <code>~</code> — сокращение для домашнего каталога.</p>',
                task: 'Выполни <code>pwd</code>, чтобы увидеть, где ты находишься.',
                commands: ['pwd'],
                verify: (s, cmd, out) => (s.lastCmd === 'pwd' && s.lastOut.join('') === '/home/student') ? null : 'Введи команду pwd и нажми Enter.'
            },
            {
                title: 'Что здесь лежит',
                theory: '<p><code>ls</code> показывает содержимое каталога. Флаг <code>-l</code> даёт подробный список (права, владелец, размер, дата), <code>-a</code> — включая скрытые файлы (начинаются с точки).</p>',
                task: 'Посмотри содержимое каталога подробно: <code>ls -l</code>.',
                commands: ['ls -l', 'ls -la'],
                verify: (s, cmd, out) => cmd.startsWith('ls') ? null : 'Выполни ls -l.'
            },
            {
                title: 'Чтение файла',
                theory: '<p><code>cat</code> печатает содержимое файла целиком. В каталоге есть <code>README.txt</code> — прочитай его.</p>',
                task: 'Прочитай файл: <code>cat README.txt</code>.',
                commands: ['cat README.txt'],
                verify: (s, cmd, out) => cmd === 'cat README.txt' ? null : 'Выполни cat README.txt.'
            },
            {
                title: 'Перемещение по каталогам',
                theory: '<p><code>cd путь</code> — переход. <code>cd ..</code> — на уровень вверх, <code>cd ~</code> — домой, <code>cd /var/log</code> — по абсолютному пути.</p>',
                task: 'Перейди в <code>/var/log</code> и выполни там <code>ls</code>.',
                commands: ['cd /var/log', 'ls'],
                verify: (s, cmd, out) => s.cwd === '/var/log' ? null : 'Перейди командой cd /var/log.'
            },
            {
                title: 'Создание и запись',
                theory: '<p><code>touch файл</code> создаёт пустой файл. <code>echo "текст" > файл</code> записывает строку в файл (перезаписывая), <code>&gt;&gt;</code> — дописывает в конец.</p>',
                task: 'Вернись домой (<code>cd ~</code>), создай файл <code>practice.txt</code> и запиши в него свой текст.',
                commands: ['cd ~', 'touch practice.txt', 'echo "hello" > practice.txt'],
                verify: (s) => {
                    const node = FS.get(s.fs, '/home/student/practice.txt');
                    if (!node) return 'Создай файл: touch practice.txt (или сразу echo "текст" > practice.txt).';
                    if (!node.content.trim()) return 'Файл пуст. Запиши текст: echo "hello" > practice.txt';
                    return null;
                }
            },
            {
                title: 'Каталоги и копирование',
                theory: '<p><code>mkdir dir</code> создаёт каталог, <code>mkdir -p a/b/c</code> — сразу всю цепочку. <code>cp src dst</code> копирует, <code>mv</code> перемещает или переименовывает, <code>rm</code> удаляет (для каталогов — <code>rm -r</code>).</p>',
                task: 'Создай каталог <code>lab</code>, скопируй туда <code>practice.txt</code>, затем переименуй копию в <code>result.txt</code>.',
                commands: ['mkdir lab', 'cp practice.txt lab/', 'mv lab/practice.txt lab/result.txt'],
                verify: (s) => {
                    const f = FS.get(s.fs, '/home/student/lab/result.txt');
                    if (!f) return 'Нужен файл /home/student/lab/result.txt — создай каталог, скопируй и переименуй.';
                    return null;
                }
            }
        ]
    },
    {
        id: 2,
        title: 'Права доступа',
        goal: 'Понять модель прав Linux, научиться читать ls -l, менять права и владельца.',
        steps: [
            {
                title: 'Как читать права',
                theory: '<p>Строка <code>-rwxr-xr-x</code> — это тип файла и три группы прав: владелец (user), группа (group), остальные (other). <code>r</code> — чтение, <code>w</code> — запись, <code>x</code> — выполнение. Каждая группа кодируется цифрами: r=4, w=2, x=1.</p><p><code>755</code> = rwx r-x r-x. <code>644</code> = rw- r-- r--.</p>',
                task: 'Посмотри подробный список домашнего каталога: <code>ls -l</code> и найди <code>backup.sh</code>.',
                commands: ['cd ~', 'ls -l'],
                verify: (s, cmd) => s.cwd === '/home/student' ? null : 'Сначала вернись домой: cd ~'
            },
            {
                title: 'Скрипт должен быть исполняемым',
                theory: '<p>Файл <code>backup.sh</code> — это скрипт, но можно ли его запустить? Только если он исполняемый. Сейчас посмотрим его права.</p><p>Если нет <code>x</code> — его можно запустить через <code>bash backup.sh</code>, но правильнее выдать право на исполнение.</p>',
                task: 'Сделай <code>backup.sh</code> исполняемым: <code>chmod +x backup.sh</code>, затем проверь <code>ls -l backup.sh</code>.',
                commands: ['chmod +x backup.sh', 'ls -l backup.sh'],
                verify: (s) => {
                    const node = FS.get(s.fs, '/home/student/backup.sh');
                    if (!node) return 'Файл не найден — вернись домой: cd ~';
                    // Право на исполнение у владельца: первая цифра 7, 6, 5 или 3.
                    if ('7531'.includes(node.mode[0])) return null;
                    return 'Выполни chmod +x backup.sh (текущие права: ' + node.mode + ')';
                }
            },
            {
                title: 'Восьмеричная запись',
                theory: '<p>Часто права задают числом: <code>chmod 644 secret.txt</code> — только владелец может писать. <code>chmod 600</code> — только владелец читает и пишет (типично для приватных ключей и .env).</p>',
                task: 'Создай файл <code>secret.txt</code> и поставь ему права <code>600</code>.',
                commands: ['touch secret.txt', 'chmod 600 secret.txt'],
                verify: (s) => {
                    const node = FS.get(s.fs, '/home/student/secret.txt');
                    if (!node) return 'Создай файл: touch secret.txt';
                    if (node.mode !== '600') return 'Права не 600. Выполни chmod 600 secret.txt (текущие: ' + node.mode + ')';
                    return null;
                }
            },
            {
                title: 'Владелец файла',
                theory: '<p><code>chown user:group файл</code> меняет владельца. В реальной системе это требует sudo. В конфиге <code>/etc/ssh/sshd_config</code> обрати внимание на <code>PasswordAuthentication no</code> — вход только по ключам.</p>',
                task: 'Прочитай конфиг SSH: <code>cat /etc/ssh/sshd_config</code>.',
                commands: ['cat /etc/ssh/sshd_config'],
                verify: (s, cmd) => cmd.includes('sshd_config') ? null : 'Выполни cat /etc/ssh/sshd_config'
            },
            {
                title: 'Итог: безопасные права',
                theory: '<p>Правило: минимум прав для работы. Секреты — 600, скрипты — 755, обычные файлы — 644. Каталог <code>/tmp</code> имеет sticky bit (1777): удалить чужой файл там нельзя.</p>',
                task: 'Проверь права каталога /tmp: <code>ls -ld /tmp</code>.',
                commands: ['ls -ld /tmp'],
                verify: (s, cmd) => (s.lastCmd || '').includes('/tmp') ? null : 'Выполни ls -ld /tmp'
            }
        ]
    },
    {
        id: 3,
        title: 'Процессы',
        goal: 'Научиться видеть запущенные процессы, понимать нагрузку и управлять процессами.',
        steps: [
            {
                title: 'Список процессов',
                theory: '<p><code>ps aux</code> — все процессы системы: пользователь, PID, %CPU, %MEM, состояние (STAT), команда. Состояния: R (работает), S (спит), D (ожидает I/O), Z (зомби).</p>',
                task: 'Выполни <code>ps aux</code> и найди процесс с высоким CPU.',
                commands: ['ps aux', 'ps aux | grep nginx'],
                verify: (s, cmd) => cmd.startsWith('ps') ? null : 'Выполни ps aux.'
            },
            {
                title: 'Поиск в выводе',
                theory: '<p>Пайп <code>|</code> передаёт вывод одной команды в другую. <code>ps aux | grep nginx</code> покажет только строки про nginx. Это базовый инструмент диагностики.</p>',
                task: 'Найди все процессы nginx через пайп: <code>ps aux | grep nginx</code>.',
                commands: ['ps aux | grep nginx'],
                verify: (s, cmd) => (cmd.includes('ps') && cmd.includes('grep')) ? null : 'Выполни ps aux | grep nginx'
            },
            {
                title: 'Живая нагрузка',
                theory: '<p><code>top</code> показывает нагрузку в реальном времени: load average — среднее число задач в очереди за 1/5/15 минут. Обрати внимание на строку <code>%wa</code> — ожидание дискового I/O.</p>',
                task: 'Запусти <code>top</code> и посмотри первые строки.',
                commands: ['top'],
                verify: (s, cmd) => cmd === 'top' ? null : 'Выполни top.'
            },
            {
                title: 'Найти пожирателя диска',
                theory: '<p>Процесс <code>dd</code> с большим CPU пишет файл на диск. Это может быть причиной заполнения <code>/tmp</code>. Найдём процесс по имени и посмотрим PID.</p>',
                task: 'Найди процесс dd: <code>ps aux | grep dd</code>.',
                commands: ['ps aux | grep dd'],
                verify: (s, cmd) => cmd.includes('grep dd') ? null : 'Выполни ps aux | grep dd'
            },
            {
                title: 'Завершение процесса',
                theory: '<p><code>kill PID</code> посылает SIGTERM — вежливая просьба завершиться. <code>kill -9 PID</code> — SIGKILL, жёстко. Сначала всегда пробуют обычный kill.</p>',
                task: 'Заверши процесс dd по PID (например, <code>kill 2311</code>).',
                commands: ['kill 2311'],
                verify: (s) => {
                    const dd = s.procs.find((p) => p.cmd.startsWith('dd'));
                    if (dd) return 'Процесс dd ещё жив (PID ' + dd.pid + '). Выполни kill ' + dd.pid;
                    return null;
                }
            }
        ]
    },
    {
        id: 4,
        title: 'Файловая система и диск',
        goal: 'Оценивать занятость диска, находить тяжёлые каталоги и распознавать типовые проблемы.',
        steps: [
            {
                title: 'Сколько места на диске',
                theory: '<p><code>df -h</code> — использование файловых систем в человекочитаемом виде. Тревожный признак: Use% выше 80–90% на <code>/</code>.</p>',
                task: 'Выполни <code>df -h</code> и найди использование корня.',
                commands: ['df -h'],
                verify: (s, cmd) => cmd.includes('df') ? null : 'Выполни df -h'
            },
            {
                title: 'Кто занял место',
                theory: '<p><code>du -sh каталог</code> — суммарный размер каталога. <code>du -sh /var/*</code> покажет, какие подкаталоги самые тяжёлые.</p>',
                task: 'Проверь размер <code>/var/log</code>: <code>du -sh /var/log</code>.',
                commands: ['du -sh /var/log'],
                verify: (s, cmd) => cmd.includes('du') ? null : 'Выполни du -sh /var/log'
            },
            {
                title: 'Где именно разрослось',
                theory: '<p>Теперь спустимся глубже: <code>du -sh /var/log/nginx</code>. Логи часто раздуваются до гигабайтов, если не настроен logrotate.</p>',
                task: 'Проверь размер <code>/var/log/nginx</code>.',
                commands: ['du -sh /var/log/nginx'],
                verify: (s, cmd) => cmd.includes('/var/log/nginx') ? null : 'Выполни du -sh /var/log/nginx'
            },
            {
                title: 'Inode',
                theory: '<p>Иногда место на диске есть, а новые файлы не создаются — закончились inode. Проверка: <code>df -i</code>. У каждого файла свой inode.</p>',
                task: 'Выполни <code>df -i</code> и посмотри использование inode.',
                commands: ['df -i'],
                verify: (s, cmd) => cmd.includes('df -i') ? null : 'Выполни df -i'
            },
            {
                title: 'Память',
                theory: '<p><code>free -h</code> — память и swap. Важна колонка <code>available</code>: она показывает, сколько реально можно выделить. Часть used — это кэш, который освободится при необходимости.</p>',
                task: 'Выполни <code>free -h</code>.',
                commands: ['free -h'],
                verify: (s, cmd) => cmd.includes('free') ? null : 'Выполни free -h'
            }
        ]
    },
    {
        id: 5,
        title: 'Логи и диагностика',
        goal: 'Научиться читать логи nginx, systemd и приложений — главный навык при разборе инцидентов.',
        steps: [
            {
                title: 'Логи nginx',
                theory: '<p>У nginx два основных лога: <code>access.log</code> (кто и что запросил, с кодом ответа) и <code>error.log</code> (ошибки). Лежат в <code>/var/log/nginx/</code>.</p>',
                task: 'Перейди в <code>/var/log/nginx</code> и посмотри список: <code>cd /var/log/nginx && ls</code>.',
                commands: ['cd /var/log/nginx', 'ls'],
                verify: (s) => s.cwd === '/var/log/nginx' ? null : 'Перейди: cd /var/log/nginx'
            },
            {
                title: 'Поиск ошибок',
                theory: '<p><code>grep ошибка файл</code> фильтрует строки. В error.log мы видели <code>Connection refused</code> — значит nginx не смог достучаться до upstream (приложения на порту 3000).</p>',
                task: 'Найди все ошибки: <code>grep error error.log</code> или <code>grep refused error.log</code>.',
                commands: ['grep refused error.log', 'grep error error.log'],
                verify: (s, cmd) => (cmd.includes('grep') && cmd.includes('error.log')) ? null : 'Выполни grep refused error.log'
            },
            {
                title: 'Последние строки',
                theory: '<p><code>tail файл</code> показывает последние 10 строк, <code>tail -n 5</code> — последние 5. Обычно смотрят именно хвост логов — там самые свежие события.</p>',
                task: 'Посмотри последние 5 строк access.log: <code>tail -n 5 access.log</code>.',
                commands: ['tail -n 5 access.log'],
                verify: (s, cmd) => cmd.includes('tail') ? null : 'Выполни tail -n 5 access.log'
            },
            {
                title: 'Сколько ошибок',
                theory: '<p>Считаем строки с ошибкой: <code>grep error error.log | wc -l</code>. <code>wc -l</code> считает строки. Пайп позволяет соединить поиск и подсчёт.</p>',
                task: 'Посчитай количество строк с "error" в error.log.',
                commands: ['grep error error.log | wc -l'],
                verify: (s, cmd) => (cmd.includes('wc')) ? null : 'Выполни grep error error.log | wc -l'
            },
            {
                title: 'Журнал systemd',
                theory: '<p><code>journalctl -u сервис</code> показывает журнал конкретного юнита. Сервис app упал — посмотрим его записи.</p>',
                task: 'Посмотри журнал сервиса app: <code>journalctl -u app</code>.',
                commands: ['journalctl -u app', 'journalctl -u app.service'],
                verify: (s, cmd) => cmd.includes('journalctl') ? null : 'Выполни journalctl -u app'
            },
            {
                title: 'Лог приложения',
                theory: '<p>В <code>/var/log/app.log</code> приложение пишет свои ошибки. Прочитай файл — важно понять цепочку: connection refused к базе → FATAL → exit 1.</p>',
                task: 'Прочитай файл: <code>cat /var/log/app.log</code>.',
                commands: ['cat /var/log/app.log'],
                verify: (s, cmd) => cmd.includes('app.log') ? null : 'Выполни cat /var/log/app.log'
            }
        ]
    },
    {
        id: 6,
        title: 'Сервисы и systemd',
        goal: 'Управлять сервисами: смотреть статус, запускать, останавливать, включать в автозагрузку.',
        steps: [
            {
                title: 'Статус сервиса',
                theory: '<p><code>systemctl status nginx</code> показывает, работает ли сервис, включён ли в автозагрузку, какие процессы и порты. Это первая команда при любой проблеме с сервисом.</p>',
                task: 'Проверь статус nginx: <code>systemctl status nginx</code>.',
                commands: ['systemctl status nginx'],
                verify: (s, cmd) => cmd.includes('systemctl status') ? null : 'Выполни systemctl status nginx'
            },
            {
                title: 'Проблемный сервис',
                theory: '<p>Сервис <code>app.service</code> — наше приложение. Он не работает (inactive). Смотри поле <code>Loaded</code>: заметь, что сервис даже не enabled — то есть после перезагрузки он не поднимется.</p>',
                task: 'Проверь статус app: <code>systemctl status app</code>.',
                commands: ['systemctl status app'],
                verify: (s, cmd) => cmd.includes('app') ? null : 'Выполни systemctl status app'
            },
            {
                title: 'Запуск сервиса',
                theory: '<p><code>systemctl start сервис</code> — запустить сейчас. <code>systemctl enable сервис</code> — добавить в автозагрузку. Обычно нужно и то, и другое.</p>',
                task: 'Запусти app и включи автозагрузку: <code>systemctl start app && systemctl enable app</code> (или двумя командами).',
                commands: ['systemctl start app', 'systemctl enable app'],
                verify: (s) => {
                    const svc = s.services['app.service'];
                    if (!svc.active) return 'Сервис ещё не запущен. Выполни: systemctl start app';
                    if (!svc.enabled) return 'Сервис не в автозагрузке. Выполни: systemctl enable app';
                    return null;
                }
            },
            {
                title: 'Перезапуск',
                theory: '<p><code>systemctl restart сервис</code> — перезапуск (стоп + старт). Используется после изменения конфигурации. Применяют аккуратно: это короткий простой.</p>',
                task: 'Перезапусти nginx: <code>systemctl restart nginx</code>.',
                commands: ['systemctl restart nginx'],
                verify: (s, cmd) => cmd.includes('restart') ? null : 'Выполни systemctl restart nginx'
            },
            {
                title: 'Упавшие юниты',
                theory: '<p><code>systemctl --failed</code> — быстрый список сломанных сервисов. Полезно при массовых проблемах после обновления.</p>',
                task: 'Покажи все упавшие сервисы.',
                commands: ['systemctl --failed', 'systemctl list-units --failed'],
                verify: (s, cmd) => cmd.includes('failed') ? null : 'Выполни systemctl --failed'
            }
        ]
    },
    {
        id: 7,
        title: 'Сети',
        goal: 'Смотреть адреса и маршруты, проверять порты и доступность сервисов.',
        steps: [
            {
                title: 'Адреса интерфейсов',
                theory: '<p><code>ip a</code> (ip addr) показывает сетевые интерфейсы и их IP. <code>lo</code> — петлевой интерфейс (127.0.0.1), <code>eth0</code> — основной. Этот сервер имеет адрес 10.0.0.11.</p>',
                task: 'Посмотри интерфейсы: <code>ip a</code>.',
                commands: ['ip a', 'ip addr'],
                verify: (s, cmd) => cmd.startsWith('ip a') || cmd.includes('ip addr') ? null : 'Выполни ip a'
            },
            {
                title: 'Маршруты',
                theory: '<p><code>ip r</code> (ip route) показывает таблицу маршрутизации. Строка <code>default via 10.0.0.1</code> — шлюз, через который уходит интернет-трафик.</p>',
                task: 'Посмотри маршруты: <code>ip r</code>.',
                commands: ['ip r', 'ip route'],
                verify: (s, cmd) => cmd.includes('ip r') ? null : 'Выполни ip r'
            },
            {
                title: 'Открытые порты',
                theory: '<p><code>ss -lntp</code> — какие порты слушают и какие процессы их держат. Это первая команда, если «сервис не отвечает»: работает ли listener вообще?</p>',
                task: 'Посмотри слушающие порты: <code>ss -lntp</code>.',
                commands: ['ss -lntp'],
                verify: (s, cmd) => cmd.includes('ss') ? null : 'Выполни ss -lntp'
            },
            {
                title: 'Доступность узла',
                theory: '<p><code>ping узел</code> проверяет ICMP-доступность. Если ping идёт, а сервис не отвечает — проблема выше: порт, firewall или само приложение.</p>',
                task: 'Проверь доступность шлюза: <code>ping 10.0.0.1</code> (или app-lab.local).',
                commands: ['ping 10.0.0.1', 'ping app-lab.local'],
                verify: (s, cmd) => cmd.startsWith('ping') ? null : 'Выполни ping 10.0.0.1'
            },
            {
                title: 'Проверка HTTP',
                theory: '<p><code>curl URL</code> — универсальная проверка веб-сервиса. <code>curl -i</code> покажет заголовки ответа, включая код. Если видишь 502 — значит до приложения не достучались.</p>',
                task: 'Проверь сайт: <code>curl http://app-lab.local</code> (или curl -i).',
                commands: ['curl http://app-lab.local', 'curl -i http://app-lab.local'],
                verify: (s, cmd) => cmd.startsWith('curl') ? null : 'Выполни curl http://app-lab.local'
            },
            {
                title: 'DNS',
                theory: '<p><code>dig имя</code> — запрос к DNS. Показывает, какой IP соответствует имени. Если имя не резолвится — сервисы будут падать с ошибками соединения.</p>',
                task: 'Разреши имя: <code>dig app-lab.local</code>.',
                commands: ['dig app-lab.local'],
                verify: (s, cmd) => cmd.includes('dig') ? null : 'Выполни dig app-lab.local'
            }
        ]
    },
    {
        id: 8,
        title: 'Docker',
        goal: 'Смотреть контейнеры, читать логи, перезапускать и понимать связь с nginx.',
        steps: [
            {
                title: 'Список контейнеров',
                theory: '<p><code>docker ps</code> — запущенные контейнеры, <code>docker ps -a</code> — все, включая остановленные. Есть остановленный <code>web-old</code> и рабочий <code>app-lab</code>.</p>',
                task: 'Посмотри все контейнеры: <code>docker ps -a</code>.',
                commands: ['docker ps -a'],
                verify: (s, cmd) => cmd.includes('docker ps') ? null : 'Выполни docker ps -a'
            },
            {
                title: 'Логи контейнера',
                theory: '<p><code>docker logs контейнер</code> — вывод процесса внутри. В логах кубика многие ошибки видны сразу: таймауты, рестарты, падения.</p>',
                task: 'Посмотри логи <code>app-lab</code>: <code>docker logs app-lab</code>.',
                commands: ['docker logs app-lab'],
                verify: (s, cmd) => cmd.includes('docker logs') ? null : 'Выполни docker logs app-lab'
            },
            {
                title: 'Образы',
                theory: '<p><code>docker images</code> — список образов с тегами и размерами. Полезно видеть, какие версии приложений задеплоены.</p>',
                task: 'Посмотри образы: <code>docker images</code>.',
                commands: ['docker images'],
                verify: (s, cmd) => cmd.includes('images') ? null : 'Выполни docker images'
            },
            {
                title: 'Детали контейнера',
                theory: '<p><code>docker inspect имя</code> — подробная JSON-информация: состояние, образ, монтирования. Часто смотрят <code>State</code> и <code>Config</code>.</p>',
                task: 'Посмотри детали <code>app-lab</code>: <code>docker inspect app-lab</code>.',
                commands: ['docker inspect app-lab'],
                verify: (s, cmd) => cmd.includes('inspect') ? null : 'Выполни docker inspect app-lab'
            },
            {
                title: 'Перезапуск через compose',
                theory: '<p>Стек обычно поднимают через <code>docker compose</code> из каталога проекта (<code>/opt/app</code>). Но у нас app уже работает. Посмотрим состояние стека: <code>docker compose ps</code>.</p>',
                task: 'Перейди в /opt/app и выполни <code>docker compose ps</code>.',
                commands: ['cd /opt/app', 'docker compose ps'],
                verify: (s, cmd) => (cmd.includes('compose ps') || s.cwd === '/opt/app') ? null : 'Перейди в /opt/app и выполни docker compose ps'
            },
            {
                title: 'Проверка после правки',
                theory: '<p>Помнишь статус <code>web-old</code>? Пока он остановлен, а nginx завязан на <code>app-lab</code>. Убедимся, что сервис отвечает.</p>',
                task: 'Проверь ответ приложения через curl (если ещё не делал) и запиши в файл <code>~/docker-report.txt</code> количество запущенных контейнеров.',
                commands: ['curl -i http://app-lab.local', 'docker ps | wc -l', 'echo "2" > ~/docker-report.txt'],
                verify: (s) => {
                    const node = FS.get(s.fs, '/home/student/docker-report.txt');
                    if (!node || !node.content.trim()) return 'Создай ~/docker-report.txt и запиши число запущенных контейнеров: docker ps | wc -l, затем echo "число" > ~/docker-report.txt';
                    return null;
                }
            }
        ]
    },
    {
        id: 9,
        title: 'Разбор инцидента «сайт не работает»',
        goal: 'Пройти полный цикл диагностики как в реальной работе: от жалобы до починки и проверки.',
        steps: [
            {
                title: 'Жалоба',
                theory: '<p>Пользователь пишет: «Сайт app-lab.local не открывается, отдаёт 502». Твоя задача — найти причину. Действуем по схеме: симптом → проверка сервисов → логи → первопричина → фикс → проверка.</p>',
                task: 'Начни с симптома: <code>curl -i http://app-lab.local</code> и посмотри код ответа.',
                commands: ['curl -i http://app-lab.local'],
                verify: (s, cmd) => cmd.includes('curl') ? null : 'Выполни curl -i http://app-lab.local'
            },
            {
                title: 'Nginx работает?',
                theory: '<p>502 означает, что nginx жив, но не достучался до upstream. Проверим nginx первым делом.</p>',
                task: 'Проверь: <code>systemctl status nginx</code>.',
                commands: ['systemctl status nginx'],
                verify: (s, cmd) => cmd.includes('systemctl status nginx') ? null : 'Выполни systemctl status nginx'
            },
            {
                title: 'Кто держит порт 3000',
                theory: '<p>Nginx проксирует на 127.0.0.1:3000. Проверим, слушает ли кто-то этот порт.</p>',
                task: 'Выполни <code>ss -lntp</code> и найди порт 3000.',
                commands: ['ss -lntp'],
                verify: (s, cmd) => cmd.includes('ss') ? null : 'Выполни ss -lntp и найди строку с портом 3000'
            },
            {
                title: 'Логи виновника',
                theory: '<p>Порт есть (docker-proxy), значит контейнер запущен. Но в его логах могут быть ошибки. Смотрим логи app-lab.</p>',
                task: 'Посмотри <code>docker logs app-lab</code> и найди причину недоступности.',
                commands: ['docker logs app-lab'],
                verify: (s, cmd) => cmd.includes('docker logs') ? null : 'Выполни docker logs app-lab'
            },
            {
                title: 'Первопричина в error.log',
                theory: '<p>Подтвердим гипотезу по логу nginx: <code>connect() failed (111: Connection refused) while connecting to upstream</code> — подтверждение, что upstream отказывал. А в app.log — FATAL по базе данных. Приложение падает, потому что не смогло подключиться к PostgreSQL.</p>',
                task: 'Посмотри error.log: <code>cat /var/log/nginx/error.log</code> или <code>tail -n 5 /var/log/nginx/error.log</code>.',
                commands: ['cat /var/log/nginx/error.log', 'tail -n 5 /var/log/nginx/error.log'],
                verify: (s, cmd) => cmd.includes('error.log') ? null : 'Прочитай /var/log/nginx/error.log'
            },
            {
                title: 'Фикс: поднять базу',
                theory: '<p>Причина: PostgreSQL не отвечал, приложение упало. Восстанавливаем: поднимаем контейнер postgres-lab, затем запускаем app. В реальности ещё проверили бы healthcheck.</p>',
                task: 'Запусти контейнеры: <code>docker start postgres-lab</code>, затем <code>docker compose up -d</code> в /opt/app (или docker start app-lab).',
                commands: ['docker start postgres-lab', 'cd /opt/app', 'docker compose up -d'],
                verify: (s) => {
                    const pg = s.containers.find((c) => c.name === 'postgres-lab');
                    const app = s.containers.find((c) => c.name === 'app-lab');
                    if (!pg || !pg.status.startsWith('Up')) return 'PostgreSQL не запущен. Выполни: docker start postgres-lab';
                    if (!app || !app.status.startsWith('Up')) return 'Приложение не запущено. Выполни: docker start app-lab или docker compose up -d в /opt/app';
                    return null;
                }
            },
            {
                title: 'Проверка восстановления',
                theory: '<p>Инцидент закрыт только после проверки. Убедимся, что сайт снова отвечает 200.</p>',
                task: 'Финальная проверка: <code>curl -i http://app-lab.local</code> — должен быть HTTP 200.',
                commands: ['curl -i http://app-lab.local'],
                verify: (s, cmd, outLines) => {
                    if (!cmd.includes('curl')) return 'Выполни проверку: curl -i http://app-lab.local';
                    const txt = (s.lastOut || []).join(' ');
                    if (txt.includes('502')) return 'Всё ещё 502 — проверь, запущены ли postgres-lab и app-lab (docker ps).';
                    return null;
                }
            }
        ]
    },
    {
        id: 10,
        title: 'Экзамен: сценарии без подсказок',
        goal: 'Проверить себя: задачи в свободной форме, как на работе. Подсказки минимальны.',
        steps: [
            {
                title: 'Задача 1: чистое место на диске',
                theory: '<p>Корень заполнен на 82%, и больше всего места занимают логи nginx. Приведи размер /var/log/nginx к разумному: «почистить» логи через перенаправление в пустое (в реальности — logrotate).</p><p>Подсказка: <code>echo "" > файл</code> очищает файл, не удаляя его (приложение продолжит писать).</p>',
                task: 'Уменьши access.log до пустого файла (не удаляй его).',
                commands: ['echo "" > /var/log/nginx/access.log'],
                verify: (s) => {
                    const node = FS.get(s.fs, '/var/log/nginx/access.log');
                    if (!node) return 'Файл удалён — так нельзя: приложение потеряет дескриптор. Восстанови и очисти через echo "".';
                    if ((node.content || '').trim().length > 0) return 'Лог всё ещё не пуст. Выполни: echo "" > /var/log/nginx/access.log';
                    return null;
                }
            },
            {
                title: 'Задача 2: приберись в домашнем каталоге',
                theory: '<p>В домашнем каталоге есть учебный мусор: каталог <code>lab</code> и файл <code>practice.txt</code>. Нужно удалить их, но сохранить <code>notes.txt</code>.</p>',
                task: 'Удали каталог lab и файл practice.txt.',
                commands: ['rm -r lab', 'rm practice.txt'],
                verify: (s) => {
                    if (FS.get(s.fs, '/home/student/lab')) return 'Каталог lab ещё существует: rm -r lab';
                    if (FS.get(s.fs, '/home/student/practice.txt')) return 'Файл practice.txt ещё существует: rm practice.txt';
                    if (!FS.get(s.fs, '/home/student/notes.txt')) return 'Ты удалил notes.txt — этого делать было нельзя! Сбрось машину, если нужен порядок.';
                    return null;
                }
            },
            {
                title: 'Задача 3: найти источник записей',
                theory: '<p>Кто-то стучится в SSH перебором паролей. Нужно найти доказательства в <code>/var/log/auth.log</code>.</p>',
                task: 'Найди в auth.log строки с <code>Failed password</code> (например, через grep).',
                commands: ['grep "Failed password" /var/log/auth.log'],
                verify: (s, cmd) => (cmd.includes('grep') && cmd.includes('auth.log')) ? null : 'Выполни grep "Failed password" /var/log/auth.log'
            },
            {
                title: 'Задача 4: заявка от разработчика',
                theory: '<p>Разработчик просит подтвердить, что релиз 0.1.0 приложения действительно развёрнут. Проверь образы.</p>',
                task: 'Проверь, что образ <code>junior-infra-lab-app:0.1.0</code> есть в списке.',
                commands: ['docker images'],
                verify: (s, cmd, out) => {
                    if (!cmd.includes('images')) return 'Выполни docker images';
                    return null;
                }
            },
            {
                title: 'Задача 5: финальный отчёт',
                theory: '<p>Последнее: сводка по системе для тимлида. Собери короткий отчёт в файл <code>~/report.txt</code>: версия ОС и uptime.</p>',
                task: 'Запиши в <code>~/report.txt</code> строку с uptime: <code>uptime > ~/report.txt</code>.',
                commands: ['uptime > ~/report.txt', 'uname -a >> ~/report.txt'],
                verify: (s) => {
                    const node = FS.get(s.fs, '/home/student/report.txt');
                    if (!node || !node.content.trim()) return 'Создай отчёт: uptime > ~/report.txt';
                    return null;
                }
            }
        ]
    }
];
