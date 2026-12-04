// Курс SQL и базы данных: от SELECT до транзакций и индексов.
// Целится прямо в требования вакансий: PostgreSQL, бэкапы, восстановление.
// Все запросы — учебные, проверяются текстом (регистр и точки с запятой не важны).

const SQL_LESSONS = [
    {
        id: 1,
        title: 'Таблицы и SELECT',
        goal: 'Научиться выбирать данные: SELECT, WHERE, условия.',
        steps: [
            {
                title: 'Структура таблицы и SELECT *',
                theory: '<p>База данных — это таблицы. <b>Таблица</b>: строки (записи) и столбцы (поля с типами). Пример: таблица <code>servers</code> с полями <code>id, name, status, cpu</code>.</p><p>Базовый запрос: <code>SELECT * FROM servers</code> — «выбери все столбцы всех строк». Вместо <code>*</code> можно перечислить нужные: <code>SELECT name, status FROM servers</code>.</p><p>Точка с запятой завершает запрос — это стандарт SQL.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что вернёт SELECT * FROM servers?', options: ['Все строки и все столбцы таблицы servers', 'Только первую строку', 'Только имена серверов', 'Структуру таблицы'], answer: 0 },
                    { type: 'input', prompt: 'Выбери ВСЕ строки из таблицы servers:', answer: 'select * from servers', accept: ['select * from servers', 'select * from servers;'] },
                    { type: 'input', prompt: 'Выбери только столбец name из таблицы servers:', answer: 'select name from servers', accept: ['select name from servers', 'select name from servers;'] },
                ],
            },
            {
                title: 'Фильтр WHERE',
                theory: '<p><b>WHERE</b> фильтрует строки: <code>SELECT * FROM servers WHERE status = \'down\'</code>.</p><p>Операторы сравнения: <code>=</code> (равно, не путать с присваиванием), <code>&lt;&gt;</code> или <code>!=</code> (не равно), <code>&gt;</code>, <code>&lt;</code>, <code>&gt;=</code>, <code>&lt;=</code>.</p><p>Логика: <code>AND</code>, <code>OR</code>, <code>NOT</code>. По образцу: <code>LIKE \'web%\'</code> — строки, начинающиеся на web (<code>%</code> — любые символы).</p>',
                exercises: [
                    { type: 'input', prompt: 'Выбери все строки, где status = down:', answer: "select * from servers where status = 'down'", accept: ["select * from servers where status = 'down'", 'select * from servers where status = down', 'select * from servers where status=down'] },
                    { type: 'choice', prompt: 'Что делает оператор LIKE \'web%\'?', options: ['Ищет строки, начинающиеся на web', 'Ищет точное совпадение web', 'Удаляет строки с web', 'Считает строки'], answer: 0 },
                    { type: 'input', prompt: 'Выбери строки, где cpu больше 80:', answer: 'select * from servers where cpu > 80', accept: ['select * from servers where cpu > 80'] },
                ],
            },
        ],
    },
    {
        id: 2,
        title: 'Сортировка, лимиты, DISTINCT',
        goal: 'Управлять порядком и количеством строк в результате.',
        steps: [
            {
                title: 'ORDER BY и LIMIT',
                theory: '<p><b>ORDER BY column DESC</b> — сортировка по убыванию, <code>ASC</code> (по умолчанию) — по возрастанию.</p><p><b>LIMIT n</b> — вернуть только первые n строк. Пример: топ-10 самых нагруженных серверов: <code>SELECT * FROM servers ORDER BY cpu DESC LIMIT 10</code>.</p><p>Это главный инструмент быстрой диагностики: «покажи топ по метрике».</p>',
                exercises: [
                    { type: 'input', prompt: 'Выведи все строки servers, отсортированные по cpu по убыванию:', answer: 'select * from servers order by cpu desc', accept: ['select * from servers order by cpu desc'] },
                    { type: 'input', prompt: 'Возьми 10 самых нагруженных (cpu desc) серверов:', answer: 'select * from servers order by cpu desc limit 10', accept: ['select * from servers order by cpu desc limit 10'] },
                    { type: 'choice', prompt: 'Что делает LIMIT 5?', options: ['Возвращает первые 5 строк', 'Удаляет 5 строк', 'Сортирует 5 строк', 'Считает 5 строк'], answer: 0 },
                ],
            },
            {
                title: 'DISTINCT и COUNT',
                theory: '<p><b>DISTINCT</b> убирает дубликаты: <code>SELECT DISTINCT status FROM servers</code> — какие статусы вообще бывают.</p><p><b>COUNT</b> считает строки: <code>SELECT COUNT(*) FROM servers</code>. Вместе: <code>SELECT COUNT(DISTINCT status) FROM servers</code> — сколько уникальных статусов.</p>',
                exercises: [
                    { type: 'input', prompt: 'Посчитай все строки таблицы servers:', answer: 'select count(*) from servers', accept: ['select count(*) from servers'] },
                    { type: 'choice', prompt: 'Что вернёт SELECT DISTINCT status FROM servers?', options: ['Уникальные значения статусов', 'Все строки', 'Число строк', 'Ничего'], answer: 0 },
                    { type: 'input', prompt: 'Выведи уникальные значения колонки service из таблицы metrics:', answer: 'select distinct service from metrics', accept: ['select distinct service from metrics'] },
                ],
            },
        ],
    },
    {
        id: 3,
        title: 'Агрегаты и GROUP BY',
        goal: 'Считать статистику по группам — основа отчётов и метрик.',
        steps: [
            {
                title: 'COUNT, SUM, AVG, MIN, MAX',
                theory: '<p>Агрегатные функции сворачивают много строк в одно число: <code>COUNT(*)</code>, <code>SUM(cpu)</code>, <code>AVG(cpu)</code>, <code>MIN</code>, <code>MAX</code>.</p><p>Пример: <code>SELECT AVG(cpu) FROM servers WHERE status = \'up\'</code> — средняя загрузка работающих серверов.</p>',
                exercises: [
                    { type: 'input', prompt: 'Найди среднее значение cpu по таблице servers:', answer: 'select avg(cpu) from servers', accept: ['select avg(cpu) from servers'] },
                    { type: 'input', prompt: 'Найди максимальное значение cpu:', answer: 'select max(cpu) from servers', accept: ['select max(cpu) from servers'] },
                    { type: 'choice', prompt: 'Что вернёт SELECT COUNT(*) FROM incidents WHERE service = \'checkout\'?', options: ['Число инцидентов сервиса checkout', 'Все инциденты', 'Сумму инцидентов', 'Сервис checkout'], answer: 0 },
                ],
            },
            {
                title: 'GROUP BY и HAVING',
                theory: '<p><b>GROUP BY</b> группирует строки: <code>SELECT service, COUNT(*) FROM incidents GROUP BY service</code> — сколько инцидентов у каждого сервиса.</p><p><b>HAVING</b> фильтрует <b>группы</b> (в отличие от WHERE, который фильтрует строки до группировки): <code>... GROUP BY service HAVING COUNT(*) &gt; 5</code> — сервисы с более чем 5 инцидентами.</p>',
                exercises: [
                    { type: 'input', prompt: 'Сгруппируй таблицу incidents по колонке service и посчитай количество в каждой группе:', answer: 'select service, count(*) from incidents group by service', accept: ['select service, count(*) from incidents group by service'] },
                    { type: 'input', prompt: 'Тот же запрос, но только группы, где инцидентов больше 5:', answer: 'select service, count(*) from incidents group by service having count(*) > 5', accept: ['select service, count(*) from incidents group by service having count(*) > 5'] },
                    { type: 'choice', prompt: 'Чем HAVING отличается от WHERE?', options: ['HAVING фильтрует группы после агрегации, WHERE — строки до', 'Ничем', 'HAVING быстрее', 'WHERE работает с группами'], answer: 0 },
                ],
            },
        ],
    },
    {
        id: 4,
        title: 'Соединение таблиц: JOIN',
        goal: 'Собирать данные из нескольких таблиц.',
        steps: [
            {
                title: 'INNER JOIN',
                theory: '<p>Данные живут в разных таблицах: <code>incidents</code> (инциденты) и <code>servers</code> (серверы), связаны через <code>server_id</code>.</p><p><b>INNER JOIN</b> возвращает только совпавшие пары строк: <code>SELECT * FROM incidents JOIN servers ON incidents.server_id = servers.id</code>.</p><p><code>ON</code> — условие связи. Работает по равенству ключей почти всегда.</p>',
                exercises: [
                    { type: 'input', prompt: 'Соедини incidents и servers по server_id = id:', answer: 'select * from incidents join servers on incidents.server_id = servers.id', accept: ['select * from incidents join servers on incidents.server_id = servers.id', 'select * from incidents inner join servers on incidents.server_id = servers.id'] },
                    { type: 'choice', prompt: 'Что вернёт INNER JOIN?', options: ['Только строки, у которых есть пара в обеих таблицах', 'Все строки обеих таблиц', 'Строки только левой таблицы', 'Строки без пар'], answer: 0 },
                    { type: 'input', prompt: 'Выбери имя сервера и имя инцидента: select servers.name, incidents.title from ... (дополни соединением по id):', answer: 'select servers.name, incidents.title from incidents join servers on incidents.server_id = servers.id', accept: ['select servers.name, incidents.title from incidents join servers on incidents.server_id = servers.id'] },
                ],
            },
            {
                title: 'LEFT JOIN',
                theory: '<p><b>LEFT JOIN</b> возвращает все строки левой таблицы, а для правой — только совпадения (иначе NULL).</p><p>Классика: «все серверы и их последние инциденты, включая серверы без инцидентов» — это LEFT JOIN.</p><p><b>NULL</b> — «нет значения». Проверяется через <code>IS NULL</code> / <code>IS NOT NULL</code>, не через <code>= NULL</code>.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Нужны ВСЕ серверы, даже те, у которых нет инцидентов. Какой JOIN?', options: ['LEFT JOIN', 'INNER JOIN', 'CROSS JOIN'], answer: 0 },
                    { type: 'input', prompt: 'Запрос: все серверы и связанные инциденты (включая серверы без инцидентов):', answer: 'select * from servers left join incidents on incidents.server_id = servers.id', accept: ['select * from servers left join incidents on incidents.server_id = servers.id'] },
                    { type: 'choice', prompt: 'Как проверить отсутствие значения?', options: ['IS NULL', '= NULL', '== NULL', 'IS EMPTY'], answer: 0 },
                ],
            },
        ],
    },
    {
        id: 5,
        title: 'Изменение данных',
        goal: 'INSERT, UPDATE, DELETE и безопасная работа с продакшн-данными.',
        steps: [
            {
                title: 'INSERT, UPDATE, DELETE',
                theory: '<p><code>INSERT INTO servers (name, status) VALUES (\'srv-01\', \'up\')</code> — добавить строку.</p><p><code>UPDATE servers SET status = \'down\' WHERE id = 3</code> — изменить. <b>WHERE обязателен</b>: без него изменятся все строки.</p><p><code>DELETE FROM servers WHERE id = 3</code> — удалить. Правило продакшна: сначала <code>SELECT</code> с тем же WHERE, посмотреть, что попадёт, и только потом менять.</p>',
                exercises: [
                    { type: 'input', prompt: 'Добавь сервер srv-01 со статусом up в таблицу servers:', answer: "insert into servers (name, status) values ('srv-01', 'up')", accept: ["insert into servers (name, status) values ('srv-01', 'up')", "insert into servers (name, status) values ('srv-01', 'up');"] },
                    { type: 'input', prompt: 'Поставь серверу с id = 3 статус down:', answer: "update servers set status = 'down' where id = 3", accept: ["update servers set status = 'down' where id = 3"] },
                    { type: 'choice', prompt: 'Что произойдёт при UPDATE servers SET status = \'down\' БЕЗ WHERE?', options: ['Статус изменится у всех строк таблицы', 'Ошибка выполнения', 'Ничего', 'Только у первой строки'], answer: 0 },
                ],
            },
            {
                title: 'Транзакции и ACID',
                theory: '<p><b>Транзакция</b> — группа операций «всё или ничего»: <code>BEGIN;</code> … <code>COMMIT;</code> (зафиксировать) или <code>ROLLBACK;</code> (отменить).</p><p><b>ACID</b>: Atomicity (атомарность), Consistency (согласованность), Isolation (изоляция), Durability (долговечность).</p><p>Практика: перед миграцией данных — бэкап и транзакция. Так делают и в приложениях, и в скриптах эксплуатации.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что делает COMMIT?', options: ['Фиксирует изменения транзакции', 'Отменяет изменения', 'Делает бэкап', 'Открывает транзакцию'], answer: 0 },
                    { type: 'choice', prompt: 'Какая операция отменяет изменения транзакции?', options: ['ROLLBACK', 'COMMIT', 'SELECT', 'GRANT'], answer: 0 },
                    { type: 'input', prompt: 'Какой командой ОТКРЫТЬ транзакцию? (одно слово)', answer: 'begin', accept: ['begin', 'start transaction'] },
                ],
            },
        ],
    },
    {
        id: 6,
        title: 'Индексы и производительность',
        goal: 'Понимать, откуда берутся медленные запросы и как их ускорять.',
        steps: [
            {
                title: 'Индексы и EXPLAIN',
                theory: '<p><b>Индекс</b> — структура вроде оглавления книги: без него база читает всю таблицу (<b>seq scan</b>), с ним прыгает сразу к нужным строкам (<b>index scan</b>).</p><p>Цена индекса — замедление записи и место на диске. Индексируют колонки в WHERE и JOIN: <code>CREATE INDEX idx_incidents_service ON incidents(service)</code>.</p><p><b>EXPLAIN ANALYZE запрос</b> показывает план выполнения — первое, что смотрят при жалобе «база тормозит».</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что ускоряет индекс?', options: ['Поиск и соединение по проиндексированным колонкам', 'Запись данных', 'Все запросы без исключения', 'Размер таблицы'], answer: 0 },
                    { type: 'input', prompt: 'Команда показать план запроса в PostgreSQL (первое слово):', answer: 'explain', explain: 'EXPLAIN ANALYZE SELECT ...' },
                    { type: 'choice', prompt: 'Запрос часто фильтрует WHERE service = ?. Что создать?', options: ['Индекс по колонке service', 'Индекс по всем колонкам', 'Ничего'], answer: 0 },
                ],
            },
            {
                title: 'Разбор медленного запроса',
                theory: '<p>Сценарий из жизни: приложение тормозит, в логах медленные запросы. Алгоритм: найти запрос → <code>EXPLAIN ANALYZE</code> → увидеть seq scan на большой таблице → добавить индекс → проверить повторно.</p><p>Отдельная классика — <b>N+1 запрос</b>: приложение делает 1 запрос за списком и ещё N запросов на каждый элемент. Лечится JOIN или пакетной выборкой.</p><p>Бонус: <code>pg_dump</code> для бэкапа и восстановление в отдельную базу — стандартная проверка «бэкап действительно работает».</p>',
                exercises: [
                    { type: 'input', prompt: 'Какая команда бэкапит базу PostgreSQL в custom-формате? (одно слово)', answer: 'pg_dump' },
                    { type: 'choice', prompt: 'Что такое N+1 запрос?', options: ['1 запрос за списком + N запросов на каждый элемент', 'Один запрос на N полей', 'Запрос размера N', 'N индексов на одну колонку'], answer: 0 },
                    { type: 'choice', prompt: 'Первый шаг при жалобе «запрос медленный»?', options: ['EXPLAIN ANALYZE и план выполнения', 'Перезапустить базу', 'Удалить индекс', 'Добавить ещё один индекс наугад'], answer: 0 },
                ],
            },
        ],
    },
];

const SQL_EXAM = {
    title: 'Экзамен по SQL и базам данных',
    intro: 'Четыре секции: выборки, агрегаты и группировка, JOIN, изменение данных и производительность. Пиши запросы текстом — регистр и «;» не важны.',
    passScore: 60,
    sections: [
        {
            id: 'selects',
            title: 'Секция 1. Выборки и фильтры',
            instructions: 'Напиши запрос.',
            questions: [
                { type: 'input', prompt: 'Все строки таблицы logs:', answer: 'select * from logs', accept: ['select * from logs'] },
                { type: 'input', prompt: 'Все строки, где level = error:', answer: "select * from logs where level = 'error'", accept: ["select * from logs where level = 'error'", 'select * from logs where level = error'] },
                { type: 'input', prompt: '10 самых долгих запросов (duration desc):', answer: 'select * from logs order by duration desc limit 10', accept: ['select * from logs order by duration desc limit 10'] },
                { type: 'choice', prompt: 'LIKE \'%.jpg\' находит…', options: ['строки, заканчивающиеся на .jpg', 'начинающиеся на .jpg', 'равные .jpg'], answer: 0 },
            ],
        },
        {
            id: 'aggregates',
            title: 'Секция 2. Агрегаты и группировка',
            instructions: 'Запросы с COUNT/AVG/SUM и GROUP BY.',
            questions: [
                { type: 'input', prompt: 'Количество строк в таблице servers:', answer: 'select count(*) from servers', accept: ['select count(*) from servers'] },
                { type: 'input', prompt: 'Среднее значение duration из logs:', answer: 'select avg(duration) from logs', accept: ['select avg(duration) from logs'] },
                { type: 'input', prompt: 'Сгруппируй metrics по колонке host и посчитай строки:', answer: 'select host, count(*) from metrics group by host', accept: ['select host, count(*) from metrics group by host'] },
                { type: 'choice', prompt: 'WHERE фильтрует…', options: ['строки до группировки', 'группы после группировки', 'индексы'], answer: 0 },
            ],
        },
        {
            id: 'joins',
            title: 'Секция 3. JOIN',
            instructions: 'Соединение таблиц.',
            questions: [
                { type: 'input', prompt: 'Соедини deployments и services по service_id = id:', answer: 'select * from deployments join services on deployments.service_id = services.id', accept: ['select * from deployments join services on deployments.service_id = services.id'] },
                { type: 'choice', prompt: 'LEFT JOIN нужен, когда…', options: ['нужны все строки левой таблицы, даже без пар', 'нужны только пары', 'нужна правая таблица целиком'], answer: 0 },
                { type: 'choice', prompt: 'Как проверить, что значение пустое?', options: ['IS NULL', '= NULL', 'IS EMPTY'], answer: 0 },
                { type: 'input', prompt: 'Все services и их деплои, включая сервисы без деплоев:', answer: 'select * from services left join deployments on deployments.service_id = services.id', accept: ['select * from services left join deployments on deployments.service_id = services.id'] },
            ],
        },
        {
            id: 'dml',
            title: 'Секция 4. Изменение данных и производительность',
            instructions: 'DML, транзакции, индексы.',
            questions: [
                { type: 'input', prompt: 'Удали строку с id = 7 из таблицы dead_letters:', answer: 'delete from dead_letters where id = 7', accept: ['delete from dead_letters where id = 7'] },
                { type: 'input', prompt: 'Создай индекс idx_logs_level по колонке level таблицы logs:', answer: 'create index idx_logs_level on logs(level)', accept: ['create index idx_logs_level on logs(level)', 'create index idx_logs_level on logs (level)'] },
                { type: 'choice', prompt: 'Что отменяет транзакцию?', options: ['ROLLBACK', 'COMMIT', 'CREATE'], answer: 0 },
                { type: 'input', prompt: 'Команда бэкапа базы в PostgreSQL (одно слово):', answer: 'pg_dump' },
            ],
        },
    ],
};

const SQL_PLACEMENT = {
    title: 'Входное тестирование по SQL',
    intro: '10 вопросов: от SELECT до JOIN и транзакций. Определим стартовый урок.',
    levels: [
        { min: 0, name: 'С нуля', startLesson: 1, comment: 'Начнём с SELECT и WHERE — остальное надстроится быстро.' },
        { min: 40, name: 'База есть', startLesson: 3, comment: 'Простые выборки знакомы — переходи к агрегатам и группировке, это ядро аналитики.' },
        { min: 70, name: 'Уверенный уровень', startLesson: 5, comment: 'Хорошая база: закрепи транзакции, индексы и производительность.' },
        { min: 90, name: 'Продвинутый', startLesson: 6, comment: 'Сильный уровень: сосредоточься на разборе медленных запросов и бэкапах.' },
    ],
    questions: [
        { type: 'input', prompt: 'Выбери все строки таблицы users:', answer: 'select * from users', accept: ['select * from users'] },
        { type: 'input', prompt: 'Выбери все строки, где city = moscow:', answer: "select * from users where city = 'moscow'", accept: ["select * from users where city = 'moscow'", 'select * from users where city = moscow'] },
        { type: 'input', prompt: 'Посчитай строки в таблице users:', answer: 'select count(*) from users', accept: ['select count(*) from users'] },
        { type: 'input', prompt: 'Отсортируй users по created_at по убыванию:', answer: 'select * from users order by created_at desc', accept: ['select * from users order by created_at desc'] },
        { type: 'choice', prompt: 'Что делает DISTINCT?', options: ['Убирает дубликаты значений', 'Сортирует', 'Считает'], answer: 0 },
        { type: 'input', prompt: 'Среднее значение score из таблицы results:', answer: 'select avg(score) from results', accept: ['select avg(score) from results'] },
        { type: 'input', prompt: 'Сгруппируй results по user_id и посчитай строки:', answer: 'select user_id, count(*) from results group by user_id', accept: ['select user_id, count(*) from results group by user_id'] },
        { type: 'choice', prompt: 'Чем HAVING отличается от WHERE?', options: ['Фильтрует группы после агрегации', 'Работает быстрее', 'Работает только с числами'], answer: 0 },
        { type: 'choice', prompt: 'LEFT JOIN возвращает…', options: ['все строки левой таблицы и совпадения из правой', 'только совпадения', 'только правую таблицу'], answer: 0 },
        { type: 'input', prompt: 'Команда открыть транзакцию (одно слово):', answer: 'begin', accept: ['begin', 'start transaction'] },
    ],
};
