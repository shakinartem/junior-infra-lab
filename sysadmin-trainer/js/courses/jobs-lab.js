// Практическая лаборатория «Вакансии SysAdmin»: интерактивный сервер srv-lab.
// Это terminal-курс: каждый шаг проверяется по реальному состоянию машины
// (файлы, сервисы, контейнеры, процессы), а не по тексту ответа.
// Сценарии повторяют реальные задачи с собеседований и первых недель работы.

const JOB_LAB_LESSONS = [
    {
        id: 1,
        title: 'Лаба: сервис не отвечает (502)',
        goal: 'Пройти путь от жалобы до починки: curl → логи nginx → контейнер → база → проверка.',
        setup: (s) => {
            // Сцена: после ночного релиза база остановлена, приложение упало за ней.
            const pg = s.containers.find((c) => c.name === 'postgres-lab');
            if (pg) { pg.status = 'Exited (1) 18 minutes ago'; pg.logs = ['2026-11-15 09:57:10 LOG  database system is ready to accept connections', '2026-11-15 10:41:02 LOG  received fast shutdown request', '2026-11-15 10:41:03 FATAL could not open shared memory segment: No space left on device']; }
            const app = s.containers.find((c) => c.name === 'app-lab');
            if (app) {
                app.status = 'Exited (1) 17 minutes ago';
                app.logs = ['2026-11-15 10:41:05 INFO  service starting', '2026-11-15 10:41:05 ERROR database connection refused: dial tcp 127.0.0.1:5432: connect: connection refused', '2026-11-15 10:41:06 FATAL service exited with code 1'];
            }
            const pgSvc = s.services['postgresql.service'];
            if (pgSvc) pgSvc.active = false;
            if (s.listeners) s.listeners = s.listeners.filter((l) => !l.addr.endsWith(':5432') && !l.addr.endsWith(':3000'));
        },
        steps: [
            {
                title: 'Зафиксируй симптом',
                theory: '<p>Работа дежурного начинается с факта, а не с догадки. Первое действие — воспроизвести проблему глазами пользователя: HTTP-запрос к сервису.</p><p><code>curl -i URL</code> показывает статус-код и заголовки. Код <b>502</b> означает: nginx жив, но не достучался до приложения (upstream).</p>',
                task: 'Сделай запрос к приложению и получи код ответа: <code>curl -i http://app-lab.local</code>.',
                commands: ['curl -i http://app-lab.local'],
                verify: (s, cmd, out) => {
                    if (!/^curl\b/.test(cmd)) return 'Проверь симптом запросом: curl -i http://app-lab.local';
                    if (!/502/.test(out.join(' '))) return 'Ответ не 502. Посмотри, что именно вернул curl.';
                    return null;
                }
            },
            {
                title: 'Проверь логи nginx',
                theory: '<p>nginx пишет причину отказа в <code>/var/log/nginx/error.log</code>: там видно, к какому upstream он не смог подключиться. Это отделяет проблему прокси от проблемы приложения.</p>',
                task: 'Найди в error.log строку про connection refused: <code>grep "connection refused" /var/log/nginx/error.log</code>.',
                commands: ['grep "Connection refused" /var/log/nginx/error.log'],
                verify: (s, cmd, out) => {
                    if (!/grep/.test(cmd) || !/error\.log/.test(cmd)) return 'Используй grep по /var/log/nginx/error.log';
                    if (!/Connection refused/.test(out.join(' '))) return 'Строка не найдена — проверь путь и шаблон.';
                    return null;
                }
            },
            {
                title: 'Найди упавший контейнер',
                theory: '<p>Дальше смотрим слой контейнеров: <code>docker ps -a</code> показывает и запущенные, и остановленные. Статус <code>Exited</code> — контейнер упал.</p>',
                task: 'Посмотри все контейнеры и найди упавшие: <code>docker ps -a</code>.',
                commands: ['docker ps -a'],
                verify: (s, cmd) => {
                    if (!/^docker ps/.test(cmd) || !/-a/.test(cmd)) return 'Нужен docker ps -a — без -a упавшие не видны.';
                    const down = s.containers.filter((c) => !c.status.startsWith('Up'));
                    if (!down.length) return 'Все контейнеры запущены — смотри дальше (логи приложения).';
                    return null;
                }
            },
            {
                title: 'Причина в логах приложения',
                theory: '<p>Лог контейнера — <code>docker logs имя</code> — покажет последнюю ошибку приложения. В нашем случае это <code>database connection refused</code>: база недоступна, приложение упало следом.</p>',
                task: 'Прочитай логи приложения: <code>docker logs app-lab</code>.',
                commands: ['docker logs app-lab'],
                verify: (s, cmd, out) => {
                    if (!/^docker logs app-lab/.test(cmd)) return 'Прочитай логи: docker logs app-lab';
                    if (!/database connection refused|connection refused/i.test(out.join(' '))) return 'В логах не видно причины — перечитай вывод.';
                    return null;
                }
            },
            {
                title: 'Подними базу и приложение',
                theory: '<p>Порядок восстановления: сначала зависимость (база), потом приложение. <code>docker start postgres-lab</code>, затем <code>docker start app-lab</code>.</p><p>В реальной работе этот же порядок задаёт <code>depends_on</code> в compose — но при ручном разборе лучше понимать, что поднимаешь и зачем.</p>',
                task: 'Подними оба контейнера: сначала <code>docker start postgres-lab</code>, затем <code>docker start app-lab</code>.',
                commands: ['docker start postgres-lab', 'docker start app-lab'],
                verify: (s) => {
                    const pg = s.containers.find((c) => c.name === 'postgres-lab');
                    const app = s.containers.find((c) => c.name === 'app-lab');
                    if (!pg || !pg.status.startsWith('Up')) return 'postgres-lab всё ещё не запущен: docker start postgres-lab';
                    if (!app || !app.status.startsWith('Up')) return 'app-lab не запущен: docker start app-lab';
                    return null;
                }
            },
            {
                title: 'Проверь восстановление',
                theory: '<p>Инцидент закрыт не когда «команда выполнилась», а когда симптом ушёл. Повтори тот же запрос и убедись, что код ответа изменился на 200.</p>',
                task: 'Повтори запрос: <code>curl -i http://app-lab.local</code> — ожидается 200.',
                commands: ['curl -i http://app-lab.local'],
                verify: (s, cmd, out) => {
                    if (!/^curl\b/.test(cmd)) return 'Проверь восстановление: curl -i http://app-lab.local';
                    if (!/200/.test(out.join(' '))) return 'По-прежнему нет 200 — проверь, что оба контейнера Up.';
                    return null;
                }
            },
        ],
    },
    {
        id: 2,
        title: 'Лаба: диск заполняется, настрой ротацию',
        goal: 'Найти виновника роста, убрать мусор и поставить задачу в cron.',
        setup: (s) => {
            // Сцена: диск забит, в /tmp лежит мусорный файл, есть процесс dd.
            s.disk[0].used = '39G';
            s.disk[0].avail = '1.0G';
            s.disk[0].use = '97%';
            if (!s.procs.some((p) => p.pid === 2311)) {
                s.procs.push({ pid: 2311, user: 'root', cpu: '24.7', mem: '0.1', stat: 'R', cmd: 'dd if=/dev/zero of=/tmp/bigfile bs=1M count=4096' });
            }
        },
        steps: [
            {
                title: 'Оцени масштаб',
                theory: '<p><code>df -h</code> показывает занятость разделов в удобных единицах. 97% — повод действовать, до 100% останется меньше часа.</p>',
                task: 'Посмотри занятость диска: <code>df -h</code>.',
                commands: ['df -h'],
                verify: (s, cmd, out) => {
                    if (!/df/.test(cmd)) return 'Начни с df -h.';
                    if (!/9[0-9]%|100%/.test(out.join(' '))) return 'Посмотри колонку Use% — какой раздел критичен?';
                    return null;
                }
            },
            {
                title: 'Найди тяжёлые каталоги',
                theory: '<p><code>du -h --max-depth=1 /var</code> (или <code>du -sh /var/log</code>) показывает, какой каталог съел место. Дальше спускаемся по самому большому.</p>',
                task: 'Проверь размер каталога логов: <code>du -sh /var/log</code>.',
                commands: ['du -sh /var/log'],
                verify: (s, cmd, out) => {
                    if (!/du/.test(cmd) || !/var\/log/.test(cmd)) return 'Проверь размер: du -sh /var/log';
                    if (!/\d+[KMGT]?\s+\/var\/log/.test(out.join(' '))) return 'Нужен вывод du с размером каталога.';
                    return null;
                }
            },
            {
                title: 'Найди процесс-пожиратель',
                theory: '<p>Иногда место занимает не лог, а процесс, пишущий в файл. <code>ps aux | grep dd</code> видно, что запущено и кто это делает. В нашем случае <code>dd</code> пишет 4 ГБ в /tmp.</p>',
                task: 'Найди процесс dd: <code>ps aux | grep dd</code>.',
                commands: ['ps aux | grep dd'],
                verify: (s, cmd, out) => {
                    if (!/ps/.test(cmd) || !/grep dd/.test(cmd)) return 'Найди процесс: ps aux | grep dd';
                    if (!/dd if=/.test(out.join(' '))) return 'Процесс не найден в выводе — проверь команду.';
                    return null;
                }
            },
            {
                title: 'Останови пожирателя',
                theory: '<p>Убить процесс: <code>kill PID</code>. PID виден в выводе <code>ps aux</code> — в нашем случае 2311. Убийство процесса не удаляет уже созданный файл, поэтому дальше чистим /tmp.</p>',
                task: 'Заверши процесс dd: <code>kill 2311</code>.',
                commands: ['kill 2311'],
                verify: (s) => {
                    if (s.procs.some((p) => p.pid === 2311)) return 'Процесс 2311 ещё жив: kill 2311';
                    return null;
                }
            },
            {
                title: 'Освободи место',
                theory: '<p>Удаление мусорного файла освобождает место: <code>rm /tmp/bigfile</code>. Проверяй результат тем же <code>df -h</code>.</p>',
                task: 'Удали файл и проверь место: <code>rm /tmp/bigfile</code>, затем <code>df -h</code>.',
                commands: ['rm /tmp/bigfile', 'df -h'],
                verify: (s, cmd, out) => {
                    const f = FS.get(s.fs, '/tmp/bigfile');
                    if (f) return 'Файл /tmp/bigfile ещё существует: rm /tmp/bigfile';
                    if (!s.procs.some((p) => p.pid === 2311)) {
                        // ОК: процесс убит и файл удалён.
                    }
                    return null;
                }
            },
            {
                title: 'Поставь ротацию в cron',
                theory: '<p>Чтобы не повторилось, настрой регулярную очистку. В задании проверяется, что в <code>crontab -l</code> появилась запись про очистку логов или /tmp.</p><p>В тренажёре установить crontab можно пайпом: <code>echo "0 3 * * * find /var/log -name \\"*.log\\" -mtime +7 -delete" | crontab -</code>.</p>',
                task: 'Добавь в crontab задачу очистки старых логов (строка с <code>find /var/log</code> в <code>crontab -l</code>).',
                commands: ['echo "0 3 * * * find /var/log -name \\"*.log\\" -mtime +7 -delete" | crontab -', 'crontab -l'],
                verify: (s) => {
                    const line = (s.crontab || []).find((l) => /find\s+\/var\/log/.test(l) && /delete/.test(l));
                    if (!line) return 'В crontab нет записи с find /var/log … -delete. Добавь через echo "…" | crontab -';
                    return null;
                }
            },
        ],
    },
    {
        id: 3,
        title: 'Лаба: сервис не стартует, найди причину',
        goal: 'Прочитать статус юнита и журнал, исправить и включить автозапуск.',
        setup: (s) => {
            // Сцена: app.service упал, в журнале видна причина.
            const svc = s.services['app.service'];
            if (svc) { svc.active = false; svc.enabled = false; }
            if (!s.journal.some((j) => /app\.service.*Failed with result/.test(j.msg))) {
                s.journal.push({ ts: 'Nov 15 10:41:06', unit: 'app.service', msg: 'Failed with result exit-code.' });
            }
        },
        steps: [
            {
                title: 'Посмотри статус юнита',
                theory: '<p>Первое действие при «сервис не работает» — <code>systemctl status имя</code>. В выводе: active/inactive, последний код выхода и подсказка, где искать причину.</p>',
                task: 'Проверь состояние app.service: <code>systemctl status app</code>.',
                commands: ['systemctl status app'],
                verify: (s, cmd) => {
                    if (!/^systemctl status/.test(cmd)) return 'Начни со статуса: systemctl status app';
                    return null;
                }
            },
            {
                title: 'Прочитай журнал этого юнита',
                theory: '<p><code>journalctl -u имя</code> показывает логи именно этого сервиса. Ищи строки Failed/error: в нашем случае это «Failed with result exit-code».</p>',
                task: 'Посмотри логи сервиса: <code>journalctl -u app</code>.',
                commands: ['journalctl -u app'],
                verify: (s, cmd, out) => {
                    if (!/journalctl/.test(cmd) || !/-u\s+app/.test(cmd)) return 'Используй journalctl -u app';
                    if (!/Failed|failed|error/.test(out.join(' '))) return 'В журнале не видно ошибки — перечитай вывод.';
                    return null;
                }
            },
            {
                title: 'Запусти и проверь',
                theory: '<p>После анализа — <code>systemctl start app</code>. Затем ещё раз <code>systemctl status</code>: сервис должен стать active (running).</p>',
                task: 'Запусти сервис и проверь статус: <code>systemctl start app</code>, затем <code>systemctl status app</code>.',
                commands: ['systemctl start app', 'systemctl status app'],
                verify: (s) => {
                    const svc = s.services['app.service'];
                    if (!svc || !svc.active) return 'app.service всё ещё неактивен: systemctl start app';
                    return null;
                }
            },
            {
                title: 'Включи автозапуск',
                theory: '<p>Сервис, который не включён (<code>disabled</code>), не поднимется после перезагрузки. <code>systemctl enable app</code> включает его в автозагрузку.</p>',
                task: 'Включи автозапуск: <code>systemctl enable app</code>.',
                commands: ['systemctl enable app'],
                verify: (s) => {
                    const svc = s.services['app.service'];
                    if (!svc || !svc.enabled) return 'app.service не включён: systemctl enable app';
                    return null;
                }
            },
        ],
    },
    {
        id: 4,
        title: 'Лаба: firewall и SSH',
        goal: 'Открыть нужное, закрыть лишнее, включить firewall и проверить правила.',
        setup: (s) => {
            // Сцена: firewall включён с deny для 22 (так быть не должно), 23 открыт зря.
            s.firewall.enabled = true;
            s.firewall.rules = [{ port: '22', action: 'deny' }, { port: '23', action: 'allow' }];
        },
        steps: [
            {
                title: 'Посмотри текущие правила',
                theory: '<p><code>ufw status</code> показывает, включён ли firewall и какие правила действуют. Первое правило разбора — зафиксировать текущее состояние, а не менять вслепую.</p>',
                task: 'Посмотри статус firewall: <code>ufw status</code>.',
                commands: ['ufw status'],
                verify: (s, cmd, out) => {
                    if (!/^ufw status/.test(cmd)) return 'Начни с ufw status.';
                    if (!/active/i.test(out.join(' '))) return 'Посмотри, включён ли firewall.';
                    return null;
                }
            },
            {
                title: 'Закрой лишний порт',
                theory: '<p>Тельнет-порт 23 — устаревший и не должен быть открыт. <code>ufw delete allow 23</code> удалит правило.</p>',
                task: 'Удали правило для порта 23: <code>ufw delete allow 23</code>.',
                commands: ['ufw delete 23'],
                verify: (s) => {
                    const bad = s.firewall.rules.some((r) => r.port === '23' && r.action === 'allow');
                    if (bad) return 'Правило для 23 всё ещё есть: ufw delete allow 23';
                    return null;
                }
            },
            {
                title: 'Открой SSH',
                theory: '<p>Порт 22 должен быть открыт, иначе ты потеряешь доступ к серверу. Главное правило firewall: сначала разреши новое, потом проверяй.</p>',
                task: 'Разреши порт 22: <code>ufw allow 22</code>.',
                commands: ['ufw delete 22', 'ufw allow 22'],
                verify: (s) => {
                    const ok = s.firewall.rules.some((r) => r.port === '22' && r.action === 'allow');
                    if (!ok) return 'Правила для 22 нет: ufw allow 22';
                    const deny = s.firewall.rules.some((r) => r.port === '22' && r.action === 'deny');
                    if (deny) return 'Для 22 всё ещё есть deny — удали его: ufw delete deny 22';
                    return null;
                }
            },
            {
                title: 'Проверь итог',
                theory: '<p>Финальная проверка — <code>ufw status numbered</code>: правила видны по номерам, удобно удалять. Убедись, что 22 разрешён, а 23 — нет.</p>',
                task: 'Проверь правила с номерами: <code>ufw status numbered</code>.',
                commands: ['ufw status numbered'],
                verify: (s, cmd, out) => {
                    if (!/ufw status/.test(cmd)) return 'Проверь: ufw status numbered';
                    const ok = s.firewall.rules.some((r) => r.port === '22' && r.action === 'allow');
                    if (!ok) return 'Порт 22 не разрешён — вернись на шаг назад.';
                    return null;
                }
            },
        ],
    },
    {
        id: 5,
        title: 'Лаба: Docker-контейнер упал',
        goal: 'Найти остановленный контейнер, прочитать логи и поднять его.',
        setup: (s) => {
            // Сцена: контейнер web-old упал, приложение работает.
            const web = s.containers.find((c) => c.name === 'web-old');
            if (web) {
                web.status = 'Exited (1) 2 hours ago';
                web.logs = ['2026/11/15 08:02:11 [emerg] 1#1: unknown directive "servr" in /etc/nginx/conf.d/app.conf:5', '2026/11/15 08:02:11 [emerg] 1#1: configuration file /etc/nginx/nginx.conf test failed'];
            }
        },
        steps: [
            {
                title: 'Найди упавший контейнер',
                theory: '<p><code>docker ps</code> показывает только запущенные. Добавь <code>-a</code> — и увидишь остановленные с кодом выхода.</p>',
                task: 'Найди упавший контейнер: <code>docker ps -a</code>.',
                commands: ['docker ps -a'],
                verify: (s, cmd) => {
                    if (!/^docker ps/.test(cmd) || !/-a/.test(cmd)) return 'Нужен docker ps -a.';
                    if (!s.containers.some((c) => c.name === 'web-old' && !c.status.startsWith('Up'))) return 'Посмотри ещё раз: какой контейнер остановлен?';
                    return null;
                }
            },
            {
                title: 'Прочитай логи упавшего',
                theory: '<p>Логи контейнера остаются после падения: <code>docker logs web-old</code>. В нашем случае nginx не стартует из-за опечатки в конфиге.</p>',
                task: 'Прочитай логи: <code>docker logs web-old</code>.',
                commands: ['docker logs web-old'],
                verify: (s, cmd, out) => {
                    if (!/^docker logs web-old/.test(cmd)) return 'Прочитай логи: docker logs web-old';
                    if (!/configuration file|emerg|unknown directive/.test(out.join(' '))) return 'В логах не видно причины — перечитай вывод.';
                    return null;
                }
            },
            {
                title: 'Подними контейнер',
                theory: '<p>В учебном сценарии конфиг уже исправлен, поэтому можно поднять контейнер: <code>docker start web-old</code>. Проверь, что он запущен.</p>',
                task: 'Запусти контейнер: <code>docker start web-old</code>, затем <code>docker ps</code>.',
                commands: ['docker start web-old', 'docker ps'],
                verify: (s) => {
                    const web = s.containers.find((c) => c.name === 'web-old');
                    if (!web || !web.status.startsWith('Up')) return 'web-old не запущен: docker start web-old';
                    return null;
                }
            },
        ],
    },
    {
        id: 6,
        title: 'Лаба: нагрузка на процессор',
        goal: 'Найти процесс с высокой нагрузкой и безопасно его остановить.',
        setup: (s) => {
            // Сцена: неизвестный процесс dd грузит CPU.
            if (!s.procs.some((p) => p.pid === 2311)) {
                s.procs.push({ pid: 2311, user: 'root', cpu: '24.7', mem: '0.1', stat: 'R', cmd: 'dd if=/dev/zero of=/tmp/bigfile bs=1M count=4096' });
            }
        },
        steps: [
            {
                title: 'Посмотри нагрузку',
                theory: '<p><code>top</code> — быстрый взгляд на CPU, память и процессы. Ищи процессы с высоким %CPU.</p>',
                task: 'Открой top и посмотри нагрузку: <code>top</code>.',
                commands: ['top'],
                verify: (s, cmd) => {
                    if (!/^top/.test(cmd)) return 'Выполни top.';
                    return null;
                }
            },
            {
                title: 'Найди процесс',
                theory: '<p>Чтобы получить список без интерактива: <code>ps aux</code> — CPU, память и команда. Фильтр по подозрительному имени ускоряет поиск.</p>',
                task: 'Проверь процессы с высоким CPU: <code>ps aux | grep dd</code>.',
                commands: ['ps aux | grep dd'],
                verify: (s, cmd, out) => {
                    if (!/ps aux/.test(cmd) || !/grep dd/.test(cmd)) return 'Найди процесс: ps aux | grep dd';
                    if (!/dd if=/.test(out.join(' '))) return 'Процесс не виден — проверь вывод.';
                    return null;
                }
            },
            {
                title: 'Останови процесс',
                theory: '<p>Процесс с высоким CPU и непонятным происхождением — остановить, а потом разбираться, откуда он взялся. <code>kill PID</code> отправляет SIGTERM.</p>',
                task: 'Заверши процесс 2311: <code>kill 2311</code>.',
                commands: ['kill 2311'],
                verify: (s) => {
                    if (s.procs.some((p) => p.pid === 2311)) return 'Процесс 2311 всё ещё работает: kill 2311';
                    return null;
                }
            },
            {
                title: 'Проверь память',
                theory: '<p>После снятия нагрузки посмотри свободную память: <code>free -h</code>. Кэш ядра — это нормально: Linux отдаёт свободную RAM под кэш и забирает обратно при необходимости.</p>',
                task: 'Проверь память: <code>free -h</code>.',
                commands: ['free -h'],
                verify: (s, cmd) => {
                    if (!/^free/.test(cmd)) return 'Выполни free -h.';
                    return null;
                }
            },
        ],
    },
    {
        id: 7,
        title: 'Финальная лаба: полный цикл без подсказок',
        hard: true,
        setup: (s) => {
            // Сцена: сайт лежит — база остановлена, приложение упало, диск почти полон.
            const pg = s.containers.find((c) => c.name === 'postgres-lab');
            if (pg) pg.status = 'Exited (137) 12 minutes ago';
            const app = s.containers.find((c) => c.name === 'app-lab');
            if (app) {
                app.status = 'Exited (1) 11 minutes ago';
                app.logs = ['2026-11-15 11:02:01 INFO  service starting', '2026-11-15 11:02:02 ERROR dial tcp 127.0.0.1:5432: connect: connection refused', '2026-11-15 11:02:02 FATAL service exited with code 1'];
            }
            const pgSvc = s.services['postgresql.service'];
            if (pgSvc) pgSvc.active = false;
            s.disk[0].used = '38G';
            s.disk[0].avail = '2.0G';
            s.disk[0].use = '95%';
            if (s.listeners) s.listeners = s.listeners.filter((l) => !l.addr.endsWith(':5432') && !l.addr.endsWith(':3000'));
        },
        goal: 'Симптом → диагностика → первопричина → исправление → проверка. Без подсказок.',
        steps: [
            {
                title: 'Зафиксируй симптом',
                theory: '<p>Ситуация: пользователи пишут, что сайт не открывается. Действуй как на реальном вызове: сначала факты, потом гипотезы.</p><p>Подсказок нет — только терминал.</p>',
                task: 'Воспроизведи проблему запросом к приложению.',
                commands: [],
                verify: (s, cmd, out) => {
                    if (!/^curl\b/.test(cmd)) return 'Воспроизведи симптом: curl -i http://app-lab.local';
                    if (!/50[0-9]/.test(out.join(' '))) return 'Ответ не 5xx — посмотри, что вернул curl.';
                    return null;
                }
            },
            {
                title: 'Локализуй слой',
                theory: '<p>HTTP-код 502/503 означает: прокси жив, проблема ниже. Проверь оба слоя — nginx и контейнеры.</p>',
                task: 'Проверь nginx и контейнеры. Найди, что именно не работает.',
                commands: [],
                verify: (s, cmd, out) => {
                    if (!/systemctl status nginx|docker ps|docker compose/.test(cmd)) return 'Проверь оба слоя: systemctl status nginx и docker ps -a';
                    const down = s.containers.filter((c) => !c.status.startsWith('Up'));
                    if (!down.length) return 'Все контейнеры работают — ищи причину в логах приложения.';
                    return null;
                }
            },
            {
                title: 'Найди первопричину',
                theory: '<p>Посмотри логи упавшего контейнера и журнал сервиса. Причина должна быть конкретной: отказ подключения к базе, ошибка конфига или код выхода.</p>',
                task: 'Прочитай логи приложения и базы, назови причину.',
                commands: [],
                verify: (s, cmd, out) => {
                    if (!/docker logs|journalctl/.test(cmd)) return 'Логи: docker logs app-lab или journalctl -u app';
                    if (!/connection refused|Exited|OOM|error|Failed/i.test(out.join(' '))) return 'В выводе не видно причины — посмотри логи внимательнее.';
                    return null;
                }
            },
            {
                title: 'Почини',
                theory: '<p>Подними зависимость, затем приложение. Если контейнер лежит — <code>docker start</code>; если сервис systemd — <code>systemctl start</code>.</p>',
                task: 'Восстанови работу сервисов.',
                commands: [],
                verify: (s) => {
                    const pg = s.containers.find((c) => c.name === 'postgres-lab');
                    const app = s.containers.find((c) => c.name === 'app-lab');
                    if (!pg || !pg.status.startsWith('Up')) return 'postgres-lab не запущен.';
                    if (!app || !app.status.startsWith('Up')) return 'app-lab не запущен.';
                    return null;
                }
            },
            {
                title: 'Проверь восстановление',
                theory: '<p>Критерий закрытия — тот же запрос возвращает 200. Не «должно работать», а «проверено».</p>',
                task: 'Повтори запрос к приложению: ожидается 200.',
                commands: [],
                verify: (s, cmd, out) => {
                    if (!/^curl\b/.test(cmd)) return 'Проверка: curl -i http://app-lab.local';
                    if (!/200/.test(out.join(' '))) return 'Пока не 200 — проверь статусы контейнеров.';
                    return null;
                }
            },
            {
                title: 'Зафиксируй в runbook',
                theory: '<p>Постмортем без обвинений: таймлайн, влияние, первопричина, что сработало, действия по улучшению. Это часть работы дежурного, её тоже спрашивают.</p>',
                task: 'Запиши короткую заметку: создай файл <code>~/incident-notes.txt</code> с причиной и проверкой.',
                commands: ['echo "Причина: остановлена postgres-lab; проверка: curl вернул 200" > ~/incident-notes.txt'],
                verify: (s) => {
                    const f = FS.get(s.fs, '/home/student/incident-notes.txt');
                    if (!f || !f.content.trim()) return 'Создай заметку: echo "…" > ~/incident-notes.txt';
                    return null;
                }
            },
        ],
    },
];

// Входной тест лаборатории: уровень определяет, с какой лабы начинать.
const JOB_LAB_PLACEMENT = {
    title: 'Входное тестирование: практическая лаборатория',
    intro: '10 вопросов по диагностике: 502, диск, systemd, firewall, docker, нагрузка. Определим стартовую лабу.',
    levels: [
        { min: 0, name: 'С нуля', startLesson: 1, comment: 'Начни с лабы 502: базовый порядок диагностики.' },
        { min: 40, name: 'Базовый', startLesson: 2, comment: 'Диагностика знакома — переходи к диску и cron.' },
        { min: 65, name: 'Уверенный', startLesson: 4, comment: 'Хорошая база: firewall, SSH и Docker.' },
        { min: 85, name: 'Продвинутый', startLesson: 6, comment: 'Сильный уровень: нагрузка и финальная лаба без подсказок.' },
    ],
    questions: [
        { type: 'choice', prompt: 'Сервис отдаёт 502 при живом nginx. С чего начинают?', options: ['С логов nginx и проверки upstream', 'С перезагрузки сервера'], answer: 0 },
        { type: 'input', prompt: 'Команда, чтобы увидеть и остановленные контейнеры:', answer: 'docker ps -a', accept: ['docker ps -a'] },
        { type: 'input', prompt: 'Команда, чтобы посмотреть занятость дисков:', answer: 'df -h', accept: ['df -h'] },
        { type: 'input', prompt: 'Команда, чтобы завершить процесс по PID:', answer: 'kill PID', accept: ['kill PID'] },
        { type: 'choice', prompt: 'Юнит не стартует. Где искать причину?', options: ['journalctl -u имя', 'в /etc/passwd'], answer: 0 },
        { type: 'input', prompt: 'Команда, чтобы включить автозапуск сервиса:', answer: 'systemctl enable app', accept: ['systemctl enable app'] },
        { type: 'input', prompt: 'Команда, чтобы разрешить порт 22 в ufw:', answer: 'ufw allow 22', accept: ['ufw allow 22'] },
        { type: 'choice', prompt: 'Что показывает df -h?', options: ['занятость файловых систем', 'список процессов'], answer: 0 },
        { type: 'input', prompt: 'Команда, чтобы прочитать логи контейнера app-lab:', answer: 'docker logs app-lab', accept: ['docker logs app-lab'] },
        { type: 'choice', prompt: 'Инцидент закрыт, когда…', options: ['симптом ушёл и проверен тем же запросом', 'команда выполнена без ошибок'], answer: 0 },
    ],
};

// Экзамен лаборатории: проверяет понимание порядка диагностики и команд.
const JOB_LAB_EXAM = {
    title: 'Экзамен: практическая лаборатория',
    intro: 'Четыре секции: инцидент 502, диск и cron, systemd и firewall, Docker и процессы. Одна попытка на вопрос.',
    passScore: 60,
    sections: [
        {
            id: 'incident',
            title: 'Секция 1. Инцидент 502',
            instructions: 'Порядок диагностики и команды.',
            questions: [
                { type: 'choice', prompt: 'Первый шаг при 502 с живым nginx:', options: ['Логи nginx и проверка upstream', 'Перезагрузка сервера'], answer: 0 },
                { type: 'input', prompt: 'Команда для проверки ответа приложения:', answer: 'curl -i http://app-lab.local', accept: ['curl -i http://app-lab.local'] },
                { type: 'input', prompt: 'Команда, показывающая и остановленные контейнеры:', answer: 'docker ps -a', accept: ['docker ps -a'] },
                { type: 'choice', prompt: 'Что делать сначала при падении базы и приложения?', options: ['Поднять базу, затем приложение', 'Поднять приложение, затем базу'], answer: 0 },
            ],
        },
        {
            id: 'disk-cron',
            title: 'Секция 2. Диск и cron',
            instructions: 'Поиск места и регулярная очистка.',
            questions: [
                { type: 'input', prompt: 'Команда, показывающая занятость дисков:', answer: 'df -h', accept: ['df -h'] },
                { type: 'input', prompt: 'Команда, показывающая размер каталога:', answer: 'du -sh /var/log', accept: ['du -sh /var/log'] },
                { type: 'choice', prompt: 'Процесс dd занимает CPU. Что делать?', options: ['Проверить ps aux и завершить по PID', 'Удалить лог'], answer: 0 },
                { type: 'input', prompt: 'Как добавить задачу в cron через пайп (команда приёма):', answer: 'crontab -', accept: ['crontab -'] },
            ],
        },
        {
            id: 'systemd-firewall',
            title: 'Секция 3. systemd и firewall',
            instructions: 'Юниты и сетевые правила.',
            questions: [
                { type: 'input', prompt: 'Команда для логов юнита app:', answer: 'journalctl -u app', accept: ['journalctl -u app'] },
                { type: 'input', prompt: 'Команда для автозапуска сервиса app:', answer: 'systemctl enable app', accept: ['systemctl enable app'] },
                { type: 'input', prompt: 'Команда, чтобы разрешить порт 22:', answer: 'ufw allow 22', accept: ['ufw allow 22'] },
                { type: 'choice', prompt: 'Что показывает ufw status:', options: ['правила и состояние firewall', 'список процессов'], answer: 0 },
            ],
        },
        {
            id: 'docker-procs',
            title: 'Секция 4. Docker и процессы',
            instructions: 'Контейнеры и нагрузка.',
            questions: [
                { type: 'input', prompt: 'Команда для логов контейнера web-old:', answer: 'docker logs web-old', accept: ['docker logs web-old'] },
                { type: 'input', prompt: 'Команда для запуска остановленного контейнера:', answer: 'docker start web-old', accept: ['docker start web-old'] },
                { type: 'input', prompt: 'Команда, завершающая процесс по PID 2311:', answer: 'kill 2311', accept: ['kill 2311'] },
                { type: 'choice', prompt: 'Инцидент закрыт, когда…', options: ['симптом ушёл и проверен', 'команда выполнена'], answer: 0 },
            ],
        },
    ],
};
