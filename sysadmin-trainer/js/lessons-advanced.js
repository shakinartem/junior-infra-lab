// Уровень 2: продвинутые дни (11–17) для сисадмина, который уже освоил базу.
// Дни с флагом hard: true идут без подсказок-команд — только текст задачи.

const LESSONS_ADVANCED = [
    {
        id: 11,
        title: 'Скрипты на bash: переменные, условия, циклы',
        goal: 'Научиться автоматизировать рутину скриптом, а не копировать команды руками.',
        steps: [
            {
                title: 'Переменная и подстановка',
                theory: '<p>В bash переменная задаётся как <code>NAME=value</code> и используется как <code>$NAME</code>. Значение в кавычках сохраняет пробелы: <code>DIR="/var/log/nginx"</code>.</p><p>Скрипт — обычный текстовый файл с первой строкой <code>#!/usr/bin/env bash</code>. Запуск: <code>bash script.sh</code> или <code>./script.sh</code> (если есть право на исполнение).</p>',
                task: 'Создай скрипт <code>~/vars.sh</code> с переменной <code>DIR="/var/log/nginx"</code> и строкой <code>echo "Log dir: $DIR"</code>, затем запусти его через <code>bash</code>.',
                commands: ['echo \'DIR="/var/log/nginx"\necho "Log dir: $DIR"\' > ~/vars.sh', 'bash ~/vars.sh'],
                verify: (s, cmd, out) => {
                    const f = FS.get(s.fs, '/home/student/vars.sh');
                    if (!f) return 'Создай файл ~/vars.sh (через echo и >).';
                    if (!/Log dir/.test(out.join(' '))) return 'Запусти скрипт: bash ~/vars.sh — в выводе должно быть "Log dir: /var/log/nginx".';
                    return null;
                }
            },
            {
                title: 'Условие if/else',
                theory: '<p>Конструкция <code>if [ условие ]; then ... else ... fi</code>. В тренажёре поддерживаются проверки: <code>-f</code> (файл существует), <code>-d</code> (каталог), <code>-z</code> (пустая строка), <code>-n</code> (непустая), сравнения <code>=</code>, <code>!=</code> и числовые <code>-eq</code>, <code>-ne</code>, <code>-gt</code>, <code>-lt</code>.</p>',
                task: 'Напиши скрипт <code>~/check.sh</code>: если существует каталог <code>/var/log/nginx</code> — вывести <code>nginx logs found</code>, иначе <code>not found</code>. Запусти его.',
                commands: ['echo \'if [ -d /var/log/nginx ]; then\n  echo "nginx logs found"\nelse\n  echo "not found"\nfi\' > ~/check.sh', 'bash ~/check.sh'],
                verify: (s, cmd, out) => {
                    const f = FS.get(s.fs, '/home/student/check.sh');
                    if (!f) return 'Создай ~/check.sh с конструкцией if [ -d ... ]; then ... fi.';
                    if (!/nginx logs found/.test(out.join(' '))) return 'Выполни bash ~/check.sh — ожидается вывод "nginx logs found".';
                    return null;
                }
            },
            {
                title: 'Цикл for',
                theory: '<p><code>for i in 1 2 3; do ... done</code> перебирает значения. Полезно для массовых операций: перезапуск, проверка, отчёт.</p><p>В тренажёре поддерживается список через пробел, диапазон <code>{1..5}</code> и подстановка команды <code>$(ls)</code>.</p>',
                task: 'Напиши скрипт <code>~/loop.sh</code>, который выводит <code>item 1</code>, <code>item 2</code>, <code>item 3</code> через цикл for, и запусти его.',
                commands: ['echo \'for i in 1 2 3; do\n  echo "item $i"\ndone\' > ~/loop.sh', 'bash ~/loop.sh'],
                verify: (s, cmd, out) => {
                    const txt = out.join(' ');
                    if (!/item 3/.test(txt)) return 'Выполни bash ~/loop.sh — в выводе должно быть "item 3".';
                    return null;
                }
            },
            {
                title: 'Скрипт с параметрами и exit code',
                theory: '<p>Аргументы передаются как <code>$1</code>, <code>$2</code>; их количество — <code>$#</code>. Код завершения задаётся через <code>exit N</code>: 0 — успех, ненулевое — ошибка. Код возврата используется в цепочках <code>&&</code> и <code>||</code>.</p>',
                task: 'Напиши скрипт <code>~/probe.sh</code>, который проверяет наличие файла <code>/etc/passwd</code> и завершается с кодом 0, если файл есть, и 1 иначе. Запусти его.',
                commands: ['echo \'if [ -f /etc/passwd ]; then\n  echo "passwd present"\n  exit 0\nfi\necho "passwd missing"\nexit 1\' > ~/probe.sh', 'bash ~/probe.sh'],
                verify: (s, cmd, out) => {
                    const f = FS.get(s.fs, '/home/student/probe.sh');
                    if (!f) return 'Создай ~/probe.sh с проверкой -f и exit 0 / exit 1.';
                    if (!/passwd present/.test(out.join(' '))) return 'Выполни bash ~/probe.sh — ожидается "passwd present".';
                    return null;
                }
            },
            {
                title: 'Собственный скрипт в автозапуск',
                theory: '<p>Готовый скрипт полезно ставить в cron. Сначала сделай его исполняемым: <code>chmod +x</code>. Затем добавь расписание.</p><p>На этом шаге только подготовка: сделай <code>~/backup.sh</code> исполняемым и убедись через <code>ls -l</code>.</p>',
                task: 'Сделай <code>~/backup.sh</code> исполняемым и проверь права.',
                commands: ['chmod +x backup.sh', 'ls -l backup.sh'],
                verify: (s) => {
                    const f = FS.get(s.fs, '/home/student/backup.sh');
                    if (!f) return 'Файл ~/backup.sh не найден.';
                    if (!'7531'.includes(f.mode[0])) return 'Выполни chmod +x backup.sh (сейчас права: ' + f.mode + ').';
                    return null;
                }
            }
        ]
    },
    {
        id: 12,
        title: 'Разбор логов текстовыми утилитами',
        goal: 'Научиться вытаскивать из логов нужное: топ ошибок, уникальные IP, записи по коду ответа.',
        steps: [
            {
                title: 'Сколько всего запросов',
                theory: '<p><code>wc -l</code> считает строки. Логи — это текст, поэтому с ними работают обычные утилиты.</p>',
                task: 'Посчитай количество строк в <code>/var/log/nginx/access.log</code>.',
                commands: ['wc -l /var/log/nginx/access.log'],
                verify: (s, cmd, out) => cmd.includes('wc') && cmd.includes('access.log') ? null : 'Выполни wc -l /var/log/nginx/access.log'
            },
            {
                title: 'Сколько ответов 500',
                theory: '<p>Числовой код ответа в access.log стоит в поле <code>$9</code> (после кавычек с методом и путём). Фильтруем по нему и считаем.</p>',
                task: 'Посчитай количество ответов с кодом 500: используй <code>awk</code> и <code>wc -l</code>.',
                commands: ["awk '$9 == 500 {print}' /var/log/nginx/access.log | wc -l"],
                verify: (s, cmd, out) => {
                    if (!cmd.includes('awk')) return 'Используй awk: awk \'$9 == 500 {print}\' /var/log/nginx/access.log | wc -l';
                    const m = out.join(' ').trim().match(/\d+/);
                    if (!m) return 'Нужен числовой вывод: добавь | wc -l в конец.';
                    return null;
                }
            },
            {
                title: 'Уникальные IP-адреса',
                theory: '<p>IP-адрес клиента — первое поле access.log. Чтобы получить список уникальных: <code>awk</code> вырезает первое поле, затем <code>sort</code> упорядочивает, а <code>uniq</code> убирает повторы.</p><p>Порядок именно такой: сначала sort, потом uniq — иначе соседние дубликаты не схлопнутся.</p>',
                task: 'Получи список уникальных IP-адресов из access.log: <code>awk</code> → <code>sort</code> → <code>uniq</code>.',
                commands: ["awk '{print $1}' /var/log/nginx/access.log | sort | uniq"],
                verify: (s, cmd, out) => {
                    if (!cmd.includes('uniq')) return 'Добавь в конце: | sort | uniq';
                    return null;
                }
            },
            {
                title: 'Сколько запросов к каждому IP',
                theory: '<p>Комбинация <code>sort | uniq -c</code> даёт счётчик повторов. Отсортированный по убыванию счётчик — это топ.</p>',
                task: 'Получи топ IP по количеству запросов: <code>awk</code> → <code>sort</code> → <code>uniq -c</code> → <code>sort -rn</code> → <code>head</code>.',
                commands: ["awk '{print $1}' /var/log/nginx/access.log | sort | uniq -c | sort -rn | head -n 5"],
                verify: (s, cmd, out) => {
                    if (!cmd.includes('uniq -c')) return 'Используй uniq -c для подсчёта.';
                    if (!cmd.includes('head')) return 'Добавь | head -n 5 в конце, чтобы получить топ.';
                    return null;
                }
            },
            {
                title: 'Замена в конфиге (sed)',
                theory: '<p><code>sed</code> делает потоковую замену по регулярному выражению: <code>s/старое/новое/g</code>. Флаг <code>g</code> заменяет все вхождения в строке, без <code>g</code> — только первое.</p><p>С <code>-i</code> изменения пишутся прямо в файл. Сначала потренируйся без <code>-i</code> — так безопаснее.</p>',
                task: 'Покажи, как изменить <code>worker_processes auto</code> на <code>worker_processes 4</code> в конфиге nginx (пока без записи в файл).',
                commands: ["sed 's/worker_processes auto/worker_processes 4/' /etc/nginx/nginx.conf"],
                verify: (s, cmd, out) => {
                    if (!cmd.includes('sed')) return 'Используй sed: sed \'s/worker_processes auto/worker_processes 4/\' /etc/nginx/nginx.conf';
                    if (!/worker_processes 4/.test(out.join(' '))) return 'В выводе должно быть "worker_processes 4".';
                    return null;
                }
            },
            {
                title: 'Вырезать колонку (cut)',
                theory: '<p><code>cut</code> берёт конкретные поля: <code>cut -d: -f1</code> — первый поле через двоеточие, <code>-f1,3</code> — первое и третье.</p>',
                task: 'Вырежи из <code>/etc/passwd</code> имена пользователей (первое поле через двоеточие).',
                commands: ["cut -d: -f1 /etc/passwd"],
                verify: (s, cmd, out) => {
                    if (!cmd.includes('cut')) return 'Используй cut -d: -f1 /etc/passwd';
                    if (!/student/.test(out.join(' '))) return 'В выводе должны быть имена, включая student.';
                    return null;
                }
            }
        ]
    },
    {
        id: 13,
        title: 'Пользователи, группы и sudo',
        goal: 'Научиться управлять учётными записями: создать пользователя, дать группу, проверить права.',
        steps: [
            {
                title: 'Кто есть в системе',
                theory: '<p><code>/etc/passwd</code> — список пользователей, <code>/etc/group</code> — группы. Формат: <code>имя:x:uid:gid:домашний_каталог:оболочка</code>.</p>',
                task: 'Найди строку пользователя <code>www-data</code> в <code>/etc/passwd</code>.',
                commands: ['grep www-data /etc/passwd'],
                verify: (s, cmd, out) => cmd.includes('passwd') ? null : 'Выполни grep www-data /etc/passwd'
            },
            {
                title: 'Создание пользователя',
                theory: '<p><code>useradd -m имя</code> создаёт пользователя и его домашний каталог. Флаг <code>-m</code> критичен: без него каталога не будет, и конфиги приложений поломаются.</p>',
                task: 'Создай пользователя <code>deploy</code> с домашним каталогом: <code>useradd -m deploy</code>.',
                commands: ['useradd -m deploy'],
                verify: (s) => {
                    const passwd = FS.get(s.fs, '/etc/passwd');
                    if (!passwd || !/^deploy:/m.test(passwd.content)) return 'Выполни useradd -m deploy';
                    if (!FS.get(s.fs, '/home/deploy')) return 'Каталог /home/deploy не создан — используй флаг -m.';
                    return null;
                }
            },
            {
                title: 'Группа для сервиса',
                theory: '<p>Группы объединяют пользователей с общим доступом. <code>groupadd docker</code> создаёт группу. Затем <code>usermod -aG docker deploy</code> добавляет пользователя в неё: <code>-a</code> (append) важен, без него группа затрётся.</p>',
                task: 'Создай группу <code>docker</code> и добавь в неё пользователя <code>deploy</code>.',
                commands: ['groupadd docker', 'usermod -aG docker deploy'],
                verify: (s) => {
                    if (!s.groups.docker) return 'Создай группу: groupadd docker';
                    if (!s.groups.docker.includes('deploy')) return 'Добавь пользователя: usermod -aG docker deploy';
                    return null;
                }
            },
            {
                title: 'Проверка членства',
                theory: '<p><code>id имя</code> показывает uid, gid и все группы пользователя. Это первая проверка, когда «не работает доступ к файлу».</p>',
                task: 'Проверь группы пользователя <code>deploy</code>: <code>id deploy</code>.',
                commands: ['id deploy'],
                verify: (s, cmd, out) => cmd.includes('id deploy') ? null : 'Выполни id deploy'
            },
            {
                title: 'Удаление пользователя',
                theory: '<p><code>userdel -r имя</code> удаляет пользователя и его домашний каталог. Флаг <code>-r</code> безопасен только если каталог точно не нужен.</p>',
                task: 'Удали пользователя <code>deploy</code> вместе с домашним каталогом: <code>userdel -r deploy</code>.',
                commands: ['userdel -r deploy'],
                verify: (s) => {
                    const passwd = FS.get(s.fs, '/etc/passwd');
                    if (passwd && /^deploy:/m.test(passwd.content)) return 'Пользователь всё ещё есть в /etc/passwd — выполни userdel -r deploy';
                    return null;
                }
            }
        ]
    },
    {
        id: 14,
        title: 'Firewall и доступ по SSH',
        goal: 'Научиться ограничивать сетевой доступ и правильно настраивать вход по ключам.',
        steps: [
            {
                title: 'Текущее состояние firewall',
                theory: '<p><code>ufw status</code> показывает, включён ли firewall и какие правила есть. Правило по умолчанию обычно: входящий трафик запрещён, исходящий разрешён.</p>',
                task: 'Проверь состояние firewall: <code>ufw status</code>.',
                commands: ['ufw status'],
                verify: (s, cmd, out) => cmd.includes('ufw') ? null : 'Выполни ufw status'
            },
            {
                title: 'Разрешить SSH',
                theory: '<p>Правило добавляется до включения firewall. Порядок важен: сначала разреши SSH, потом включай firewall — иначе потеряешь доступ к серверу.</p>',
                task: 'Разреши порт 22: <code>ufw allow 22</code>.',
                commands: ['ufw allow 22'],
                verify: (s) => {
                    if (!s.firewall.rules.some((r) => r.port === '22' && r.action === 'allow')) return 'Выполни ufw allow 22';
                    return null;
                }
            },
            {
                title: 'Запретить лишний порт',
                theory: '<p>Всё, что не разрешено явно, должно быть запрещено. Частая ошибка — оставить открытым порт приложения, который и так закрыт на уровне приложения.</p>',
                task: 'Запрети порт 3000: <code>ufw deny 3000</code>.',
                commands: ['ufw deny 3000'],
                verify: (s) => {
                    if (!s.firewall.rules.some((r) => r.port === '3000' && r.action === 'deny')) return 'Выполни ufw deny 3000';
                    return null;
                }
            },
            {
                title: 'Включить firewall',
                theory: '<p><code>ufw enable</code> активирует правила. После включения в списке появляется политика <code>Deny incoming</code> — это норма для сервера.</p>',
                task: 'Включи firewall: <code>ufw enable</code>, затем посмотри <code>ufw status</code>.',
                commands: ['ufw enable', 'ufw status'],
                verify: (s) => {
                    if (!s.firewall.enabled) return 'Выполни ufw enable';
                    return null;
                }
            },
            {
                title: 'Проверить правила через iptables',
                theory: '<p>ufw — это надстройка над iptables/nftables. Иногда полезно посмотреть на правила «под капотом»: <code>iptables -L</code>.</p>',
                task: 'Посмотри таблицу правил iptables.',
                commands: ['iptables -L'],
                verify: (s, cmd, out) => cmd.includes('iptables') ? null : 'Выполни iptables -L'
            },
            {
                title: 'Ключ вместо пароля',
                theory: '<p>Пароли можно перебирать, ключи — нет. <code>ssh-keygen</code> создаёт пару: приватный ключ (никогда не копируется с сервера) и публичный (<code>.pub</code> — его кладут в <code>authorized_keys</code>).</p><p>Права критичны: приватный ключ должен быть <code>600</code>, иначе ssh его не примет.</p>',
                task: 'Сгенерируй ключ <code>~/.ssh/id_ed25519</code> и проверь права: <code>ssh-keygen</code>, затем <code>ls -l</code>.',
                commands: ['ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519 -N ""', 'ls -l ~/.ssh'],
                verify: (s) => {
                    const key = FS.get(s.fs, '/home/student/.ssh/id_ed25519');
                    if (!key) return 'Сгенерируй ключ: ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519 -N ""';
                    if (key.mode !== '600') return 'Приватный ключ должен иметь права 600 (сейчас ' + key.mode + ').';
                    return null;
                }
            },
            {
                title: 'Проверить конфиг SSH',
                theory: '<p>Файл <code>/etc/ssh/sshd_config</code> определяет политику входа. Ключевые параметры: <code>PermitRootLogin</code>, <code>PasswordAuthentication</code>, <code>AllowUsers</code>.</p><p>После правки: <code>sudo sshd -t</code> — проверка синтаксиса, потом <code>sudo systemctl reload ssh</code>.</p>',
                task: 'Проверь политику входа: <code>grep -E "PermitRootLogin|PasswordAuthentication" /etc/ssh/sshd_config</code>.',
                commands: ['grep -E "PermitRootLogin|PasswordAuthentication" /etc/ssh/sshd_config'],
                verify: (s, cmd, out) => cmd.includes('sshd_config') ? null : 'Выполни grep -E "PermitRootLogin|PasswordAuthentication" /etc/ssh/sshd_config'
            }
        ]
    },
    {
        id: 15,
        title: 'Резервное копирование и восстановление',
        goal: 'Научиться делать бэкап и, главное, проверять, что из него реально восстанавливается.',
        steps: [
            {
                title: 'Что и куда копируем',
                theory: '<p>Хороший бэкап — это и файл, и проверка его восстановления. Хранить бэкапы стоит отдельно от рабочих данных.</p>',
                task: 'Создай каталог для бэкапов: <code>mkdir -p /srv/backup</code>.',
                commands: ['mkdir -p /srv/backup'],
                verify: (s) => FS.get(s.fs, '/srv/backup') ? null : 'Выполни mkdir -p /srv/backup'
            },
            {
                title: 'Копия через rsync',
                theory: '<p><code>rsync -av источник назначение</code> копирует с сохранением прав и выводит список переданных файлов. Флаг <code>-a</code> включает рекурсию и права, <code>-v</code> — подробный вывод.</p>',
                task: 'Скопируй <code>/home/student/notes.txt</code> в <code>/srv/backup/</code>.',
                commands: ['rsync -av /home/student/notes.txt /srv/backup/'],
                verify: (s) => {
                    if (!FS.get(s.fs, '/srv/backup/notes.txt')) return 'Выполни rsync -av /home/student/notes.txt /srv/backup/';
                    return null;
                }
            },
            {
                title: 'Архив tar',
                theory: '<p><code>tar -czf архив.tar.gz путь</code> упаковывает в архив. Флаги: <code>c</code> — создать, <code>z</code> — gzip, <code>f</code> — имя файла. Содержимое потом смотрится через <code>tar -tzf</code>.</p>',
                task: 'Создай архив <code>/tmp/notes.tar.gz</code> из <code>/home/student/notes.txt</code>.',
                commands: ['tar -czf /tmp/notes.tar.gz /home/student/notes.txt'],
                verify: (s) => {
                    const tars = Object.keys(s.tars || {});
                    if (!tars.some((t) => t.endsWith('notes.tar.gz'))) return 'Выполни tar -czf /tmp/notes.tar.gz /home/student/notes.txt';
                    return null;
                }
            },
            {
                title: 'Что внутри архива',
                theory: '<p>Всегда проверяй состав архива: <code>tar -tzf архив.tar.gz</code>. Бывает, что в архив попало не то или не всё.</p>',
                task: 'Посмотри содержимое архива: <code>tar -tzf /tmp/notes.tar.gz</code>.',
                commands: ['tar -tzf /tmp/notes.tar.gz'],
                verify: (s, cmd, out) => cmd.includes('-tzf') ? null : 'Выполни tar -tzf /tmp/notes.tar.gz'
            },
            {
                title: 'Восстановление (и проверка!)',
                theory: '<p>Восстановление проверяют на чистой машине: удалили оригинал → развернули из архива → сравнили содержимое. Бэкап, из которого не восстанавливались, — это надежда, а не бэкап.</p>',
                task: 'Удали оригинал (<code>rm</code>), восстанови из архива в <code>/</code> (<code>tar -xzf /tmp/notes.tar.gz -C /</code>) и проверь содержимое через <code>cat</code>.',
                commands: ['rm /home/student/notes.txt', 'tar -xzf /tmp/notes.tar.gz -C /', 'cat /home/student/notes.txt'],
                verify: (s, cmd, out) => {
                    const f = FS.get(s.fs, '/home/student/notes.txt');
                    if (!f) return 'Файл не восстановлен. Выполни rm, затем tar -xzf /tmp/notes.tar.gz -C /';
                    if (!/TODO/.test(f.content)) return 'Содержимое восстановленного файла отличается от ожидаемого.';
                    return null;
                }
            }
        ]
    },
    {
        id: 16,
        title: 'Cron: планировщик задач',
        goal: 'Научиться ставить задачи по расписанию и понимать формат crontab.',
        steps: [
            {
                title: 'Формат записи',
                theory: '<p>Пять полей: <code>минуты часы день месяц день-недели</code>, затем команда.</p><p>Примеры: <code>0 6 * * *</code> — каждый день в 6:00; <code>*/15 * * * *</code> — каждые 15 минут; <code>30 3 * * 0</code> — по воскресеньям в 3:30.</p>',
                task: 'Посмотри текущие задачи: <code>crontab -l</code>.',
                commands: ['crontab -l'],
                verify: (s, cmd, out) => cmd.includes('crontab') ? null : 'Выполни crontab -l'
            },
            {
                title: 'Разбор чужой записи',
                theory: '<p>Читай расписание слева направо как будильник: «минута=0, час=6, каждый день, каждый месяц, любой день недели» → в 6:00 ежедневно.</p>',
                task: 'Найди в crontab задачу, которая запускается в 3:30 по воскресеньям, и выполни <code>crontab -l</code> ещё раз, чтобы увидеть список целиком.',
                commands: ['crontab -l'],
                verify: (s, cmd, out) => {
                    if (!cmd.includes('crontab')) return 'Выполни crontab -l';
                    if (!s.crontab.some((l) => l.includes('3:30') || l.includes('30 3'))) return 'В списке должна быть строка "30 3 * * 0" — посмотри внимательно на вывод.';
                    return null;
                }
            },
            {
                title: 'Своя задача',
                theory: '<p>Чтобы заменить таблицу, передаём её на ввод: <code>echo "строка" | crontab -</code>. Чтобы удалить все задачи — <code>crontab -r</code>.</p>',
                task: 'Поставь ежедневный запуск <code>~/backup.sh</code> в 4:15: <code>echo "15 4 * * * /home/student/backup.sh" | crontab -</code>.',
                commands: ['echo "15 4 * * * /home/student/backup.sh" | crontab -'],
                verify: (s) => {
                    if (!s.crontab.some((l) => l.includes('15 4') && l.includes('backup.sh'))) return 'Выполни echo "15 4 * * * /home/student/backup.sh" | crontab -';
                    return null;
                }
            },
            {
                title: 'Проверка результата',
                theory: '<p>После изменения всегда сверяйся: <code>crontab -l</code>. Опечатка в crontab не сообщает об ошибке — задача просто не выполнится.</p>',
                task: 'Проверь, что новая задача записалась: <code>crontab -l</code>.',
                commands: ['crontab -l'],
                verify: (s, cmd, out) => {
                    if (!cmd.includes('crontab')) return 'Выполни crontab -l';
                    if (!s.crontab.some((l) => l.includes('15 4'))) return 'Задачи "15 4" нет в выводе — проверь, что она записалась.';
                    return null;
                }
            },
            {
                title: 'Журнал cron',
                theory: '<p>Выполненные задачи пишутся в <code>/var/log/syslog</code> с префиксом <code>CRON</code>. Если задача не сработала — смотри туда.</p>',
                task: 'Найди записи cron в системном журнале: <code>grep CRON /var/log/syslog</code>.',
                commands: ['grep CRON /var/log/syslog'],
                verify: (s, cmd, out) => cmd.includes('syslog') ? null : 'Выполни grep CRON /var/log/syslog'
            },
            {
                title: 'Очистка',
                theory: '<p>Ненужные задачи копятся и мешают. <code>crontab -r</code> удаляет всю таблицу пользователя.</p>',
                task: 'Очисти таблицу: <code>crontab -r</code>, затем убедись: <code>crontab -l</code>.',
                commands: ['crontab -r', 'crontab -l'],
                verify: (s) => {
                    if (s.crontab.length) return 'Выполни crontab -r — таблица должна стать пустой.';
                    return null;
                }
            }
        ]
    },
    {
        id: 17,
        title: 'Испытание: сломанный релиз',
        hard: true,
        // Ломаем машину при входе в день: релиз уже упал, база недоступна.
        setup: (s) => {
            const pg = s.containers.find((c) => c.name === 'postgres-lab');
            if (pg) pg.status = 'Exited (1) 14 minutes ago';
            const app = s.containers.find((c) => c.name === 'app-lab');
            if (app) {
                app.status = 'Exited (1) 10 minutes ago';
                app.logs = ['2026-11-16 14:10:02 INFO  service starting',
                    '2026-11-16 14:10:05 ERROR database connection refused: dial tcp 127.0.0.1:5432: connect: connection refused',
                    '2026-11-16 14:10:05 FATAL service exited with code 1'];
            }
            if (s.listeners) s.listeners = s.listeners.filter((l) => !l.addr.endsWith(':5432'));
        },
        goal: 'Полный цикл без подсказок: симптом → диагностика → первопричина → исправление → проверка → документация.',
        steps: [
            {
                title: 'Симптом: пользователи жалуются',
                theory: '<p>Ситуация: после выката релиза в 14:10 пользователи пишут, что страница не открывается. Твоя задача — дойти до причины и починить, опираясь только на свои знания.</p><p>Работай как на реальном вызове: сначала собери факты, потом формулируй гипотезу, потом проверяй её. Никаких подсказок — только терминал.</p>',
                task: 'Начни с проверки пользовательского симптома: сделай HTTP-запрос к приложению и посмотри код ответа.',
                commands: [],
                verify: (s, cmd, out) => {
                    if (!cmd.startsWith('curl')) return 'Проверь симптом через curl: curl -i http://app-lab.local';
                    if (!/502/.test(out.join(' '))) return 'Ответ не 502 — посмотри внимательно, что вернул curl.';
                    return null;
                }
            },
            {
                title: 'Локализуй: nginx или приложение',
                theory: '<p>Ключевой вопрос: код 502 означает, что прокси жив, но не достал до upstream. Значит проблема не в nginx, а в приложении или ниже. Проверь оба слоя.</p>',
                task: 'Проверь статус nginx и состояние контейнера приложения. Найди, кто именно не работает.',
                commands: [],
                verify: (s, cmd, out) => {
                    if (!/systemctl status nginx|docker ps|docker compose/.test(cmd)) return 'Проверь оба слоя: systemctl status nginx и docker ps -a';
                    const app = s.containers.find((c) => c.name === 'app-lab');
                    if (app && app.status.startsWith('Up')) return 'Контейнер app-lab запущен — ищи причину дальше (логи).';
                    return null;
                }
            },
            {
                title: 'Найди причину в логах',
                theory: '<p>Логи — основной источник фактов. В логах nginx увидишь <code>connect() failed (111: Connection refused)</code> — прямое указание, что upstream не отвечает. В логах контейнера — почему он упал.</p>',
                task: 'Прочитай логи nginx и контейнера приложения и сформулируй причину.',
                commands: [],
                verify: (s, cmd, out) => {
                    if (!/error\.log|docker logs/.test(cmd)) return 'Посмотри логи: grep refused /var/log/nginx/error.log и docker logs app-lab';
                    const txt = out.join(' ');
                    if (!/Connection refused|connection refused|ECONNREFUSED/.test(txt)) return 'В выводе нет признака отказа соединения — прочитай логи целиком.';
                    return null;
                }
            },
            {
                title: 'Проверь базу данных',
                theory: '<p>В логах приложения была ошибка подключения к базе: <code>database connection refused</code>. PostgreSQL не отвечает — приложение падает при старте. Проверь это напрямую.</p>',
                task: 'Проверь состояние контейнера PostgreSQL и доступность порта 5432.',
                commands: [],
                verify: (s, cmd, out) => {
                    if (!/postgres|docker ps|ss -lntp/.test(cmd)) return 'Проверь базу: docker ps -a (контейнер postgres-lab) и ss -lntp | grep 5432';
                    const pg = s.containers.find((c) => c.name === 'postgres-lab');
                    if (pg && pg.status.startsWith('Up') && /ss -lntp/.test(cmd)) return 'PostgreSQL запущен и порт слушается — значит причина в чём-то другом, вернись к логам.';
                    return null;
                }
            },
            {
                title: 'Чини',
                theory: '<p>Восстановление порядка: сначала подними зависимость (базу), потом приложение. Иначе приложение снова упадёт при старте.</p>',
                task: 'Подними контейнер PostgreSQL, затем приложение.',
                commands: [],
                verify: (s) => {
                    const pg = s.containers.find((c) => c.name === 'postgres-lab');
                    const app = s.containers.find((c) => c.name === 'app-lab');
                    if (!pg || !pg.status.startsWith('Up')) return 'Сначала подними базу: docker start postgres-lab';
                    if (!app || !app.status.startsWith('Up')) return 'Теперь приложение: docker start app-lab';
                    return null;
                }
            },
            {
                title: 'Проверь восстановление',
                theory: '<p>Инцидент не закрыт, пока не подтверждено, что пользователь снова получает нормальный ответ. Проверка: HTTP-код, содержимое, логи без новых ошибок.</p>',
                task: 'Проверь, что сайт снова отвечает корректно, и убедись, что в логах нет свежих ошибок.',
                commands: [],
                verify: (s, cmd, out) => {
                    if (!cmd.startsWith('curl')) return 'Проверь curl -i http://app-lab.local — ожидается HTTP 200';
                    if (/502/.test(out.join(' '))) return 'Всё ещё 502 — проверь, запущены ли оба контейнера (docker ps).';
                    return null;
                }
            },
            {
                title: 'Задокументируй',
                theory: '<p>Хороший postmortem: что сломалось, почему, как чинили, что меняем в процессах. Без этого то же самое повторится.</p>',
                task: 'Напиши отчёт в <code>~/postmortem.md</code>: в кавычках должны быть слова <code>502</code>, <code>postgres</code> и <code>docker start</code>.',
                commands: [],
                verify: (s) => {
                    const f = FS.get(s.fs, '/home/student/postmortem.md');
                    if (!f) return 'Создай ~/postmortem.md с описанием инцидента (502, причина, исправление).';
                    const c = f.content;
                    if (!/502/.test(c)) return 'В отчёте должно быть слово 502.';
                    if (!/postgres/i.test(c)) return 'Укажи причину: postgres (база данных).';
                    if (!/docker start/i.test(c)) return 'Укажи, как исправили: docker start.';
                    return null;
                }
            }
        ]
    }
];

// Профессиональный английский для сисадмина: фразы для интервью и дежурств.
const AUDIO_PHRASES = [
    { en: "The service is running, but the health check is failing.", ru: "Сервис запущен, но проверка состояния падает." },
    { en: "I checked the logs and found the root cause of the incident.", ru: "Я проверил логи и нашёл первопричину инцидента." },
    { en: "The disk is filling up because the logs are not rotated.", ru: "Диск заполняется, потому что логи не ротируются." },
    { en: "I need to escalate this to the on-call engineer.", ru: "Мне нужно эскалировать это дежурному инженеру." },
    { en: "Could you walk me through how you diagnosed this problem?", ru: "Можете провести меня через то, как вы диагностировали проблему?" },
    { en: "I verified the fix and confirmed the service is healthy again.", ru: "Я проверил исправление и убедился, что сервис снова здоров." },
    { en: "The container keeps restarting because of an out of memory error.", ru: "Контейнер постоянно перезапускается из-за ошибки нехватки памяти." },
    { en: "We are going to roll back the release to the previous version.", ru: "Мы откатываем релиз на предыдущую версию." },
    { en: "The backup was restored successfully and the data is intact.", ru: "Резервная копия успешно восстановлена, данные целы." },
    { en: "I would start by checking the service status and the recent logs.", ru: "Я бы начал с проверки статуса сервиса и последних логов." },
    { en: "The configuration file has the wrong permissions for this user.", ru: "У конфигурационного файла неверные права для этого пользователя." },
    { en: "The network is reachable, but the port is filtered by the firewall.", ru: "Сеть доступна, но порт фильтруется файрволом." },
    { en: "We monitor the infrastructure with Prometheus and Grafana.", ru: "Мы мониторим инфраструктуру через Prometheus и Grafana." },
    { en: "I automated this routine task with a bash script.", ru: "Я автоматизировал эту рутинную задачу bash-скриптом." },
    { en: "The certificate expired, so TLS handshake failures started.", ru: "Сертификат истёк, поэтому начались сбои TLS-рукопожатия." },
    { en: "Please give me a moment to check the load on the server.", ru: "Дайте мне минуту проверить нагрузку на сервере." },
    { en: "The monitoring system sent an alert about high memory usage.", ru: "Система мониторинга прислала алерт о высокой утилизации памяти." },
    { en: "I scheduled a cron job to rotate the logs every night.", ru: "Я поставил cron-задание для ночной ротации логов." },
    { en: "Could you review my merge request when you have a moment?", ru: "Не мог бы ты посмотреть мой merge request, когда будет время?" },
    { en: "The pipeline failed on the test stage, so the merge is blocked.", ru: "Пайплайн упал на стадии тестов, поэтому merge заблокирован." },
    { en: "We use an infrastructure as code approach with Ansible playbooks.", ru: "Мы используем подход «инфраструктура как код» с Ansible-плейбуками." },
    { en: "The latency increased after the last deployment, let us investigate.", ru: "Задержка выросла после последнего деплоя, давай разберёмся." },
    { en: "I restored the database from the last backup and verified the data.", ru: "Я восстановил базу из последней резервной копии и проверил данные." },
    { en: "Please do not commit secrets, use environment variables instead.", ru: "Пожалуйста, не коммить секреты — используй переменные окружения." },
    { en: "The firewall blocks all incoming traffic except ports eighty and four forty-three.", ru: "Файрвол блокирует весь входящий трафик, кроме портов 80 и 443." },
    { en: "Let me update the runbook so the next on-call engineer knows what to do.", ru: "Обновлю runbook, чтобы следующий дежурный инженер знал, что делать." }
];
