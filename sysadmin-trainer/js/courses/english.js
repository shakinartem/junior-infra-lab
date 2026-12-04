// Курс английского языка: 10 уроков + экзамен в формате школьного/университетского
// (аудирование, чтение, грамматика, лексика, говорение).
// Упражнения используют движок Exercise: choice, input, translate, order, speaking,
// listening-audio (озвучка через Speech, ответ выбором).

const ENGLISH_LESSONS = [
    {
        id: 1,
        title: 'Знакомство и глагол to be',
        goal: 'Представиться, рассказать кто ты и откуда, задать простые вопросы о собеседнике.',
        steps: [
            {
                title: 'To be: am / is / are',
                theory: '<p>Основной глагол английского — <b>to be</b> (быть). В настоящем времени он выглядит так: <code>I am</code>, <code>you are</code>, <code>he / she / it is</code>, <code>we / they are</code>.</p><p>В русском мы говорим «Я студент» без глагола, в английском его нельзя пропускать: <b>I am a student</b>.</p><p>Сокращения: I\'m, you\'re, he\'s, she\'s, it\'s, we\'re, they\'re.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Выбери правильный вариант: «Я — инженер».', options: ['I engineer', 'I am an engineer', 'I is an engineer', 'Am I engineer'], answer: 1, explain: 'С артиклем a/an и глаголом am.' },
                    { type: 'input', prompt: 'Вставь форму to be: «She ___ a system administrator.»', answer: 'is', explain: 'she → is' },
                    { type: 'translate', prompt: 'Переведи на английский: «Мы — студенты».', answer: 'We are students', keywords: ['we', 'are', 'students'], explain: 'Множественное число: are.' },
                ],
            },
            {
                title: 'Вопросы о тебе',
                theory: '<p>Вопросы с <b>to be</b> строятся перестановкой: <code>You are from Russia → Are you from Russia?</code></p><p>Вопросительные слова: <b>What</b> (что/какой), <b>Where</b> (где/куда), <b>Who</b> (кто), <b>How</b> (как).</p><p><b>What is your name?</b> — «Как тебя зовут?» (дословно: что твоё имя). Ответ: <b>My name is Artem</b> / <b>I am Artem</b>.</p>',
                exercises: [
                    { type: 'listening-audio', prompt: 'Прослушай вопрос и выбери правильный ответ.', audio: 'What is your name?', options: ['I am from Saratov.', 'My name is Artem.', 'I am fine, thank you.', 'Yes, I am.'], answer: 1, explain: 'На вопрос «What is your name?» отвечают именем.' },
                    { type: 'order', prompt: 'Собери вопрос «Откуда ты?»', words: ['Where', 'are', 'you', 'from'], answer: 'Where are you from', explain: 'Where + are + you + from.' },
                    { type: 'speaking', prompt: 'Скажи вслух: представься и назови город.', answer: 'My name is Artem. I am from Saratov. I am a student.', minScore: 55 },
                ],
            },
        ],
    },
    {
        id: 2,
        title: 'Числа, время и даты',
        goal: 'Называть время, даты, порты и версии — база для технического английского.',
        steps: [
            {
                title: 'Время на часах',
                theory: '<p>Полный час: <b>at 9 o\'clock</b>. Половина: <b>half past nine</b> (9:30). Четверть: <b>a quarter past nine</b> (9:15), <b>a quarter to ten</b> (9:45).</p><p>В США вместо past/to часто говорят «nine thirty» — так проще и так чаще пишут в расписаниях: <b>09:30 — nine thirty</b>.</p><p>Вопрос: <b>What time is it?</b> — «Сколько времени?»</p>',
                exercises: [
                    { type: 'choice', prompt: 'Как сказать 18:45?', options: ['a quarter past six', 'a quarter to seven', 'half past six', 'seven forty'], answer: 1, explain: '18:45 = без пятнадцати семь (вечером) = a quarter to seven.' },
                    { type: 'listening-audio', prompt: 'Прослушай и выбери время.', audio: 'The deployment is scheduled for half past ten.', options: ['10:15', '10:30', '10:45', '11:30'], answer: 1, explain: 'half past ten = 10:30.' },
                    { type: 'input', prompt: 'Напиши по-английски «в 9 часов» (только предлог и время):', answer: 'at 9 o clock', accept: ['at 9 o clock', 'at nine o clock', 'at 9', 'at nine'], explain: 'Предлог at: at nine o\'clock.' },
                ],
            },
            {
                title: 'Даты и числа вокруг IT',
                theory: '<p>Числа: 13 — <b>thirteen</b>, 30 — <b>thirty</b>, 100 — <b>one hundred</b>. Порты и версии читаются по-разному: <code>8080</code> — «eighty eighty» или «eight oh eight oh», <code>v2.55</code> — «version two point fifty-five».</p><p>Дата: <b>on the fifteenth of November</b> (BrE) или <b>on November fifteenth</b> (AmE). Год 2026 — <b>twenty twenty-six</b>.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Как прочитать порт 443?', options: ['four four three', 'four hundred forty-three', 'four forty-three', 'forty-four three'], answer: 0, explain: 'Порты читают по цифрам: four four three.' },
                    { type: 'input', prompt: 'Запиши цифрами: «nineteen eighty»', answer: '1980', accept: ['1980'], explain: 'nineteen eighty = 1980.' },
                    { type: 'translate', prompt: 'Переведи: «Релиз назначен на 15 ноября».', answer: 'The release is scheduled for November fifteenth', keywords: ['release', 'november', 'fifteenth', 'scheduled'], explain: 'scheduled for + дата.' },
                ],
            },
        ],
    },
    {
        id: 3,
        title: 'Present Simple: что я делаю каждый день',
        goal: 'Рассказать о своих рутинах и обязанностях на работе.',
        steps: [
            {
                title: 'Простое настоящее',
                theory: '<p><b>Present Simple</b> — для регулярных действий: <b>I check the servers every morning</b>.</p><p>С he/she/it к глаголу добавляется <b>-s</b>: work → <b>works</b>, watch → <b>watches</b>, study → <b>studies</b>.</p><p>Вопрос и отрицание строятся с <b>do / does</b>: <b>Do you work with Docker?</b> — <b>No, I don\'t.</b> <b>Does he use Ansible?</b> — <b>Yes, he does.</b></p>',
                exercises: [
                    { type: 'choice', prompt: 'Выбери верное: «She ___ the logs every day.»', options: ['check', 'checks', 'checking', 'is check'], answer: 1, explain: 'she → checks.' },
                    { type: 'input', prompt: 'Вставь правильную форму: «He ___ (deploy) new versions on Fridays.»', answer: 'deploys', explain: 'study → studies; deploy → deploys.' },
                    { type: 'order', prompt: 'Собери утверждение: «Я проверяю серверы каждое утро.»', words: ['I', 'check', 'the', 'servers', 'every', 'morning'], answer: 'I check the servers every morning' },
                ],
            },
            {
                title: 'Отрицания и вопросы',
                theory: '<p>Отрицание: <b>I do not (don\'t) use Kubernetes</b>. Для he/she/it: <b>He does not (doesn\'t) use Jenkins</b>.</p><p>Вопрос: <b>Do you monitor the infrastructure?</b> Короткий ответ: <b>Yes, I do</b> / <b>No, I don\'t</b>.</p><p>Wh-вопросы: <b>What do you do?</b> — «Чем ты занимаешься?» (о профессии).</p>',
                exercises: [
                    { type: 'choice', prompt: 'Как сказать «Он не использует Jenkins»?', options: ['He not uses Jenkins', 'He doesn\'t use Jenkins', 'He don\'t use Jenkins', 'He no use Jenkins'], answer: 1 },
                    { type: 'listening-audio', prompt: 'Прослушай вопрос и выбери верный ответ.', audio: 'Do you work with Linux servers?', options: ['Yes, I do.', 'No, I am not.', 'I work with Linux.', 'Yes, I am.'], answer: 0, explain: 'Вопрос с do → ответ Yes, I do.' },
                    { type: 'translate', prompt: 'Переведи: «Чем ты занимаешься на работе?» (о профессии)', answer: 'What do you do at work?', keywords: ['what', 'you', 'do', 'work'], explain: 'Классическая формула: What do you do?' },
                ],
            },
        ],
    },
    {
        id: 4,
        title: 'IT-лексика: серверы, бэкапы, инциденты',
        goal: 'Понимать и использовать 25 базовых технических слов в речи.',
        steps: [
            {
                title: 'Оборудование и сервисы',
                theory: '<p><b>server</b> — сервер, <b>cluster</b> — кластер, <b>node</b> — узел, <b>container</b> — контейнер, <b>image</b> — образ, <b>volume</b> — том (хранилище данных).</p><p><b>uptime</b> — время работы без сбоев, <b>downtime</b> — простой, <b>latency</b> — задержка, <b>throughput</b> — пропускная способность.</p><p>Полезные фразы: <b>The server is down</b> (сервер недоступен), <b>The service is up</b> (сервис работает).</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что означает «The service is down»?', options: ['Сервис обновляется', 'Сервис не работает', 'Сервис ускорился', 'Сервис переехал'], answer: 1 },
                    { type: 'match', prompt: 'Сопоставь слово и перевод (в порядке: server, downtime, latency).', pairs: [['server', 'сервер'], ['downtime', 'простой'], ['latency', 'задержка']], answer: 'match-строка', explain: 'Проверяется порядок пар.' },
                    { type: 'input', prompt: 'Вставь слово: «___ is the time the system has been running without a reboot.»', answer: 'uptime', explain: 'uptime — наработка.' },
                ],
            },
            {
                title: 'Инциденты и их разбор',
                theory: '<p><b>incident</b> — инцидент, <b>outage</b> — авария с простоем, <b>root cause</b> — первопричина, <b>postmortem</b> — разбор после аварии, <b>rollback</b> — откат, <b>workaround</b> — временное обходное решение.</p><p>Фразы для доклада: <b>We found the root cause</b> · <b>We rolled back the release</b> · <b>The issue is resolved</b> · <b>We are still investigating</b>.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что такое «rollback»?', options: ['Откат к предыдущей версии', 'Запуск заново', 'Резервная копия', 'Проверка логов'], answer: 0 },
                    { type: 'translate', prompt: 'Переведи: «Мы нашли первопричину».', answer: 'We found the root cause', keywords: ['we', 'found', 'root', 'cause'] },
                    { type: 'listening-audio', prompt: 'Прослушай фразу и выбери её смысл.', audio: 'We rolled back the release and the service is up again.', options: ['Мы откатили релиз, сервис снова работает', 'Мы выпустили релиз, но сервис упал', 'Мы перезагрузили сервер', 'Мы починили базу данных'], answer: 0 },
                ],
            },
        ],
    },
    {
        id: 5,
        title: 'Past Simple: что уже случилось',
        goal: 'Рассказать об инциденте в прошедшем времени — главный навык созвонов.',
        steps: [
            {
                title: 'Правильные и неправильные глаголы',
                theory: '<p><b>Past Simple</b>: к правильным глаголам добавляется <b>-ed</b>: check → <b>checked</b>, deploy → <b>deployed</b>, fix → <b>fixed</b>.</p><p>Неправильные надо запомнить: go → <b>went</b>, see → <b>saw</b>, find → <b>found</b>, take → <b>took</b>, run → <b>ran</b>, crash → <b>crashed</b> (это правильный), begin → <b>began</b>.</p><p>Маркеры: <b>yesterday</b>, <b>last week</b>, <b>an hour ago</b>, <b>at 14:10</b>.</p>',
                exercises: [
                    { type: 'choice', prompt: '«The server ___ at 14:10 yesterday.»', options: ['crash', 'crashed', 'crashing', 'crashes'], answer: 1 },
                    { type: 'input', prompt: 'Поставь в прошедшее время: «We ___ (find) the root cause.»', answer: 'found', explain: 'find → found.' },
                    { type: 'translate', prompt: 'Переведи: «Пользователи сообщили об инциденте час назад».', answer: 'Users reported the incident an hour ago', keywords: ['users', 'reported', 'incident', 'ago'] },
                ],
            },
            {
                title: 'Вопросы о прошлом',
                theory: '<p>Вопрос: <b>Did you check the logs?</b> Отрицание: <b>I did not (didn\'t) see the error</b>.</p><p>После <b>did</b> глагол стоит в начальной форме: <b>Did he restart the service?</b> — не «restarted».</p><p>Ответы: <b>Yes, I did</b> / <b>No, I didn\'t</b>.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Выбери правильный вопрос: «Ты проверил логи?»', options: ['Did you checked the logs?', 'Did you check the logs?', 'Do you checked the logs?', 'You did check the logs?'], answer: 1, explain: 'После did — начальная форма.' },
                    { type: 'order', prompt: 'Собери вопрос: «Он перезапустил сервис?»', words: ['Did', 'he', 'restart', 'the', 'service'], answer: 'Did he restart the service' },
                    { type: 'speaking', prompt: 'Расскажи вслух: что случилось вчера на работе?', answer: 'Yesterday the service crashed and we found the root cause. We rolled back the release and the incident was resolved.', minScore: 50 },
                ],
            },
        ],
    },
    {
        id: 6,
        title: 'Будущее: will и going to',
        goal: 'Говорить о планах и предсказаниях — планерки и обещания.',
        steps: [
            {
                title: 'Планы и решения',
                theory: '<p><b>going to</b> — заранее запланированное: <b>We are going to migrate to Kubernetes next month</b>.</p><p><b>will</b> — спонтанное решение или обещание: <b>I will check it right now</b>, <b>The backup will take two hours</b> (предсказание).</p><p>Маркеры: <b>tomorrow</b>, <b>next week</b>, <b>in two hours</b>, <b>soon</b>.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Команда заранее решила обновиться в пятницу. Как сказать?', options: ['We will update on Friday', 'We are going to update on Friday', 'We update on Friday', 'We updated on Friday'], answer: 1, explain: 'Заранее запланировано → going to.' },
                    { type: 'input', prompt: 'Вставь: «I ___ (check) it right now» — спонтанное решение.', answer: 'will check', accept: ['will check', 'will'], explain: 'Решение в момент речи → will.' },
                    { type: 'listening-audio', prompt: 'Прослушай и выбери, что произойдёт.', audio: 'We are going to migrate the database next week.', options: ['Переезд базы на следующей неделе', 'Перезапуск базы сейчас', 'Откат базы вчера', 'Удаление базы завтра'], answer: 0 },
                ],
            },
            {
                title: 'Обещания и предупреждения на дежурстве',
                theory: '<p>Фразы дежурного: <b>I will update you in an hour</b> · <b>The maintenance window will start at 23:00</b> · <b>This change may cause a short downtime</b> («может вызвать»).</p><p><b>may / might</b> — возможность: <b>The service may restart during the update</b>.</p>',
                exercises: [
                    { type: 'translate', prompt: 'Переведи: «Я сообщу тебе через час».', answer: 'I will update you in an hour', keywords: ['will', 'update', 'hour'] },
                    { type: 'choice', prompt: 'Что значит «The service may restart during the update»?', options: ['Сервис перезапустится обязательно', 'Сервис может перезапуститься во время обновления', 'Сервис перезапустился вчера', 'Сервис не перезапустится'], answer: 1 },
                    { type: 'speaking', prompt: 'Предупреди команду о плановом обновлении вслух.', answer: 'Tomorrow we are going to update the service. It may cause a short downtime. I will update you when it is done.', minScore: 50 },
                ],
            },
        ],
    },
    {
        id: 7,
        title: 'Модальные глаголы: can, could, should, must',
        goal: 'Давать указания, просить и объяснять правила — как в тикетах и на созвонах.',
        steps: [
            {
                title: 'Умение и разрешение',
                theory: '<p><b>can</b> — умею / можно: <b>I can write bash scripts</b>, <b>Can I restart the service?</b></p><p><b>could</b> — вежливее: <b>Could you send me the logs?</b></p><p>Отрицание: <b>cannot (can\'t)</b>, <b>couldn\'t</b>.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Как вежливо попросить коллегу прислать логи?', options: ['Send me the logs.', 'Could you send me the logs, please?', 'You must send the logs.', 'Logs. Send.'], answer: 1 },
                    { type: 'input', prompt: 'Вставь: «I ___ write Bash scripts» (умею).', answer: 'can' },
                    { type: 'translate', prompt: 'Переведи: «Можно перезапустить сервис?»', answer: 'Can I restart the service?', keywords: ['can', 'restart', 'service'] },
                ],
            },
            {
                title: 'Долженствование: must, should, have to',
                theory: '<p><b>must</b> — сильное правило: <b>You must change the password</b>.</p><p><b>should</b> — совет/рекомендация: <b>You should enable the firewall</b>.</p><p><b>have to</b> — вынужденность извне: <b>We have to wait for the maintenance window</b>.</p><p>В тикетах часто пишут: <b>Please make sure the backup is enabled</b> («пожалуйста, убедитесь»).</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что мягче — совет?', options: ['You must do it', 'You should do it', 'You have to do it', 'You will do it'], answer: 1, explain: 'should — рекомендация.' },
                    { type: 'listening-audio', prompt: 'Прослушай указание и выбери, что требуется.', audio: 'Please make sure the backup is enabled before the migration.', options: ['Включить бэкап перед миграцией', 'Выключить бэкап', 'Удалить бэкап', 'Восстановить бэкап'], answer: 0 },
                    { type: 'translate', prompt: 'Переведи: «Ты должен сменить пароль».', answer: 'You must change the password', keywords: ['must', 'change', 'password'] },
                ],
            },
        ],
    },
    {
        id: 8,
        title: 'Аудирование: диалоги на работе',
        goal: 'Понимать быструю речь в типичных рабочих ситуациях: стендап, инцидент, передача смены.',
        steps: [
            {
                title: 'Утренний стендап',
                theory: '<p>На стендапе отвечают по шаблону: <b>Yesterday I ... Today I am going to ... I am blocked by ...</b></p><p>Полезные слова: <b>progress</b> (прогресс), <b>blocker</b> (блокер), <b>priority</b> (приоритет), <b>deadline</b> (срок).</p><p>Слушай не каждое слово, а <b>смысл</b>: имя системы + действие + время.</p>',
                exercises: [
                    { type: 'listening-audio', prompt: 'Прослушай фразу из стендапа. Что человек сделал вчера?', audio: 'Yesterday I checked the monitoring dashboards and fixed two alerts.', options: ['Проверял дашборды и чинил алерты', 'Писал документацию', 'Устанавливал Docker', 'Отдыхал'], answer: 0 },
                    { type: 'listening-audio', prompt: 'Что человек планирует на сегодня?', audio: 'Today I am going to write the postmortem for the outage.', options: ['Написать постмортем', 'Провести митинг', 'Уйти в отпуск', 'Обновить сервер'], answer: 0 },
                    { type: 'choice', prompt: 'Что такое «blocker» на стендапе?', options: ['Задача, которая мешает двигаться дальше', 'Новая фича', 'Релиз', 'Отпуск'], answer: 0 },
                ],
            },
            {
                title: 'Разбор инцидента по телефону',
                theory: '<p>Дежурный говорит короткими фразами: <b>The service is down</b> · <b>Users are affected</b> · <b>We are investigating</b> · <b>I need more logs</b> · <b>Give me ten minutes</b>.</p><p>Вопросы: <b>How many users are affected?</b> · <b>When did it start?</b> · <b>Is it related to the release?</b></p>',
                exercises: [
                    { type: 'listening-audio', prompt: 'Прослушай доклад и ответь: сколько пользователей затронуто?', audio: 'The outage started ten minutes ago. About two hundred users are affected. We are investigating.', options: ['Two hundred users', 'Ten users', 'Two users', 'Everyone'], answer: 0 },
                    { type: 'listening-audio', prompt: 'Что просит дежурный у собеседника?', audio: 'I need more logs from the application and the database.', options: ['Логи приложения и базы', 'Новый сервер', 'Пароль', 'Кофе'], answer: 0 },
                    { type: 'translate', prompt: 'Переведи: «Сколько пользователей затронуто?»', answer: 'How many users are affected?', keywords: ['how', 'many', 'users', 'affected'] },
                ],
            },
        ],
    },
    {
        id: 9,
        title: 'Вежливые просьбы и коммуникация',
        goal: 'Просить, согласовывать окна работ, писать короткие сообщения — как в реальном дежурстве.',
        steps: [
            {
                title: 'Will you / Would you mind',
                theory: '<p>Просьбы по возрастанию вежливости:</p><p>1. <b>Can you restart it?</b> — просто, между своими.</p><p>2. <b>Could you restart it when you have a moment?</b> — вежливо (добавляем смягчение <b>when you have a moment</b>).</p><p>3. <b>Would you mind restarting it?</b> — очень вежливо (после mind — глагол с -ing).</p>',
                exercises: [
                    { type: 'choice', prompt: 'Выбери самую вежливую форму просьбы.', options: ['Retart it now!', 'Can you restart it?', 'Could you restart it when you have a moment, please?', 'You restart it.'], answer: 2 },
                    { type: 'input', prompt: 'Вставь: «Would you mind ___ (restart) the service?»', answer: 'restarting', explain: 'После mind — форма -ing.' },
                    { type: 'speaking', prompt: 'Попроси коллегу вежливо прослушать логи в микрофон.', answer: 'Could you please check the application logs when you have a moment?', minScore: 50 },
                ],
            },
            {
                title: 'Согласование окна работ',
                theory: '<p>Фразы: <b>Is it okay if we restart the service at 22:00?</b> · <b>I would like to schedule the maintenance for Friday night</b> · <b>Please confirm the maintenance window</b> · <b>Understood, I will prepare the rollback plan</b>.</p>',
                exercises: [
                    { type: 'listening-audio', prompt: 'Прослушай и выбери, о чём спрашивают.', audio: 'Is it okay if we restart the service at ten in the evening?', options: ['Можно перезапустить сервис в 22:00?', 'Сколько времени займёт рестарт?', 'Кто перезапустит сервис?', 'Почему сервис не работает?'], answer: 0 },
                    { type: 'translate', prompt: 'Переведи: «Пожалуйста, подтвердите окно работ».', answer: 'Please confirm the maintenance window', keywords: ['please', 'confirm', 'maintenance', 'window'] },
                    { type: 'order', prompt: 'Собери фразу: «Я подготовлю план отката».', words: ['I', 'will', 'prepare', 'the', 'rollback', 'plan'], answer: 'I will prepare the rollback plan' },
                ],
            },
        ],
    },
    {
        id: 10,
        title: 'Говорение: передача смены и техподдержка',
        goal: 'Проговорить живые сценарии: передача смены, ответ пользователю, эскалация.',
        steps: [
            {
                title: 'Передача смены (handover)',
                theory: '<p>Формула передачи смены: <b>Current status → Open issues → Next steps</b>.</p><p>Пример: <b>Current status: all services are up. Open issues: one alert is muted, we need to check the disk. Next steps: I will hand over to the morning team.</b></p>',
                exercises: [
                    { type: 'speaking', prompt: 'Передай смену вслух по формуле (статус → проблемы → дальше).', answer: 'Current status: all services are up. Open issues: one alert is muted and we need to check the disk. Next steps: the morning team will investigate.', minScore: 45 },
                    { type: 'listening-audio', prompt: 'Прослушай handover и ответь: что осталось сделать?', audio: 'All services are up. One task is open: we need to rotate the API key tomorrow.', options: ['Сменить API-ключ', 'Перезапустить сервис', 'Починить базу', 'Ничего'], answer: 0 },
                ],
            },
            {
                title: 'Ответ пользователю и эскалация',
                theory: '<p>Ответ пользователю: <b>Thank you for the report. Could you send the exact time and the error message? We are investigating.</b></p><p>Эскалация: <b>I need to escalate this to the on-call engineer</b> · <b>This is a critical issue, please join the incident call</b>.</p>',
                exercises: [
                    { type: 'translate', prompt: 'Переведи: «Спасибо за сообщение, мы разбираемся».', answer: 'Thank you for the report, we are investigating', keywords: ['thank', 'report', 'investigating'] },
                    { type: 'speaking', prompt: 'Ответь пользователю вслух: извинись, попроси время и текст ошибки.', answer: 'Thank you for the report. Could you send the exact time and the error message? We are investigating the issue.', minScore: 45 },
                    { type: 'speaking', prompt: 'Эскалируй проблему вслух.', answer: 'This is a critical issue. I need to escalate this to the on-call engineer right now.', minScore: 45 },
                ],
            },
        ],
    },
    {
        id: 11,
        title: 'Аудирование: алерты и мониторинг',
        goal: 'Понимать алерты и метрики на слух — то, что дежурный слушает и обсуждает каждый день.',
        steps: [
            {
                title: 'Алерты дежурному',
                theory: '<p>Типичный алерт звучит формулами: <b>The CPU usage is above ninety percent</b> · <b>The service is not responding</b> · <b>Disk space is below ten percent</b>.</p><p>Ключевые слова тревоги: <b>above</b> (выше), <b>below</b> (ниже), <b>exceeded</b> (превысил), <b>threshold</b> (порог), <b>critical</b> (критично), <b>warning</b> (предупреждение).</p><p>Слушай три вещи: <b>что</b> за метрика, <b>куда</b> ушла (выше/ниже), <b>насколько</b> срочно.</p>',
                exercises: [
                    { type: 'listening-audio', prompt: 'Прослушай алерт. Что случилось?', audio: 'The CPU usage on the web server is above ninety percent.', options: ['CPU выше 90% на веб-сервере', 'Диск заполнен', 'Сервис перезапущен', 'Память закончилась'], answer: 0 },
                    { type: 'listening-audio', prompt: 'Прослушай алерт и выбери, на что жалуется система.', audio: 'Disk space is below ten percent on the database server.', options: ['Свободное место на диске базы упало ниже 10%', 'CPU базы выше 10%', 'База не отвечает', 'Диск заменили'], answer: 0 },
                    { type: 'listening-audio', prompt: 'Что требует система?', audio: 'Memory usage exceeded the critical threshold, please check the application.', options: ['Проверить приложение — память превысила критический порог', 'Увеличить диск', 'Перезагрузить базу', 'Ничего не делать'], answer: 0 },
                    { type: 'input', prompt: 'Вставь слово: «The metric went ___ the threshold» (выше порога).', answer: 'above', accept: ['above'] },
                ],
            },
            {
                title: 'Числа и метрики на слух',
                theory: '<p>В разговорах числа звучат быстро: <b>ninety-three percent</b> (93%), <b>five hundred errors</b> (500 ошибок), <b>two gigabytes</b> (2 ГБ), <b>four hundred milliseconds</b> (400 мс).</p><p>Приём: сначала улови <b>единицу измерения</b>, потом само число. Если единица «percent» — это метрика нагрузки; «milliseconds» — задержка; «errors per minute» — частота сбоев.</p>',
                exercises: [
                    { type: 'listening-audio', prompt: 'Какое значение метрики прозвучало?', audio: 'The memory usage is ninety-three percent right now.', options: ['93%', '39%', '9%', '33%'], answer: 0 },
                    { type: 'listening-audio', prompt: 'Сколько ошибок за минуту?', audio: 'We see about four hundred errors per minute.', options: ['400', '40', '4', '4000'], answer: 0 },
                    { type: 'listening-audio', prompt: 'Какая задержка ответа?', audio: 'The response time went up to eight hundred milliseconds.', options: ['800 мс', '80 мс', '8 сек', '8000 мс'], answer: 0 },
                    { type: 'input', prompt: 'Запиши цифрами: «two gigabytes».', answer: '2', explain: '«two gigabytes» → 2 GB (в ответе достаточно числа).' },
                ],
            },
        ],
    },
    {
        id: 12,
        title: 'Аудирование: вопросы интервьюера',
        goal: 'Натренировать слух на вопросы, которые задают на техническом интервью.',
        steps: [
            {
                title: 'Типовые вопросы интервью',
                theory: '<p>Вопросы интервьюера почти всегда начинаются одинаково: <b>Can you tell me about…?</b> · <b>Have you ever worked with…?</b> · <b>How would you approach…?</b> · <b>What was the hardest…?</b></p><p>Слушая вопрос, сразу определяй его тип: <b>опыт</b> (работал ли), <b>процесс</b> (как бы ты сделал), <b>кейс</b> (расскажи случай). Ответ строится по-разному.</p>',
                exercises: [
                    { type: 'listening-audio', prompt: 'Прослушай вопрос. Что от тебя хотят?', audio: 'Can you tell me about your experience with Docker?', options: ['Рассказать об опыте с Docker', 'Купить Docker', 'Сравнить цены', 'Починить Docker сейчас'], answer: 0 },
                    { type: 'listening-audio', prompt: 'Какой это тип вопроса?', audio: 'How would you approach troubleshooting a slow database?', options: ['Процесс: как бы ты подошёл к диагностике', 'Опыт: работал ли ты раньше', 'Кейс: расскажи случай'], answer: 0, explain: '«How would you approach» — спрашивают про подход/процесс.' },
                    { type: 'listening-audio', prompt: 'Прослушай и выбери верный смысл.', audio: 'Have you ever worked with Ansible or other configuration management tools?', options: ['Вопрос про опыт с Ansible или похожими инструментами', 'Вопрос про зарплату', 'Предложение о работе', 'Проверка английского'], answer: 0 },
                ],
            },
            {
                title: 'Ответы и уточнения',
                theory: '<p>Полезно не только понимать вопросы, но и ловить уточнения: <b>Could you give an example?</b> · <b>What exactly did you do?</b> · <b>How did you measure it?</b></p><p>Фразы-мостики для ответов: <b>In my lab I…</b> · <b>At my previous project I…</b> · <b>My approach is to…</b> · <b>Let me walk you through it…</b></p>',
                exercises: [
                    { type: 'listening-audio', prompt: 'Что просит интервьюер?', audio: 'Could you give an example from your practice?', options: ['Пример из практики', 'Расписание', 'Пароль от сервера', 'Ссылку на курс'], answer: 0 },
                    { type: 'speaking', prompt: 'Ответь вслух примером из практики: лаборатория, инцидент, инструмент.', answer: 'In my lab I deployed a small application with Docker and Nginx. When the service was down, I checked the logs and fixed the connection to the database.', minScore: 45 },
                    { type: 'translate', prompt: 'Переведи: «Позвольте, я покажу шаг за шагом».', answer: 'Let me walk you through it', keywords: ['let', 'walk', 'through'] },
                ],
            },
        ],
    },
    {
        id: 13,
        title: 'Аудирование: совещания и договорённости',
        goal: 'Понимать рабочие созвоны: кто что обещает и какие решения приняты.',
        steps: [
            {
                title: 'Фразы совещаний',
                theory: '<p>На созвонах важно уловить <b>решения</b> и <b>обещания</b>: <b>Let\'s agree on…</b> (давай договоримся) · <b>I will take care of it</b> (я займусь) · <b>We decided to…</b> (мы решили) · <b>Action items</b> (задачи после встречи).</p><p>Вопросы на созвоне: <b>Can everyone hear me?</b> · <b>Any questions so far?</b> · <b>Who is taking this one?</b></p>',
                exercises: [
                    { type: 'listening-audio', prompt: 'Прослушай фразу с созвона. Кто что обещает?', audio: 'I will take care of the certificate renewal and notify the team.', options: ['Обновить сертификат и сообщить команде', 'Обновить базу', 'Организовать праздник', 'Отменить деплой'], answer: 0 },
                    { type: 'listening-audio', prompt: 'О чём договорились?', audio: 'We decided to postpone the release until Friday and freeze the changes.', options: ['Перенести релиз на пятницу и заморозить изменения', 'Отменить релиз навсегда', 'Выпустить релиз сегодня', 'Ускорить релиз'], answer: 0 },
                    { type: 'listening-audio', prompt: 'Что значит «action item»?', audio: 'Please write down your action items before we finish the meeting.', options: ['Задача с владельцем после встречи', 'Пункт меню', 'Технический сбой', 'Перерыв в совещании'], answer: 0 },
                ],
            },
            {
                title: 'Договорённости и дедлайны',
                theory: '<p>Числа в дедлайнах: <b>by Friday</b> (к пятнице), <b>in two hours</b> (через 2 часа), <b>end of day (EOD)</b> — конец рабочего дня, <b>EOW</b> — конец недели.</p><p>Глаголы-обещания: <b>will do</b>, <b>going to send</b>, <b>plan to update</b>. Отличай обещание <b>сделать</b> от обещания <b>сообщить</b> результат: «I will update you» — сообщу, а не «сделаю сам».</p>',
                exercises: [
                    { type: 'listening-audio', prompt: 'К какому сроку всё должно быть готово?', audio: 'Please finish the server migration by end of day Friday.', options: ['К концу дня пятницы', 'Через час', 'В понедельник утром', 'К концу месяца'], answer: 0 },
                    { type: 'listening-audio', prompt: 'Что именно обещает говорящий?', audio: 'I will update you as soon as the backup finishes.', options: ['Сообщить, как только закончится бэкап', 'Сделать бэкап сам', 'Отменить бэкап', 'Проверить диск'], answer: 0, explain: '«I will update you» — обещание сообщить результат.' },
                    { type: 'translate', prompt: 'Переведи: «Давай договоримся о сроке».', answer: 'Let us agree on the deadline', keywords: ['agree', 'deadline'] },
                    { type: 'speaking', prompt: 'Скажи вслух: принял задачу и назвал срок.', answer: 'I will take care of it and update the team by the end of the day.', minScore: 45 },
                ],
            },
        ],
    },
];

// Входное тестирование по английскому: 12 заданий от A0 до B1.
const ENGLISH_PLACEMENT = {
    title: 'Входное тестирование по английскому',
    intro: '12 заданий: лексика, грамматика, аудирование. Определим твой уровень и стартовый урок — курс станет короче.',
    levels: [
        { min: 0, name: 'A0 — Beginner', startLesson: 1, comment: 'Начинаем с самого начала — to be и базовые вопросы. Через 13 уроков будет уверенный технический английский.' },
        { min: 35, name: 'A1 — Elementary', startLesson: 3, comment: 'Основы знакомы — начни с Present Simple и IT-лексики, аудирование подтянется по пути.' },
        { min: 60, name: 'A2 — Pre-Intermediate', startLesson: 7, comment: 'Хорошая база: переходи к модальным глаголам, аудированию диалогов и говорению.' },
        { min: 85, name: 'B1 — Intermediate', startLesson: 10, comment: 'Сильный уровень: сразу к передаче смены, аудированию интервью и живым диалогам.' },
    ],
    questions: [
        { type: 'choice', prompt: '«Я — системный администратор».', options: ['I a system administrator', 'I am a system administrator', 'I is a system administrator'], answer: 1 },
        { type: 'input', prompt: 'Вставь форму to be: «She ___ a student.»', answer: 'is' },
        { type: 'choice', prompt: 'Как спросят «Как тебя зовут?»', options: ['What is your name?', 'Where is your name?', 'How is your name?'], answer: 0 },
        { type: 'input', prompt: 'Вставь правильную форму: «He ___ (deploy) new versions on Fridays.»', answer: 'deploys' },
        { type: 'choice', prompt: '«Он не использует Jenkins».', options: ['He not uses Jenkins', 'He doesn\'t use Jenkins', 'He don\'t use Jenkins'], answer: 1 },
        { type: 'listening-audio', prompt: 'Прослушай и выбери правильный ответ.', audio: 'Do you work with Linux servers?', options: ['Yes, I do.', 'No, I am not.', 'I work with Linux.'], answer: 0 },
        { type: 'input', prompt: 'Поставь в прошедшее время: «We ___ (find) the root cause.»', answer: 'found' },
        { type: 'choice', prompt: 'Команда заранее решила обновиться в пятницу. Как сказать?', options: ['We are going to update on Friday.', 'We update on Friday yesterday.', 'We will updated on Friday.'], answer: 0 },
        { type: 'choice', prompt: 'Как вежливо попросить коллегу прислать логи?', options: ['Could you send me the logs, please?', 'Send logs now!', 'You send logs.'], answer: 0 },
        { type: 'translate', prompt: 'Переведи: «Мы откатили релиз».', answer: 'We rolled back the release', keywords: ['rolled', 'back', 'release'] },
        { type: 'listening-audio', prompt: 'Прослушай доклад и ответь: когда начнутся работы?', audio: 'The maintenance window will start at eleven thirty tonight.', options: ['В 23:30 сегодня', 'В 11:30 утра', 'Завтра утром'], answer: 0 },
        { type: 'listening-audio', prompt: 'Что просит говорящий?', audio: 'I need more logs from the application and the database.', options: ['Больше логов приложения и базы', 'Новый сервер', 'Пароль от базы'], answer: 0 },
    ],
};

// Экзамен по английскому: 5 секций, как на языковом экзамене.
const ENGLISH_EXAM = {
    title: 'Экзамен по английскому: аудирование, чтение, грамматика, лексика, говорение',
    intro: 'Экзамен из пяти секций. Сначала проверяется понимание речи на слух, затем чтение технического текста, грамматика, лексика и в конце — говорение. На каждый вопрос одна попытка.',
    passScore: 60,
    sections: [
        {
            id: 'listening',
            title: 'Секция 1. Аудирование (Listening)',
            instructions: 'Прослушай фразу и выбери правильный ответ. Каждую фразу можно прослушать несколько раз, но ответ принимается один.',
            questions: [
                { type: 'listening-audio', prompt: 'Что произошло?', audio: 'The deployment failed because the database connection timed out.', options: ['Деплой упал из-за таймаута базы', 'Деплой прошёл успешно', 'Базу обновили', 'Приложение удалили'], answer: 0 },
                { type: 'listening-audio', prompt: 'Что просит говорящий?', audio: 'Could you restart the service and check the logs after that?', options: ['Перезапустить сервис и проверить логи', 'Удалить логи', 'Обновить сервис завтра', 'Остановить базу'], answer: 0 },
                { type: 'listening-audio', prompt: 'Когда начнутся работы?', audio: 'The maintenance window will start at eleven thirty tonight.', options: ['В 23:30 сегодня', 'В 11:30 утра', 'В 23:00', 'Завтра в полдень'], answer: 0 },
                { type: 'listening-audio', prompt: 'Сколько серверов затронуто?', audio: 'Three servers are affected by the outage. Two are already restored.', options: ['Три, из них два восстановлены', 'Два, оба восстановлены', 'Пять', 'Один'], answer: 0 },
                { type: 'listening-audio', prompt: 'Что решили сделать?', audio: 'We found the root cause and we are going to roll back the release.', options: ['Откатить релиз', 'Выпустить новый релиз', 'Перезагрузить сервер', 'Остановить мониторинг'], answer: 0 },
                { type: 'listening-audio', prompt: 'Что означает фраза?', audio: 'I will update you in an hour, the incident is under control.', options: ['Инцидент под контролем, сообщу через час', 'Инцидент не решён', 'Я ухожу с работы', 'Нужно ещё два часа'], answer: 0 },
            ],
        },
        {
            id: 'reading',
            title: 'Секция 2. Чтение (Reading)',
            instructions: 'Прочитай короткий отчёт об инциденте и ответь на вопросы.',
            questions: [
                { type: 'choice', prompt: 'Текст: «At 14:10 the application stopped responding. Users reported 502 errors. The on-call engineer checked the logs and found that the database was unreachable. The team restored the database at 14:35 and the service returned to normal.» — Что стало причиной сбоя?', options: ['Недоступная база данных', 'Ошибка в коде', 'Переполненный диск', 'Утечка памяти'], answer: 0 },
                { type: 'choice', prompt: 'Текст тот же. Сколько длился инцидент?', options: ['25 минут', '10 минут', '2 часа', '1 час'], answer: 0, explain: '14:10 → 14:35 = 25 минут.' },
                { type: 'choice', prompt: 'Текст тот же. Кто диагностировал проблему?', options: ['Дежурный инженер', 'Пользователи', 'Разработчик', 'База данных'], answer: 0 },
                { type: 'input', prompt: 'Текст тот же. Какие ошибки видели пользователи? (одно слово)', answer: '502', explain: '502 errors.' },
                { type: 'choice', prompt: 'Текст тот же. Что означает «the service returned to normal»?', options: ['Сервис вернулся в норму', 'Сервис удалили', 'Сервис замедлился', 'Сервис перезапустили дважды'], answer: 0 },
            ],
        },
        {
            id: 'grammar',
            title: 'Секция 3. Грамматика (Grammar)',
            instructions: 'Выбери правильную форму.',
            questions: [
                { type: 'choice', prompt: 'She ___ the logs every morning.', options: ['check', 'checks', 'checking', 'is check'], answer: 1 },
                { type: 'choice', prompt: 'The server ___ at 14:10 yesterday.', options: ['crash', 'crashed', 'crashing', 'crashes'], answer: 1 },
                { type: 'choice', prompt: 'We ___ going to migrate next week.', options: ['is', 'are', 'am', 'be'], answer: 1 },
                { type: 'choice', prompt: 'Did you ___ the logs?', options: ['checked', 'check', 'checking', 'checks'], answer: 1, explain: 'После did — начальная форма.' },
                { type: 'choice', prompt: 'I ___ write Bash scripts (умею).', options: ['can', 'must', 'should', 'need'], answer: 0 },
                { type: 'choice', prompt: 'You ___ change the default password (сильное требование).', options: ['could', 'must', 'may', 'might'], answer: 1 },
                { type: 'choice', prompt: '___ you send me the logs, please?', options: ['Could', 'Is', 'Does', 'Was'], answer: 0 },
                { type: 'input', prompt: 'Вставь: «We ___ (find) the root cause yesterday.»', answer: 'found' },
            ],
        },
        {
            id: 'vocabulary',
            title: 'Секция 4. Лексика (Vocabulary)',
            instructions: 'Переведи или выбери правильное значение.',
            questions: [
                { type: 'translate', prompt: 'Переведи: «Мы откатили релиз».', answer: 'We rolled back the release', keywords: ['rolled', 'back', 'release'] },
                { type: 'translate', prompt: 'Переведи: «Сервис не работает».', answer: 'The service is down', keywords: ['service', 'down'] },
                { type: 'choice', prompt: 'Что такое «postmortem»?', options: ['Разбор инцидента после восстановления', 'Экстренный звонок', 'Новый сервер', 'Резервная копия'], answer: 0 },
                { type: 'input', prompt: 'Вставь слово: «___ prevents data loss» (резервное копирование).', answer: 'backup', accept: ['backup', 'a backup'] },
                { type: 'translate', prompt: 'Переведи: «Сколько времени займёт обновление?»', answer: 'How long will the update take?', keywords: ['how', 'long', 'update', 'take'] },
                { type: 'choice', prompt: 'Что значит «downtime»?', options: ['Время простоя', 'Скорость сети', 'Ночная смена', 'Резервный сервер'], answer: 0 },
            ],
        },
        {
            id: 'speaking',
            title: 'Секция 5. Говорение (Speaking)',
            instructions: 'Прочитай фразу вслух с микрофоном. Оценивается схожесть с эталоном — говори чётко.',
            questions: [
                { type: 'speaking', prompt: 'Представься: имя, город, роль.', answer: 'My name is Artem. I am from Saratov. I am a system administrator.', minScore: 50 },
                { type: 'speaking', prompt: 'Опиши инцидент в прошедшем времени.', answer: 'Yesterday the service crashed. I checked the logs and found the root cause. We restored the service.', minScore: 45 },
                { type: 'speaking', prompt: 'Согласуй окно работ вежливо.', answer: 'Could we schedule the maintenance window for Friday night, please?', minScore: 45 },
                { type: 'speaking', prompt: 'Передай смену одной фразой.', answer: 'All services are up. One alert is muted. The next shift will check the disk.', minScore: 45 },
            ],
        },
    ],
};
