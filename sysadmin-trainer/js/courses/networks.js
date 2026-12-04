// Курс «Сети TCP/IP»: от модели OSI до диагностики «почему не работает».
// Прямо в требования вакансий Junior DevOps/SysAdmin.

const NETWORKS_LESSONS = [
    {
        id: 1,
        title: 'Модель OSI и TCP/IP',
        goal: 'Понять уровни сети и в каком порядке искать проблему.',
        steps: [
            {
                title: 'Уровни и инкапсуляция',
                theory: '<p>Модель <b>OSI</b> разбивает сеть на уровни: физический → канальный (Ethernet, MAC) → сетевой (IP) → транспортный (TCP/UDP) → сеансовый/представления/прикладной (HTTP, DNS, SSH).</p><p>Практическая модель <b>TCP/IP</b> короче: link → internet → transport → application. Данные «заворачиваются» сверху вниз: HTTP-запрос → TCP-сегмент → IP-пакет → Ethernet-кадр.</p><p>Зачем это знать: диагностика идёт <b>снизу вверх</b> — кабель/интерфейс, IP, порт, приложение. Так не путаются в догадках.</p>',
                exercises: [
                    { type: 'choice', prompt: 'На каком уровне работает IP-адресация?', options: ['Сетевой (internet)', 'Канальный', 'Прикладной', 'Транспортный'], answer: 0 },
                    { type: 'choice', prompt: 'HTTP и DNS живут на уровне…', options: ['прикладном', 'транспортном', 'сетевом', 'канальном'], answer: 0 },
                    { type: 'choice', prompt: 'С чего начинать диагностику «сайт не открывается»?', options: ['Снизу вверх: интерфейс → IP → порт → приложение', 'С перезагрузки сервера', 'С приложения и логов nginx', 'С замены кабеля'], answer: 0 },
                ],
            },
            {
                title: 'Инкапсуляция на примере',
                theory: '<p>Запрос браузера проходит путь: приложение (HTTP) → транспорт (TCP-сегмент с портами) → сеть (IP-пакет с адресами) → канал (Ethernet-кадр с MAC).</p><p>На каждом уровне свой «адрес»: у приложения — порт, у сети — IP, у канала — MAC. Коммутатор смотрит MAC, маршрутизатор — IP.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Коммутатор принимает решение по…', options: ['MAC-адресу', 'IP-адресу', 'номеру порта TCP', 'URL'], answer: 0 },
                    { type: 'choice', prompt: 'Маршрутизатор работает с…', options: ['IP-адресами', 'MAC-адресами', 'именами доменов', 'портами'], answer: 0 },
                    { type: 'translate', prompt: 'Переведи на английский: «сетевой уровень».', answer: 'network layer', keywords: ['network', 'layer'] },
                ],
            },
        ],
    },
    {
        id: 2,
        title: 'IP-адресация и маски',
        goal: 'Читать адреса и маски, понимать, кто в одной подсети.',
        steps: [
            {
                title: 'Адрес, маска, подсеть',
                theory: '<p>IPv4-адрес — 4 байта: <code>192.168.10.25</code>. Запись <b>CIDR</b> <code>/24</code> означает 24 бита сети: маска <code>255.255.255.0</code>, в подсети 254 хоста.</p><p><b>Приватные диапазоны</b>: 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16 — в интернет не маршрутизируются, нужен NAT.</p><p>Адрес сети (все нули в хостовой части) и широковещательный (все единицы) хостам не выдаются. Шлюз по умолчанию — адрес роутера в этой же подсети.</p>',
                exercises: [
                    { type: 'input', prompt: 'Сколько хостов в подсети /24? (число)', answer: '254' },
                    { type: 'choice', prompt: '192.168.1.0/24 — это адрес…', options: ['сети', 'шлюза', 'хоста', 'широковещательный'], answer: 0 },
                    { type: 'choice', prompt: 'Какой диапазон приватный?', options: ['172.16.0.0/12', '172.16.0.0/8', '10.0.0.0/16', '192.168.0.0/8'], answer: 0 },
                    { type: 'input', prompt: 'Какой командой посмотреть адреса интерфейсов? (напиши команду с аргументом)', answer: 'ip addr', accept: ['ip addr', 'ip a', 'ip address'] },
                ],
            },
            {
                title: 'Проблемы адресации',
                theory: '<p>Типичные ошибки: адрес из чужой подсети, дубликат IP (<b>IP conflict</b>), неверная маска, отсутствие шлюза, выключенный интерфейс.</p><p>Диагностика: <code>ip addr</code> (адрес есть?), <code>ip route</code> (куда уходит трафик?), <code>ping шлюза</code>.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Два узла не видят друг друга, адреса 192.168.1.10/24 и 192.168.2.10/24. Причина?', options: ['Разные подсети без маршрута между ними', 'Маска слишком большая', 'Порты закрыты', 'DNS не настроен'], answer: 0 },
                    { type: 'input', prompt: 'Посмотри таблицу маршрутов:', answer: 'ip route', accept: ['ip route', 'ip r', 'route -n'] },
                    { type: 'choice', prompt: 'Что означает IP conflict?', options: ['Двум узлам выдан одинаковый IP', 'Порты пересеклись', 'Домен занят', 'Маска неверна'], answer: 0 },
                ],
            },
        ],
    },
    {
        id: 3,
        title: 'Порты, TCP и UDP',
        goal: 'Понимать рукопожатие, состояния соединений и диагностику портов.',
        steps: [
            {
                title: 'TCP handshake и состояния',
                theory: '<p><b>TCP</b> — надёжный: сначала <b>three-way handshake</b> (SYN, SYN-ACK, ACK), затем данные с подтверждениями. <b>UDP</b> — без соединения: быстрее, но без гарантий (DNS, видео).</p><p>Состояния соединений: <b>LISTEN</b> (сервер ждёт), <b>ESTABLISHED</b> (соединение есть), <b>TIME_WAIT</b> (закрыли инициатором — норма), <b>CLOSE_WAIT</b> (приложение не закрывает сокет — повод посмотреть код).</p><p>Порты: 22 SSH, 80 HTTP, 443 HTTPS, 5432 PostgreSQL, 3306 MySQL, 6379 Redis.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Сколько шагов в TCP-рукопожатии?', options: ['Три', 'Два', 'Четыре', 'Один'], answer: 0 },
                    { type: 'input', prompt: 'Какой порт у HTTPS?', answer: '443' },
                    { type: 'input', prompt: 'Покажи слушающие TCP-порты с процессами:', answer: 'ss -lntp', accept: ['ss -lntp', 'ss -tlnp', 'netstat -lntp'] },
                    { type: 'choice', prompt: 'Много соединений CLOSE_WAIT на сервисе — что это значит?', options: ['Приложение не закрывает сокеты', 'Сеть перегружена', 'Нет свободных портов', 'Это норма'], answer: 0 },
                ],
            },
            {
                title: 'Проверка доступности порта',
                theory: '<p>Проверить порт: <code>ss -lntp</code> на сервере, <code>nc -zv host порт</code> или <code>curl -v telnet://host:порт</code> снаружи.</p><p>Если TCP-соединение не устанавливается — это уровень сети/файрвола, а не приложения. Если соединение есть, а ответа нет — смотрим приложение и логи.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Ошибка «Connection refused» означает…', options: ['Порт закрыт: никто не слушает', 'Неверный пароль', 'Сайт вернул 500', 'Не разрешился домен'], answer: 0 },
                    { type: 'choice', prompt: 'Соединение зависает без ответа, таймат. Наиболее вероятно:', options: ['Пакеты отбрасывает файрвол (DROP)', 'Порт закрыт (REJECT)', 'DNS отдал неверный IP', 'Сертификат истёк'], answer: 0 },
                    { type: 'translate', prompt: 'Переведи: «соединение отклонено».', answer: 'connection refused', keywords: ['connection', 'refused'] },
                ],
            },
        ],
    },
    {
        id: 4,
        title: 'DNS',
        goal: 'Разбираться в резолвинге: типы записей, кэш, типичные сбои.',
        steps: [
            {
                title: 'Записи и резолвинг',
                theory: '<p><b>DNS</b> переводит имя в адрес. Записи: <b>A</b> (IPv4), <b>AAAA</b> (IPv6), <b>CNAME</b> (псевдоним), <b>MX</b> (почта), <b>TXT</b> (проверки), <b>NS</b> (серверы зоны).</p><p>Цепочка: браузер → локальный кэш → резолвер (провайдер/8.8.8.8) → корневые и авторитативные серверы. Ответ кэшируется на время <b>TTL</b>.</p><p>Локальный файл <code>/etc/hosts</code> переопределяет DNS — любимая причина «а у меня работает».</p>',
                exercises: [
                    { type: 'input', prompt: 'Какая запись указывает IPv4-адрес? (одна буква)', answer: 'a' },
                    { type: 'choice', prompt: 'CNAME — это…', options: ['псевдоним, указывающий на другое имя', 'адрес IPv6', 'запись почты', 'сертификат'], answer: 0 },
                    { type: 'input', prompt: 'Проверь DNS-запись для example.com:', answer: 'dig example.com', accept: ['dig example.com', 'nslookup example.com', 'host example.com'] },
                    { type: 'choice', prompt: 'Правишь свежий DNS-адрес, но некоторые клиенты видят старый. Почему?', options: ['Ещё жив кэш по TTL', 'DNS сломан', 'Нужно перезагрузить сервер', 'Маска неверна'], answer: 0 },
                ],
            },
            {
                title: 'Диагностика DNS',
                theory: '<p>Порядок проверки: <code>dig name</code> (нашёлся ли адрес), <code>dig @8.8.8.8 name</code> (проблема у нашего резолвера?), <code>dig +trace name</code> (по всей цепочке), <code>cat /etc/resolv.conf</code> (какой резолвер настроен).</p><p>Важно: <code>ping</code> проверяет и DNS, и ICMP. Поэтому <code>ping: unknown host</code> и <code>ping: no reply</code> — разные диагнозы.</p>',
                exercises: [
                    { type: 'choice', prompt: 'ping пишет «unknown host». Что сначала проверить?', options: ['Резолвинг имени (DNS/хост-файл)', 'Файрвол', 'Порты сервиса', 'Диск'], answer: 0 },
                    { type: 'input', prompt: 'Запроси запись через конкретный резолвер 1.1.1.1:', answer: 'dig @1.1.1.1 example.com', accept: ['dig @1.1.1.1 example.com'] },
                    { type: 'translate', prompt: 'Переведи: «Домен не разрешается».', answer: 'The domain does not resolve', keywords: ['domain', 'resolve'] },
                ],
            },
        ],
    },
    {
        id: 5,
        title: 'HTTP и HTTPS',
        goal: 'Читать коды ответов и заголовки — язык веб-диагностики.',
        steps: [
            {
                title: 'Методы, коды, заголовки',
                theory: '<p>Методы: <b>GET</b> (получить), <b>POST</b> (создать/отправить), <b>PUT/PATCH</b> (заменить/частично), <b>DELETE</b>.</p><p>Коды: <b>2xx</b> успех, <b>3xx</b> редирект, <b>4xx</b> ошибка клиента (401 не авторизован, 403 запрещено, 404 нет, 429 слишком часто), <b>5xx</b> ошибка сервера (500, 502, 503, 504).</p><p>Важные заголовки: Host, Authorization, Content-Type, Cache-Control, X-Forwarded-For (за прокси).</p>',
                exercises: [
                    { type: 'choice', prompt: '502 Bad Gateway означает…', options: ['Прокси не получил корректный ответ от бэкенда', 'Страница не найдена', 'Нужна авторизация', 'Слишком много запросов'], answer: 0 },
                    { type: 'input', prompt: 'Какой код у «Too Many Requests»? (число)', answer: '429' },
                    { type: 'choice', prompt: '401 vs 403: в чём разница?', options: ['401 — не авторизован, 403 — авторизован, но запрещено', 'Одно и то же', '401 — ошибка сервера'], answer: 0 },
                    { type: 'input', prompt: 'Посмотри заголовки ответа сайта http://app-lab.local:', answer: 'curl -i http://app-lab.local', accept: ['curl -i http://app-lab.local', 'curl -I http://app-lab.local'] },
                ],
            },
            {
                title: 'HTTPS и сертификаты',
                theory: '<p>HTTPS — HTTP внутри TLS: шифрование, целостность, проверка сертификата. Сертификат подписан <b>CA</b>, срок действия ограничен.</p><p>Диагностика: <code>openssl s_client -connect host:443</code>, проверка даты: <code>openssl x509 -noout -dates -in cert.pem</code>. Ошибка <b>certificate expired</b> — классика инцидентов.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Пользователи получают предупреждение о сертификате. Первая проверка?', options: ['Срок действия сертификата', 'Свободное место на диске', 'Нагрузка CPU', 'Версия ядра'], answer: 0 },
                    { type: 'choice', prompt: 'Что даёт TLS кроме шифрования?', options: ['Проверку подлинности и целостность', 'Ускорение передачи', 'Сжатие данных'], answer: 0 },
                    { type: 'input', prompt: 'Напиши команду curl, чтобы показать только заголовки ответа:', answer: 'curl -I http://example.com', accept: ['curl -I http://example.com', 'curl -i -X HEAD http://example.com', 'curl -I example.com'] },
                ],
            },
        ],
    },
    {
        id: 6,
        title: 'Диагностика сети',
        goal: 'Собрать арсенал и выучить порядок действий при сетевом сбое.',
        steps: [
            {
                title: 'Инструменты',
                theory: '<p><b>ping</b> — доступность и задержка (ICMP). <b>traceroute/mtr</b> — где теряются пакеты. <b>ss</b> — соединения и слушающие порты. <b>dig</b> — DNS. <b>curl -v/-I</b> — приложение и заголовки. <b>tcpdump</b> — что реально в трафике. <b>nc -zv</b> — доступен ли порт.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Чем посмотреть, доходит ли трафик до сервера, если приложение молчит?', options: ['tcpdump', 'ls', 'df -h', 'journalctl'], answer: 0 },
                    { type: 'input', prompt: 'Команда проверки доступности хоста 8.8.8.8:', answer: 'ping 8.8.8.8', accept: ['ping 8.8.8.8', 'ping -c 4 8.8.8.8'] },
                    { type: 'input', prompt: 'Проверь, открыт ли порт 22 на 10.0.0.5 (nc):', answer: 'nc -zv 10.0.0.5 22', accept: ['nc -zv 10.0.0.5 22', 'nc -z 10.0.0.5 22'] },
                ],
            },
            {
                title: 'Порядок разбора «не работает»',
                theory: '<p>Алгоритм: 1) есть ли IP и линк (<code>ip addr</code>); 2) пингуется ли шлюз; 3) пингуется ли внешний IP; 4) резолвится ли имя (<code>dig</code>); 5) открыт ли порт (<code>ss</code>/<code>nc</code>); 6) что отвечает приложение (<code>curl -v</code>); 7) логи и tcpdump.</p><p>Каждый шаг отсекает слой — на выходе остаётся <b>первопричина</b>, а не «магия».</p>',
                exercises: [
                    { type: 'choice', prompt: 'Внешние IP пингуются, имена не резолвятся. Где проблема?', options: ['DNS', 'Маршрутизация', 'Файрвол портов', 'Приложение'], answer: 0 },
                    { type: 'choice', prompt: 'Имена резолвятся, порт открыт, curl отдаёт 502. Слой проблемы?', options: ['Приложение за прокси', 'DNS', 'Кабель', 'Маска'], answer: 0 },
                    { type: 'translate', prompt: 'Переведи: «Пакеты теряются по пути».', answer: 'Packets are lost on the way', keywords: ['packets', 'lost'] },
                ],
            },
        ],
    },
];

const NETWORKS_EXAM = {
    title: 'Экзамен по сетям TCP/IP',
    intro: 'Четыре секции: уровни и адресация, TCP/UDP, DNS и HTTP, диагностика. Отвечай коротко — командами и числами.',
    passScore: 60,
    sections: [
        {
            id: 'layers',
            title: 'Секция 1. Уровни и адресация',
            instructions: 'Уровни, маски, подсети.',
            questions: [
                { type: 'choice', prompt: 'Порты — атрибут какого уровня?', options: ['Транспортного', 'Сетевого', 'Канального', 'Прикладного'], answer: 0 },
                { type: 'input', prompt: 'Сколько хостов помещается в /24?', answer: '254' },
                { type: 'choice', prompt: 'Какой адрес приватный?', options: ['192.168.10.1', '8.8.8.8', '172.32.0.1', '11.0.0.1'], answer: 0 },
                { type: 'input', prompt: 'Посмотри адреса интерфейсов:', answer: 'ip addr', accept: ['ip addr', 'ip a', 'ip address'] },
            ],
        },
        {
            id: 'transport',
            title: 'Секция 2. TCP и UDP',
            instructions: 'Состояния, порты, поведение.',
            questions: [
                { type: 'choice', prompt: 'UDP используют, когда…', options: ['важнее скорость, чем гарантия доставки', 'нужна надёжность любой ценой'], answer: 0 },
                { type: 'input', prompt: 'Порт SSH?', answer: '22' },
                { type: 'input', prompt: 'Покажи слушающие порты с процессами:', answer: 'ss -lntp', accept: ['ss -lntp', 'ss -tlnp', 'netstat -lntp'] },
                { type: 'choice', prompt: 'Состояние LISTEN означает…', options: ['сервис ждёт входящие соединения', 'соединение установлено', 'порт закрыт'], answer: 0 },
            ],
        },
        {
            id: 'dnshttp',
            title: 'Секция 3. DNS и HTTP',
            instructions: 'Записи, коды, заголовки.',
            questions: [
                { type: 'input', prompt: 'Запись для IPv6 (4 буквы):', answer: 'aaaa' },
                { type: 'choice', prompt: 'Код 504 означает…', options: ['Шлюз не дождался ответа от бэкенда', 'Нет страницы', 'Слишком много запросов', 'Не авторизован'], answer: 0 },
                { type: 'input', prompt: 'Проверь DNS-запись example.com:', answer: 'dig example.com', accept: ['dig example.com', 'nslookup example.com', 'host example.com'] },
                { type: 'choice', prompt: 'X-Forwarded-For нужен, чтобы…', options: ['узнать настоящий IP клиента за прокси', 'ускорить ответ', 'сжать тело'], answer: 0 },
            ],
        },
        {
            id: 'diag',
            title: 'Секция 4. Диагностика',
            instructions: 'Порядок действий и инструменты.',
            questions: [
                { type: 'choice', prompt: 'Пинг по IP работает, по имени нет. Диагноз?', options: ['Проблема DNS', 'Проблема кабеля', 'Порт закрыт'], answer: 0 },
                { type: 'input', prompt: 'Проверь открытость порта 443 на 10.0.0.7 (nc):', answer: 'nc -zv 10.0.0.7 443', accept: ['nc -zv 10.0.0.7 443', 'nc -z 10.0.0.7 443'] },
                { type: 'input', prompt: 'Покажи путь до 8.8.8.8 (traceroute):', answer: 'traceroute 8.8.8.8', accept: ['traceroute 8.8.8.8', 'mtr 8.8.8.8'] },
                { type: 'choice', prompt: 'Первое действие при «не открывается сайт»?', options: ['Проверить IP и шлюз на сервере', 'Переустановить nginx', 'Позвонить провайдеру', 'Сменить DNS на 8.8.8.8'], answer: 0 },
            ],
        },
    ],
};

const NETWORKS_PLACEMENT = {
    title: 'Входное тестирование по сетям',
    intro: '10 вопросов: адресация, порты, DNS, HTTP, диагностика. Определим стартовый урок.',
    levels: [
        { min: 0, name: 'С нуля', startLesson: 1, comment: 'Начнём с модели OSI и адресации — дальше всё встанет на места.' },
        { min: 40, name: 'База есть', startLesson: 3, comment: 'Адресация знакома — переходи к портам, TCP и диагностике.' },
        { min: 70, name: 'Уверенный уровень', startLesson: 5, comment: 'Хорошая база: сосредоточься на HTTP и порядке разбора сетевых сбоев.' },
        { min: 90, name: 'Продвинутый', startLesson: 6, comment: 'Сильный уровень: сразу к диагностическому алгоритму и практике tcpdump.' },
    ],
    questions: [
        { type: 'choice', prompt: 'IP-адрес — это уровень…', options: ['сетевой', 'канальный', 'транспортный'], answer: 0 },
        { type: 'input', prompt: 'Сколько хостов в /24?', answer: '254' },
        { type: 'choice', prompt: '192.168.0.0/16 — приватный?', options: ['Да', 'Нет'], answer: 0 },
        { type: 'input', prompt: 'Порт HTTP?', answer: '80' },
        { type: 'choice', prompt: 'TCP надёжнее UDP?', options: ['Да, за счёт подтверждений', 'Нет, наоборот'], answer: 0 },
        { type: 'input', prompt: 'Запись DNS для IPv4 (одна буква):', answer: 'a' },
        { type: 'choice', prompt: 'Код 404 означает…', options: ['страница не найдена', 'ошибка сервера', 'нужна авторизация'], answer: 0 },
        { type: 'input', prompt: 'Проверь доступность 1.1.1.1:', answer: 'ping 1.1.1.1', accept: ['ping 1.1.1.1', 'ping -c 4 1.1.1.1'] },
        { type: 'choice', prompt: 'Connection refused — это…', options: ['никто не слушает порт', 'файрвол молча дропает', 'DNS не работает'], answer: 0 },
        { type: 'input', prompt: 'Команда посмотреть маршруты:', answer: 'ip route', accept: ['ip route', 'ip r', 'route -n'] },
    ],
};
