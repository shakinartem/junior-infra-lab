// Курс «Вакансии SysAdmin»: то, что реально спрашивают на собеседованиях SysAdmin.
// Уроки закрывают требования вакансий: bash-скрипты, systemd, ssh/firewall,
// мониторинг и runbook, бэкапы, CI/CD и безопасность, SQL.

const JOB_LESSONS = [
    {
        id: 1,
        title: 'Bash: скрипты и управление процессами',
        goal: 'Писать bash-скрипты, проверять код возврата и обрабатывать ошибки.',
        steps: [
            {
                title: 'set, exit, код возврата',
                theory: '<p><code>set -e</code> — стоп скрипта при первой ошибке. <code>set -euo pipefail</code> — + проверка аргументов (u) + pipefail. <code>exit</code> задаёт код возврата скрипта: 0 — успех, ненулевой — провал. В продакшене проверяй код возврата, а не «похоже, работает».</p><p>Правило: скрипт считается успешным только если код возврата 0.</p>',
                exercises: [
                    { type: 'input', prompt: 'Команда, которая немедленно прекращает скрипт при ошибке:', answer: 'set -e', accept: ['set -e'] },
                    { type: 'input', prompt: 'Что выдаёт код возврата скрипта при успешном завершении:', answer: '0' },
                    { type: 'choice', prompt: 'Зачем pipefail в set -o pipefail:', options: ['Пайп проверяет код каждого этапа, а не только последний', 'pipefail ускоряет скрипт', 'pipefail скрывает ошибки'], answer: 0 },
                    { type: 'choice', prompt: 'Как проверить, что команда в пайпе завершилась ошибкой?', options: ['${PIPESTATUS[@]}', 'echo $?', 'exit'], answer: 0 },
                ],
            },
            {
                title: 'Входные данные и файлы',
                theory: '<p>Проверяй аргументы: <code>[[ -n "$1" ]]</code> — есть ли первый аргумент; без проверки скрипт падает со странной ошибкой. Файлы: <code>if [[ -f file ]]</code>, <code>echo x >> file</code>, <code>&lt;/dev/null</code> — чтение из null.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Как проверить, что передан первый аргумент:', options: ['[[ -n "$1" ]]', 'echo "$1"', 'ls "$1"'], answer: 0 },
                    { type: 'input', prompt: 'Команда, чтобы записать строку в конец файла:', answer: 'echo "строка" >> file', accept: ['echo "строка" >> file'] },
                    { type: 'input', prompt: 'Команда, чтобы проверить, существует ли файл:', answer: '[[ -f file ]]', accept: ['[[ -f file ]]'] },
                ],
            },
        ],
    },
    {
        id: 2,
        title: 'systemd: юниты и управление сервисами',
        goal: 'Написать юнит, поднять сервис, проверить статус и перезапуск.',
        steps: [
            {
                title: 'Юнит: [Unit], [Service], [Install]',
                theory: '<p>Юнит состоит из секций: <code>[Unit]</code> (metadata), <code>[Service]</code> (ExecStart, Restart, User, WorkingDirectory), <code>[Install]</code> (WantedBy для автозапуска).</p><p>Команды: <code>systemctl daemon-reload</code> — перечитать юниты, <code>systemctl start/stop/restart юнит</code>, <code>systemctl status юнит</code>.</p>',
                exercises: [
                    { type: 'input', prompt: 'Что делает systemctl daemon-reload (одно слово):', answer: 'reload' },
                    { type: 'choice', prompt: 'Где указывается программа сервиса:', options: ['ExecStart в [Service]', 'WorkingDirectory'], answer: 0 },
                    { type: 'choice', prompt: 'Ключ секции [Service] для пользователя сервиса:', options: ['User', 'Environment'], answer: 0 },
                ],
            },
            {
                title: 'Проверка и перезапуск',
                theory: '<p>Проверка юнта: <code>systemctl cat юнит</code>, <code>systemctl show юнит</code>. Перезапуск: <code>systemctl restart юнит</code>; перезагрузка без остановки: <code>systemctl reload-or-restart</code>.</p>',
                exercises: [
                    { type: 'input', prompt: 'Команда, чтобы перечитать юниты после изменения файла юнта:', answer: 'systemctl daemon-reload' },
                    { type: 'choice', prompt: 'Что делает systemctl status юнит:', options: ['показывает состояние юнта', 'запускает юнит'], answer: 0 },
                    { type: 'input', prompt: 'Команда, чтобы перезапустить сервис:', answer: 'systemctl restart юнит', accept: ['systemctl restart юнит'] },
                ],
            },
        ],
    },
    {
        id: 3,
        title: 'ssh и firewall',
        goal: 'Войти по ssh, собрать информацию и открыть/ограничить порты и источники.',
        steps: [
            {
                title: 'Подключение и навигация',
                theory: '<p>Подключение: <code>ssh user@host</code> (пароль или ключ). <code>ssh -J user@jump host</code> — через jump-хост. Инструменты: <code>ss -lntp</code> — что слушает порт, <code>lsof -i :22</code> — кто слушает порт.</p>',
                exercises: [
                    { type: 'input', prompt: 'Команда для подключения по ssh с jump-вариантом:', answer: 'ssh -J user@jump host', accept: ['ssh -J user@jump host'] },
                    { type: 'choice', prompt: 'Команда показывает, что слушает порт:', options: ['ss -lntp', 'df -h'], answer: 0 },
                    { type: 'choice', prompt: 'Что показывает lsof -i :22:', options: ['сетевые сокеты порт 22', 'запущенные процессы'], answer: 0 },
                ],
            },
            {
                title: 'firewalld / ufw',
                theory: '<p>firewalld: <code>--add-port=8080/tcp --permanent</code> — открыть, <code>--remove-port</code> — закрыть, <code>--list-ports</code> — показать. ufw: <code>ufw allow 80/tcp</code>, <code>ufw status</code>.</p>',
                exercises: [
                    { type: 'input', prompt: 'Команда, чтобы открыть порт 8080 TCP постоянно:', answer: 'firewall-cmd --add-port=8080/tcp --permanent' },
                    { type: 'choice', prompt: 'Команда покажет активные порты:', options: ['firewall-cmd --list-ports', 'ufw status'], answer: 0 },
                    { type: 'input', prompt: 'Команда, чтобы запретить вход по порту 22:', answer: 'ufw deny 22', accept: ['ufw deny 22'] },
                ],
            },
        ],
    },
    {
        id: 4,
        title: 'Мониторинг и runbook',
        goal: 'Понять, что мониторить, и оформить runbook для инцидентов.',
        steps: [
            {
                title: 'Метрики, логи, алерты',
                theory: '<p>Три сигнала: метрики — числа во времени, логи — события с деталями, алерты — симптомы, которые срабатывает дежурный.</p><p>Алерт на симптом для пользователя (рост 5xx, рост latency), а не на каждую косвенную метрику.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Метрики — это…', options: ['числовые ряды во времени', 'тексты событий'], answer: 0 },
                    { type: 'choice', prompt: 'На что алертить дежурного?', options: ['на симптомы для пользователя', 'на каждую метрику'], answer: 0 },
                    { type: 'input', prompt: 'Альтернатива runbook — это (одно слово):', answer: 'runbook', accept: ['runbook'] },
                ],
            },
            {
                title: 'Что включать в runbook',
                theory: '<p>Runbook инцидента — шаги: приоритет, суть, что подтвердить (метрики, логи, healthcheck), что сделать (починить, откат, перезапуск), как проверить, что стало нормально, куда писать для разрешения.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что обязательно в runbook инцидента:', options: ['приоритет и шаги действия', 'имена владельцев серверов'], answer: 0 },
                    { type: 'choice', prompt: 'Runbook должен описывать порядок действий при инциденте:', options: ['такой, как его выполнить', 'только причины'], answer: 0 },
                ],
            },
        ],
    },
    {
        id: 5,
        title: 'Бэкапы и восстановление',
        goal: 'Понять типы бэкапов, как проверять полноту и восстанавливать сервис.',
        steps: [
            {
                title: 'Типы бэкапов',
                theory: '<p>Резервные копии бывают разными: файлы (cp, tar), логические дампы (pg_dump, mysqldump), образы/контейнеры, конфиги. У каждого есть место хранения и частота.</p><p>Правило: бэкап должен быть проверен тестом восстановления — самый хороший бэкап — это тот, который можно вернуть.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Какая команда делает дамп PostgreSQL:', options: ['pg_dump', 'cp -r /var/log', 'tar czf backup.tar.gz /etc'], answer: 0 },
                    { type: 'choice', prompt: 'Бэкап из дампа — это:', options: ['логическая копия базы', 'копия файлов'], answer: 0 },
                    { type: 'choice', prompt: 'Правило полноты бэкапа:', options: ['проверяйте восстановлением', 'копия всех файлов подряд'], answer: 0 },
                ],
            },
            {
                title: 'Проверка и восстановление',
                theory: '<p>Проверка бэкапа: восстанови в отдельный каталог или контейнер и проверь, что сервис стартует и данные на месте.</p><p>Восстановление: развернуть из бэкапа, остановить неверный сервис, перенести данные, проверить (запрос к API/БД, healthcheck, критерии успеха).</p>',
                exercises: [
                    { type: 'input', prompt: 'Команда дампа PostgreSQL:', answer: 'pg_dump', accept: ['pg_dump'] },
                    { type: 'choice', prompt: 'Какой фактор делает бэкап надёжным:', options: ['тестировка восстановления', 'скорость создания'], answer: 0 },
                    { type: 'choice', prompt: 'Восстановление бэкапа — это:', options: ['вернуть состояние к состоянию на момент бэкапа', 'удалить бэкап'], answer: 0 },
                ],
            },
        ],
    },
    {
        id: 6,
        title: 'CI/CD и безопасное применение изменений',
        goal: 'Понять пайплайн и применять изменения безопасно (Ansible, runbook).',
        steps: [
            {
                title: 'Пайплайн и quality gates',
                theory: '<p>CI: каждый push проверяется автоматически (линт, тесты). CD: изменения применяются через пайплайн. Quality gate — проверка, блокирующая merge при провале.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что делает runner:', options: ['машина-исполнитель для задания CI', 'разработчик'], answer: 0 },
                    { type: 'choice', prompt: 'Quality gate — это…', options: ['проверка, блокирующая merge при провале', 'забор в CI'], answer: 0 },
                    { type: 'input', prompt: 'Что обычно проверяет quality gate перед merge:', answer: 'lint и тесты', accept: ['lint и тесты'] },
                ],
            },
            {
                title: 'Ansible: инвентарь и playbook',
                theory: '<p>Ansible применяет инвентарь к целевым хостам. Playbook — YAML с задачами. Handlers — выполнение после применения изменений (перезапуск сервиса только при изменении).</p>',
                exercises: [
                    { type: 'choice', prompt: 'Ansible — это:', options: ['автоматизация конфигурации через SSH без установки на хостах', 'язык для написания скриптов'], answer: 0 },
                    { type: 'choice', prompt: 'Что такое handlers:', options: ['задачи, запускаемые после применения изменений', 'пароль для SSH'], answer: 0 },
                    { type: 'input', prompt: 'Файл инвентаря Ansible (одно слово):', answer: 'inventory', accept: ['inventory'] },
                ],
            },
        ],
    },
    {
        id: 7,
        title: 'SQL и базовые команды',
        goal: 'Писать SELECT-запросы, JOIN и агрегировать данные из базы.',
        steps: [
            {
                title: 'SELECT и фильтры',
                theory: '<p>SELECT выбирает столбцы, FROM — таблица, WHERE фильтрует строки, ORDER BY сортирует, LIMIT число. Агрегаты: COUNT, SUM, AVG.</p>',
                exercises: [
                    { type: 'input', prompt: 'Команда для выбора всех строк из таблицы:', answer: 'SELECT * FROM table', accept: ['select * from table'] },
                    { type: 'input', prompt: 'Команда для подсчёта строк таблицы:', answer: 'SELECT COUNT(*) FROM table', accept: ['select count(*) from table'] },
                    { type: 'input', prompt: 'Команда для выборки по условию равенства:', answer: 'SELECT * FROM table WHERE id = 1', accept: ['select * from table where id = 1'] },
                ],
            },
            {
                title: 'JOIN и группировка',
                theory: '<p>JOIN объединяет таблицы по ключу. GROUP BY группирует, агрегаты считаются по группам.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что делает GROUP BY:', options: ['группирует строки и считает агрегаты по группам', 'сортирует строки'], answer: 0 },
                    { type: 'input', prompt: 'Команда для соединения двух таблиц по ключу (слова через запятую):', answer: 'JOIN ON', accept: ['join on'] },
                    { type: 'input', prompt: 'Команда для подсчёта сумму столбца total:', answer: 'SELECT SUM(total) FROM table', accept: ['select sum(total) from table'] },
                ],
            },
        ],
    },
    {
        id: 8,
        title: 'Логи: grep, awk, cat без боли',
        goal: 'Гонять данные по логам: grep по фрагменту, awk по полям, подсчёт строк.',
        steps: [
            {
                title: 'grep по фрагменту',
                theory: '<p>grep ищет по регулярному выражению. Пример: <code>grep "connection refused" /var/log/nginx/error.log</code> — сразу даёт строки с причиной отказа.</p>',
                exercises: [
                    { type: 'input', prompt: 'Команда, ищущая строки со словом refused:', answer: 'grep refused /var/log/nginx/error.log', accept: ['grep refused /var/log/nginx/error.log'] },
                    { type: 'input', prompt: 'Файл, в который nginx пишет ошибки:', answer: '/var/log/nginx/error.log', accept: ['/var/log/nginx/error.log'] },
                ]
            },
            {
                title: 'awk по полям',
                theory: '<p>awk фильтрует и печатает по полям: <code>awk /error/ /var/log/syslog</code>. В реальной работе awk часто заменяет длинные пайпы.</p>',
                exercises: [
                    { type: 'input', prompt: 'Команда, печатающая строки с error из /var/log/syslog через awk:', answer: "awk '/error/' /var/log/syslog", accept: ["awk '/error/' /var/log/syslog"] },
                    { type: 'choice', prompt: 'В пайпе awk печатает первое поле каждой строки:', options: ['печатает первое поле каждой строки', 'сортирует строки'], answer: 0 },
                ]
            },
            {
                title: 'Считаем строки',
                theory: '<p><code>wc -l file</code> — число строк. <code>head -n 10</code> / <code>tail -n 10</code> — начало и конец файла.</p>',
                exercises: [
                    { type: 'input', prompt: 'Команда, считающая строки в файле:', answer: 'wc -l file', accept: ['wc -l file'] },
                    { type: 'choice', prompt: 'Что делает tail -n 10 file:', options: ['показывает последние 10 строк', 'первые 10 строк'], answer: 0 },
                ]
            },
        ]
    },
    {
        id: 9,
        title: 'Docker на собеседовании',
        goal: 'Управлять контейнерами: ps, logs, start/stop, compose.',
        steps: [
            {
                title: 'Мониторинг контейнеров',
                theory: '<p><code>docker ps</code> — только запущенные; <code>docker ps -a</code> — все. <code>docker logs имя</code> — логи, <code>docker images</code> — образы.</p>',
                exercises: [
                    { type: 'input', prompt: 'Команда, чтобы увидеть все контейнеры, включая остановленные:', answer: 'docker ps -a', accept: ['docker ps -a'] },
                    { type: 'input', prompt: 'Команда, чтобы посмотреть логи контейнера app-lab:', answer: 'docker logs app-lab', accept: ['docker logs app-lab'] },
                    { type: 'choice', prompt: 'Команда для списка образов:', options: ['docker images', 'docker ps'], answer: 0 },
                ]
            },
            {
                title: 'Жизненный цикл',
                theory: '<p><code>docker start</code> поднимает остановленный контейнер; <code>docker stop</code> останавливает. Compose: <code>docker compose ps/up/down/restart</code>.</p>',
                exercises: [
                    { type: 'input', prompt: 'Команда, чтобы поднять остановленный контейнер web-old:', answer: 'docker start web-old', accept: ['docker start web-old'] },
                    { type: 'choice', prompt: 'Что делает docker compose restart:', options: ['перезапускает контейнеры из compose-файла', 'удаляет контейнеры'], answer: 0 },
                ]
            },
        ]
    },
    {
        id: 10,
        title: 'Сети: диагностика связи',
        goal: 'Проверять порты, слушателей и HTTP-доступность сервисов.',
        steps: [
            {
                title: 'Порты и слушатели',
                theory: '<p><code>ss -lntp</code> показывает слушающие TCP-порты и процессы. <code>curl -i</code> — проверка HTTP-ответа. <code>dig</code> — разрешение имени.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Команда, чтобы показать слушающие порты:', options: ['ss -lntp', 'df -h'], answer: 0 },
                    { type: 'input', prompt: 'Команда для проверки приложения по имени:', answer: 'curl -i http://app-lab.local', accept: ['curl -i http://app-lab.local'] },
                    { type: 'input', prompt: 'Команда для разрешения имени в IP:', answer: 'dig app-lab.local', accept: ['dig app-lab.local'] },
                ]
            },
            {
                title: 'Файрвол на практике',
                theory: '<p><code>ufw status</code> — правила и состояние; <code>ufw allow/deny порт</code>; <code>ufw enable</code> включает firewall.</p>',
                exercises: [
                    { type: 'input', prompt: 'Команда, чтобы разрешить порт 8080:', answer: 'ufw allow 8080/tcp', accept: ['ufw allow 8080/tcp'] },
                    { type: 'choice', prompt: 'Что делает ufw status:', options: ['показывает правила и состояние firewall', 'перезапускает firewall'], answer: 0 },
                ]
            },
        ]
    },
    {
        id: 11,
        title: 'Пользователи, права и SSH',
        goal: 'Создавать пользователей, управлять правами и безопасной конфигурацией SSH.',
        steps: [
            {
                title: 'Создание пользователя',
                theory: '<p><code>useradd -m имя</code> создаёт пользователя с домашним каталогом. Членство в sudo даёт права администратора через группу.</p>',
                exercises: [
                    { type: 'input', prompt: 'Команда, чтобы создать пользователя bob:', answer: 'useradd -m bob', accept: ['useradd -m bob'] },
                    { type: 'choice', prompt: 'Что делает -m при useradd:', options: ['создаёт домашний каталог', 'переименовывает пользователя'], answer: 0 },
                ]
            },
            {
                title: 'Права на файлы',
                theory: '<p><code>chmod</code> задаёт права. <code>600</code> — только владельцу чтение и запись (секреты). <code>ls -l</code> показывает права.</p>',
                exercises: [
                    { type: 'input', prompt: 'Команда, чтобы оставить файлу права только владельцу (rw):', answer: 'chmod 600 file', accept: ['chmod 600 file'] },
                    { type: 'choice', prompt: 'Что значит chmod 644:', options: ['владелец r/w, остальные r', 'только r/w у всех'], answer: 0 },
                ]
            },
            {
                title: 'Безопасность SSH',
                theory: '<p>Безопасные значения в <code>/etc/ssh/sshd_config</code>: <code>PasswordAuthentication no</code>, <code>PubkeyAuthentication yes</code>, <code>PermitRootLogin no</code>.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Правило, безопасное по умолчанию:', options: ['PasswordAuthentication no', 'PasswordAuthentication yes'], answer: 0 },
                    { type: 'input', prompt: 'Команда, чтобы посмотреть конфиг SSH:', answer: 'cat /etc/ssh/sshd_config', accept: ['cat /etc/ssh/sshd_config'] },
                ]
            },
        ]
    },
    {
        id: 12,
        title: 'Вопросы для собеседования (STAR)',
        goal: 'Отвечать структурированно: ситуация, задача, действие, результат.',
        steps: [
            {
                title: 'Структура ответа',
                theory: '<p>STAR: Situation, Task, Action, Result. На интервью описывают контекст, задачу, что сделали (и почему так), и результат с проверкой: метрика, код ответа, отсутствие ошибок.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Пункт STAR, который показывает результат:', options: ['Result', 'Action'], answer: 0 },
                    { type: 'choice', prompt: 'Ситуация — это…', options: ['контекст и факт', 'ваши действия'], answer: 0 },
                ]
            },
        ]
    },
];
const JOB_EXAM = {
    title: 'Экзамен по вакансиям SysAdmin',
    intro: 'Четыре секции: bash и systemd, ssh и firewall, мониторинг и бэкапы, CI/CD и SQL.',
    passScore: 60,
    sections: [
        {
            id: 'bash-systemd',
            title: 'Секция 1. Bash и systemd',
            instructions: 'Скрипты, юниты, команды.',
            questions: [
                { type: 'input', prompt: 'Команда для перечитки юнитов:', answer: 'systemctl daemon-reload', accept: ['systemctl daemon-reload'] },
                { type: 'choice', prompt: 'Команда для перезапуска сервиса:', options: ['systemctl restart юнит', 'systemctl reload юнит'], answer: 0 },
                { type: 'choice', prompt: 'Что делает set -e:', options: ['стоп скрипта при первой ошибке', 'перевод в бэкграунд', 'выход из скрипта'], answer: 0 },
                { type: 'input', prompt: 'Команда для проверки наличия файла:', answer: '[[ -f file ]]', accept: ['[[ -f file ]]', '[[ -f file ]]' ] },
            ],
        },
        {
            id: 'ssh-firewall',
            title: 'Секция 2. ssh и firewall',
            instructions: 'Подключение и управление портами.',
            questions: [
                { type: 'input', prompt: 'Команда для подключения через jump:', answer: 'ssh -J user@jump host', accept: ['ssh -J user@jump host'] },
                { type: 'input', prompt: 'Команда, чтобы открыть порт 80 постоянно:', answer: 'firewall-cmd --add-port=80/tcp --permanent', accept: ['firewall-cmd --add-port=80/tcp --permanent'] },
                { type: 'choice', prompt: 'Команда показывает слушающие порты:', options: ['ss -lntp', 'df -h'], answer: 0 },
                { type: 'choice', prompt: 'Команда для отключения firewall для порта 22:', options: ['ufw deny 22', 'ufw allow 22'], answer: 0 },
            ],
        },
        {
            id: 'monitoring-backup',
            title: 'Секция 3. Мониторинг и бэкапы',
            instructions: 'Что мониторить, runbook, бэкапы.',
            questions: [
                { type: 'choice', prompt: 'Что делает pg_dump:', options: ['создаёт дамп базы', 'удаляет таблицу'], answer: 0 },
                { type: 'input', prompt: 'Команда для выбора всех строк из таблицы:', answer: 'SELECT * FROM table', accept: ['select * from table'] },
                { type: 'choice', prompt: 'Правило полноты бэкапа:', options: ['проверяйте восстановлением', 'создавайте каждый день'], answer: 0 },
                { type: 'input', prompt: 'Команда для подсчёта строк таблицы:', answer: 'SELECT COUNT(*) FROM table', accept: ['select count(*) from table'] },
            ],
        },
        {
            id: 'ci-sql',
            title: 'Секция 4. CI/CD и SQL',
            instructions: 'Ansible, quality gate, SQL.',
            questions: [
                { type: 'choice', prompt: 'Что такое handlers в Ansible:', options: ['задачи после применения изменений', 'пароль SSH'], answer: 0 },
                { type: 'choice', prompt: 'Что делает GROUP BY:', options: ['группирует строки и считает агрегаты', 'сортирует строки'], answer: 0 },
                { type: 'input', prompt: 'Команда для суммы столбца total:', answer: 'SELECT SUM(total) FROM table', accept: ['select sum(total) from table'] },
                { type: 'choice', prompt: 'Quality gate — это…', options: ['проверка, блокирующая merge при провале', 'пароль'], answer: 0 },
            ],
        },
    ],
};

const JOB_PLACEMENT = {
    title: 'Входное тестирование по вакансиям SysAdmin',
    intro: '10 вопросов: bash, systemd, ssh, firewall, runbook, бэкапы, SQL. Определим стартовый урок.',
    levels: [
        { min: 0, name: 'С нуля', startLesson: 1, comment: 'Начнём с базовых команд и скриптов.' },
        { min: 40, name: 'База есть', startLesson: 3, comment: 'Bash и systemd в порядке: переходи к ssh и firewall.' },
        { min: 70, name: 'Уверенный уровень', startLesson: 5, comment: 'Сильная база: мониторинг, runbook и бэкапы.' },
        { min: 90, name: 'Продвинутый', startLesson: 7, comment: 'Сильный уровень: CI/CD, Ansible и SQL.' },
        { min: 110, name: 'Эксперт', startLesson: 8, comment: 'Логи, Docker, сети и безопасность.' },
    ],
    questions: [
        { type: 'input', prompt: 'Команда для перечитки юнитов:', answer: 'systemctl daemon-reload', accept: ['systemctl daemon-reload'] },
        { type: 'input', prompt: 'Команда для подключения через jump:', answer: 'ssh -J user@jump host', accept: ['ssh -J user@jump host'] },
        { type: 'input', prompt: 'Команда, чтобы открыть порт 8080 постоянно:', answer: 'firewall-cmd --add-port=8080/tcp --permanent', accept: ['firewall-cmd --add-port=8080/tcp --permanent'] },
        { type: 'input', prompt: 'Команда для подсчёта строк таблицы:', answer: 'SELECT COUNT(*) FROM table', accept: ['select count(*) from table'] },
        { type: 'input', prompt: 'Команда дампа PostgreSQL:', answer: 'pg_dump', accept: ['pg_dump'] },
        { type: 'input', prompt: 'Команда для выбора всех строк из таблицы:', answer: 'SELECT * FROM table', accept: ['select * from table'] },
        { type: 'input', prompt: 'Команда для перезапуска сервиса:', answer: 'systemctl restart юнит', accept: ['systemctl restart юнит'] },
        { type: 'input', prompt: 'Команда для проверки наличия файла:', answer: '[[ -f file ]]', accept: ['[[ -f file ]]'] },
        { type: 'input', prompt: 'Команда, чтобы записать строку в конец файла:', answer: 'echo "строка" >> file', accept: ['echo "строка" >> file'] },
        { type: 'input', prompt: 'Команда для подключения по ssh:', answer: 'ssh user@host', accept: ['ssh user@host'] },
    ],
};
