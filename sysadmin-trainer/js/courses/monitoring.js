// Курс «Мониторинг и наблюдаемость»: Prometheus, PromQL, Grafana, алерты, SLO.
// То, что просят на собеседованиях DevOps/SysAdmin и проверяют в дежурствах.

const MONITORING_LESSONS = [
    {
        id: 1,
        title: 'Зачем мониторинг',
        goal: 'Понять, что и зачем измерять: метрики, логи, трейсы, USE и RED.',
        steps: [
            {
                title: 'Три столпа наблюдаемости',
                theory: '<p><b>Метрики</b> — числа во времени (загрузка CPU, RPS, ошибки). <b>Логи</b> — события с деталями. <b>Трейсы</b> — путь одного запроса по сервисам.</p><p>Метрики отвечают «что плохо и с какого времени», логи — «почему», трейсы — «где именно в цепочке».</p><p>Без мониторинга инцидент находит пользователь; с мониторингом — дежурный, до жалоб.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Чем метрики отличаются от логов?', options: ['Метрики — числовые ряды во времени, логи — отдельные события с деталями', 'Метрики пишутся только в файл', 'Логи не нужны'], answer: 0 },
                    { type: 'choice', prompt: 'Трейсы помогают…', options: ['увидеть путь запроса по сервисам и найти узкое звено', 'считать CPU', 'хранить пароли'], answer: 0 },
                    { type: 'translate', prompt: 'Переведи: «наблюдаемость».', answer: 'observability', keywords: ['observability'] },
                ],
            },
            {
                title: 'Методологии USE и RED',
                theory: '<p><b>USE</b> — для ресурсов: <b>U</b>tilization (загрузка), <b>S</b>aturation (очередь), <b>E</b>rrors (ошибки). Смотрим на CPU, память, диск, сеть.</p><p><b>RED</b> — для сервисов: <b>R</b>ate (запросы в секунду), <b>E</b>rrors (доля ошибок), <b>D</b>uration (задержки, p95/p99).</p><p>Четыре золотых сигнала Google: задержка, трафик, ошибки, насыщение.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что измеряет USE?', options: ['Ресурсы: загрузку, насыщение, ошибки', 'Только ошибки сервиса', 'Число разработчиков'], answer: 0 },
                    { type: 'choice', prompt: 'RED про задержку — какая метрика информативнее?', options: ['p99, а не среднее', 'Среднее, а не перцентиль', 'Максимум за год'], answer: 0 },
                    { type: 'input', prompt: 'Что означает буква D в RED? (одно слово)', answer: 'duration', accept: ['duration', 'задержка'] },
                ],
            },
        ],
    },
    {
        id: 2,
        title: 'Prometheus: pull-модель',
        goal: 'Понять, как собираются метрики и как выглядят таргеты.',
        steps: [
            {
                title: 'Pull, exporters, scrape',
                theory: '<p><b>Prometheus</b> сам «ходит» за метриками (<b>pull</b>): раз в N секунд (обычно 15s) обращается к эндпоинту <code>/metrics</code> таргета. Никакой агент-пушер не нужен.</p><p>Экспортёры: <b>node_exporter</b> (метрики хоста), <b>cadvisor</b> (контейнеры), <b>postgres_exporter</b> (БД), <b>blackbox_exporter</b> (внешние проверки HTTP/ICMP).</p><p>Формат метрики: <code>имя{label="значение"} число</code>. Labels — измерения (job, instance, path, status).</p>',
                exercises: [
                    { type: 'choice', prompt: 'Как Prometheus получает метрики?', options: ['Забирает сам с /metrics таргета (pull)', 'Таргеты отправляют ему push', 'Из логов'], answer: 0 },
                    { type: 'choice', prompt: 'Какой экспортёр даёт метрики хоста?', options: ['node_exporter', 'Grafana', 'Alertmanager'], answer: 0 },
                    { type: 'input', prompt: 'За какой HTTP-путь Prometheus читает метрики? (путь)', answer: '/metrics' },
                ],
            },
            {
                title: 'Конфигурация scrape',
                theory: '<p>Таргеты описывают в <code>scrape_configs</code>: job_name, targets (хосты), путь метрик, интервал. Service discovery умеет находить таргеты автоматически (файл, DNS, Kubernetes).</p><p>Проверка: страница <code>/targets</code> в UI Prometheus — там видно, кто UP/DOWN и почему (обычно неверный порт или файрвол).</p>',
                exercises: [
                    { type: 'choice', prompt: 'Таргет DOWN в Prometheus. Первая проверка?', options: ['Открывается ли /metrics с этого хоста (файрвол, порт, экспортёр)', 'Перезапуск Grafana', 'Смена пароля'], answer: 0 },
                    { type: 'choice', prompt: 'Что даёт service discovery?', options: ['Автоматическое обнаружение таргетов', 'Ускорение scrape', 'Хранение логов'], answer: 0 },
                    { type: 'input', prompt: 'Сколько секунд обычно интервал scrape? (число)', answer: '15' },
                ],
            },
        ],
    },
    {
        id: 3,
        title: 'PromQL',
        goal: 'Писать запросы: селекторы, rate, агрегация, перцентили.',
        steps: [
            {
                title: 'Селекторы и функции',
                theory: '<p>Селектор: <code>node_cpu_seconds_total{mode="idle", instance="web-1:9100"}</code>. Функции: <b>rate()</b> — скорость роста счётчика за интервал, <b>increase()</b> — прирост, <b>sum/avg/max</b> — агрегация, <b>by/without</b> — группировка.</p><p>Пример: <code>sum by (instance) (rate(node_cpu_seconds_total{mode!="idle"}[5m]))</code> — загрузка CPU по хостам.</p><p>Правило: счётчики (total) — только через rate/increase, гистограммы — через histogram_quantile.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Зачем rate() для метрик *_total?', options: ['Счётчики только растут; rate даёт скорость изменения', 'Чтобы округлить', 'Чтобы зашифровать'], answer: 0 },
                    { type: 'choice', prompt: 'Как посчитать загрузку CPU по хостам?', options: ['sum by (instance) (rate(node_cpu_seconds_total{mode!="idle"}[5m]))', 'avg(node_cpu)', 'count(node_cpu)'], answer: 0 },
                    { type: 'input', prompt: 'Какая функция считает перцентиль по гистограмме? (одно слово)', answer: 'histogram_quantile', accept: ['histogram_quantile'] },
                ],
            },
            {
                title: 'Полезные запросы дежурного',
                theory: '<p>Примеры, которые стоит помнить: доля ошибок 5xx: <code>sum(rate(http_requests_total{status=~"5.."}[5m])) / sum(rate(http_requests_total[5m]))</code>. Свободное место: <code>node_filesystem_avail_bytes / node_filesystem_size_bytes</code>. Память без кэша: <code>node_memory_MemAvailable_bytes</code>.</p><p>Оператор <code>=~</code> — regex-совпадение по label. Окно <code>[5m]</code> — диапазон для функций.</p>',
                exercises: [
                    { type: 'input', prompt: 'Напиши долю ошибок: sum(rate(http_requests_total{status=~"5.."}[5m])) / sum(___(http_requests_total[5m])) — вставь пропущенную функцию:', answer: 'rate', accept: ['rate'] },
                    { type: 'choice', prompt: 'Что делает =~ в селекторе?', options: ['Совпадение по регулярному выражению', 'Сравнение чисел', 'Замену label'], answer: 0 },
                    { type: 'choice', prompt: 'Какая метрика показывает доступную память с учётом кэша?', options: ['node_memory_MemAvailable_bytes', 'node_memory_MemFree_bytes', 'node_memory_used_total'], answer: 0 },
                ],
            },
        ],
    },
    {
        id: 4,
        title: 'Grafana',
        goal: 'Собирать дашборды, которыми реально пользуются.',
        steps: [
            {
                title: 'Дашборды и панели',
                theory: '<p><b>Grafana</b> рисует данные из источников (Prometheus, Loki, PostgreSQL). Дашборд — набор панелей; панель — запрос + визуализация (график, gauge, таблица, статистика).</p><p>Полезные настройки: единицы измерения, пороги (thresholds), легенда, step. Переменные (variables) позволяют выбрать хост или сервис вверху дашборда — вместо десятка отдельных дашбордов.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Дашборд Grafana — это…', options: ['набор панелей с запросами и визуализацией', 'база данных', 'экспортёр'], answer: 0 },
                    { type: 'choice', prompt: 'Что дают переменные дашборда?', options: ['Выбор хоста/сервиса в одном дашборде', 'Шифрование данных', 'Автоперезапуск сервиса'], answer: 0 },
                    { type: 'input', prompt: 'Как называется параметр панели, ограничивающий число точек на графике и нагрузку на источник? (одно слово, латиницей)', answer: 'step', accept: ['step', 'interval'] },
                ],
            },
            {
                title: 'Читаем графики правильно',
                theory: '<p>Смотри на динамику, а не на точку: резкий рост задержки после релиза, ступенька на графике ошибок, пила по памяти (утечка или регулярный рестарт).</p><p>Полезно: алерты на <b>симптомы</b> (ошибки у пользователей, рост latency), а не на причину (CPU 80% на одном узле — часто норма).</p>',
                exercises: [
                    { type: 'choice', prompt: '«Пилообразный» график памяти означает…', options: ['периодический рестарт или утечка с OOM', 'память в норме', 'диск заполнен'], answer: 0 },
                    { type: 'choice', prompt: 'На что лучше ставить алерт?', options: ['На симптомы: ошибки и latency у пользователей', 'На каждый скачок CPU', 'На число открытых файлов'], answer: 0 },
                    { type: 'translate', prompt: 'Переведи: «дашборд мониторинга».', answer: 'monitoring dashboard', keywords: ['monitoring', 'dashboard'] },
                ],
            },
        ],
    },
    {
        id: 5,
        title: 'Алерты',
        goal: 'Настроить понятные алерты без шума.',
        steps: [
            {
                title: 'Recording и alerting rules',
                theory: '<p>Правило алерта в Prometheus: <code>expr</code> (запрос), <code>for</code> (сколько держится, чтобы не будить из-за всплеска), labels (severity), annotations (summary, description).</p><p>Пример: «5xx > 5% дольше 5 минут» — <code>expr: sum(rate(http_requests_total{status=~"5.."}[5m])) / sum(rate(http_requests_total[5m])) > 0.05</code>, <code>for: 5m</code>.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Зачем параметр for?', options: ['Чтобы алерт срабатывал только на устойчивое, а не на всплеск', 'Чтобы ускорить запрос', 'Чтобы скрыть алерт'], answer: 0 },
                    { type: 'input', prompt: 'Как назвать серьёзность алерта (одно слово, латиницей)?', answer: 'severity', accept: ['severity'] },
                    { type: 'choice', prompt: 'Что описывает annotation summary?', options: ['Человеческое описание, что произошло', 'Технический запрос', 'Путь к логам'], answer: 0 },
                ],
            },
            {
                title: 'Alertmanager и дежурства',
                theory: '<p><b>Alertmanager</b> принимает алерты и решает, что с ними делать: группировка (group_by), подавление (inhibit), молчание (silence), маршрутизация (route) в нужный канал.</p><p>Принципы: алерт должен быть <b>действенным</b> (есть что сделать), иметь владельца и ссылку на runbook; шумные алерты приучают их игнорировать — это опаснее отсутствия алертов.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что делает grouping в Alertmanager?', options: ['Объединяет похожие алерты в одно уведомление', 'Удаляет алерты', 'Отправляет письма всем'], answer: 0 },
                    { type: 'choice', prompt: 'Runbook — это…', options: ['Инструкция, что делать при алерте', 'Список серверов', 'Пароль'], answer: 0 },
                    { type: 'choice', prompt: 'Алерт, который нельзя отработать, — это…', options: ['шум, его надо удалить или переформулировать', 'норма', 'показатель строгости'], answer: 0 },
                ],
            },
        ],
    },
    {
        id: 6,
        title: 'SLI, SLO и практика дежурного',
        goal: 'Связать мониторинг с обещаниями бизнесу и научиться действовать.',
        steps: [
            {
                title: 'SLI, SLO, error budget',
                theory: '<p><b>SLI</b> — измеряемый показатель (доля успешных запросов, p99 задержки). <b>SLO</b> — цель по SLI (99.95% успешных за 30 дней). <b>SLA</b> — контракт с деньгами за нарушение.</p><p><b>Error budget</b> — допустимая доля отказов: если SLO 99.9%, бюджет 0.1% времени. Бюджет исчерпан — стоп релизам, занимаемся надёжностью.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Чем SLA отличается от SLO?', options: ['SLA — контракт с последствиями, SLO — внутренняя цель', 'Ничем', 'SLO — для клиентов, SLA — для инженеров'], answer: 0 },
                    { type: 'input', prompt: 'SLO 99.9%. Сколько процентов времени допустим отказ? (число с запятой/точкой — введи 0.1)', answer: '0.1' },
                    { type: 'choice', prompt: 'Error budget исчерпан. Правильная реакция?', options: ['Приостановить рискованные релизы и заняться надёжностью', 'Увеличить SLO', 'Игнорировать'], answer: 0 },
                ],
            },
            {
                title: 'Действия дежурного и postmortem',
                theory: '<p>При алерте: подтвердить проблему (метрики/логи/трейсы) → оценить масштаб (сколько пользователей, с какого времени) → замитигировать (откат, рестарт, включить обход) → сообщить команде → разобрать первопричину.</p><p><b>Postmortem</b> без обвинений: таймлайн, влияние, первопричина, что сработало, действия по улучшению с владельцами и сроками.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Правильный порядок в инциденте?', options: ['Подтвердить → оценить масштаб → замитигировать → сообщить → разобрать первопричину', 'Сразу переустановить всё', 'Ждать, пока само пройдёт'], answer: 0 },
                    { type: 'choice', prompt: 'Что обязательно в хорошем postmortem?', options: ['Таймлайн, первопричина и задачи с владельцами и сроками', 'Только список виновных', 'Только скриншоты'], answer: 0 },
                    { type: 'translate', prompt: 'Переведи: «разбор инцидента без поиска виновных».', answer: 'blameless postmortem', keywords: ['blameless', 'postmortem'] },
                ],
            },
        ],
    },
];

const MONITORING_EXAM = {
    title: 'Экзамен по мониторингу',
    intro: 'Четыре секции: основы и методологии, Prometheus, PromQL, Grafana и алерты.',
    passScore: 60,
    sections: [
        {
            id: 'basics',
            title: 'Секция 1. Основы',
            instructions: 'Столпы наблюдаемости и методологии.',
            questions: [
                { type: 'choice', prompt: 'USE описывает…', options: ['ресурсы: utilization, saturation, errors', 'сервисы: rate, errors, duration'], answer: 0 },
                { type: 'choice', prompt: 'RED описывает…', options: ['сервисы: rate, errors, duration', 'диски и сеть'], answer: 0 },
                { type: 'choice', prompt: 'Какая метрика задержки информативнее для пользователей?', options: ['p99', 'среднее', 'минимум'], answer: 0 },
                { type: 'translate', prompt: 'Переведи: «логи, метрики, трейсы».', answer: 'logs, metrics, traces', keywords: ['logs', 'metrics', 'traces'] },
            ],
        },
        {
            id: 'prometheus',
            title: 'Секция 2. Prometheus',
            instructions: 'Сбор метрик и экспортёры.',
            questions: [
                { type: 'choice', prompt: 'Модель сбора метрик в Prometheus?', options: ['pull', 'push', 'из логов'], answer: 0 },
                { type: 'input', prompt: 'Путь, с которого читаются метрики:', answer: '/metrics' },
                { type: 'choice', prompt: 'Экспортёр метрик хоста:', options: ['node_exporter', 'cadvisor', 'grafana'], answer: 0 },
                { type: 'input', prompt: 'Обычный интервал scrape в секундах (число):', answer: '15' },
            ],
        },
        {
            id: 'promql',
            title: 'Секция 3. PromQL',
            instructions: 'Запросы и функции.',
            questions: [
                { type: 'choice', prompt: 'Для счётчиков *_total используют…', options: ['rate()/increase()', 'avg()', 'count()'], answer: 0 },
                { type: 'choice', prompt: 'Что делает by (instance)?', options: ['группирует агрегацию по хостам', 'фильтрует по хостам', 'сортирует'], answer: 0 },
                { type: 'input', prompt: 'Функция перцентиля по гистограмме:', answer: 'histogram_quantile', accept: ['histogram_quantile'] },
                { type: 'choice', prompt: 'Оператор =~ в селекторе означает…', options: ['совпадение по regex', 'точное равенство', 'присваивание'], answer: 0 },
            ],
        },
        {
            id: 'alerting',
            title: 'Секция 4. Grafana и алерты',
            instructions: 'Дашборды, правила, дежурство.',
            questions: [
                { type: 'choice', prompt: 'Параметр for в правиле алерта нужен, чтобы…', options: ['не срабатывать на короткий всплеск', 'ускорить запрос', 'скрыть алерт'], answer: 0 },
                { type: 'input', prompt: 'Уровень серьёзности алерта по-английски (одно слово):', answer: 'severity', accept: ['severity'] },
                { type: 'choice', prompt: 'На что ставить алерт?', options: ['На симптомы, важные пользователям', 'На любую метрику', 'На число CPU-ядер'], answer: 0 },
                { type: 'choice', prompt: 'SLI / SLO / SLA — правильное соответствие?', options: ['показатель / цель / контракт', 'контракт / цель / показатель', 'цель / показатель / контракт'], answer: 0 },
            ],
        },
    ],
};

const MONITORING_PLACEMENT = {
    title: 'Входное тестирование по мониторингу',
    intro: '10 вопросов: методологии, Prometheus, PromQL, инциденты. Определим стартовый урок.',
    levels: [
        { min: 0, name: 'С нуля', startLesson: 1, comment: 'Начнём с того, зачем измерять и что такое USE/RED.' },
        { min: 40, name: 'База есть', startLesson: 3, comment: 'Модель сбора знакома — переходи к PromQL и полезным запросам.' },
        { min: 70, name: 'Уверенный уровень', startLesson: 5, comment: 'Хорошая база: сосредоточься на алертах и работе дежурного.' },
        { min: 90, name: 'Продвинутый', startLesson: 6, comment: 'Сильный уровень: сразу к SLO, error budget и postmortem.' },
    ],
    questions: [
        { type: 'choice', prompt: 'Метрики — это…', options: ['числовые ряды во времени', 'текстовые события', 'трейсы'], answer: 0 },
        { type: 'choice', prompt: 'Экспортёр метрик хоста:', options: ['node_exporter', 'alertmanager', 'loki'], answer: 0 },
        { type: 'choice', prompt: 'Prometheus собирает метрики…', options: ['pull-ом с /metrics', 'push-ем от таргетов'], answer: 0 },
        { type: 'input', prompt: 'Путь метрик по умолчанию:', answer: '/metrics' },
        { type: 'choice', prompt: 'Для *_total нужен rate()?', options: ['Да', 'Нет'], answer: 0 },
        { type: 'input', prompt: 'RED: какая буква за ошибки? (одна буква)', answer: 'e' },
        { type: 'choice', prompt: 'Grafana — это…', options: ['визуализация дашбордов', 'база метрик', 'экспортёр'], answer: 0 },
        { type: 'choice', prompt: 'Зачем параметр for у алерта?', options: ['игнорировать короткие всплески', 'ускорить запрос'], answer: 0 },
        { type: 'choice', prompt: 'SLO — это…', options: ['цель по показателю надёжности', 'контракт с штрафами'], answer: 0 },
        { type: 'input', prompt: 'Инструкция «что делать при алерте» называется… (одно слово, латиницей)', answer: 'runbook', accept: ['runbook'] },
    ],
};
