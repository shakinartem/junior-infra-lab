// Диалоги с «носителем»: интерактивный тренажёр говорения по-английски.
// Сценарий ведёт виртуальный собеседник: его реплики озвучивает Speech (EN-голос),
// пользователь отвечает в микрофон, после каждой реплики — живая реакция и балл
// по смыслу, в конце — разбор ошибок: что прозвучало, каких слов не хватало,
// насколько чётко распознана речь, и фразы для повторной отработки.
//
// Важно: это сценарный тренажёр — он работает офлайн, без внешних сервисов.
// Реплики собеседника фиксированы (7 сценариев), «мозг» — правила по ключевым
// словам. Полноценный разговор с настоящей LLM потребовал бы внешнего API-ключа
// — он сюда намеренно не подключён, чтобы ничего не отправлялось в интернет.

const DIALOGUES = [
    {
        id: 'standup',
        title: 'Утренний стендап',
        level: 'A2 · Pre-Intermediate',
        icon: '☕',
        scene: 'Ты в команде эксплуатации. Каждое утро — короткий стендап: что сделал, что делаешь, что мешает.',
        goal: 'Рассказать статус, назвать план на день и согласиться на задачу.',
        turns: [
            {
                bot: 'Good morning! How did the deployment go last night?',
                ru: 'Доброе утро! Как прошёл ночной деплой?',
                hint: 'Скажи, что деплой прошёл хорошо, и добавь конкретику: проверил сервисы или логи.',
                keywords: ['deployment', 'well', 'checked', 'services'],
                sample: 'The deployment went well. I checked the services and everything is stable.',
                reactGood: 'Nice, glad to hear it!',
                reactBad: 'Hmm, sorry — I did not catch that. Could you say it again, a bit clearer?',
            },
            {
                bot: 'Great. What are you going to work on today?',
                ru: 'Отлично. Чем займёшься сегодня?',
                hint: 'Назови планы: алерты, логи, документация. Формула: Today I am going to ...',
                keywords: ['today', 'going', 'alerts', 'logs'],
                sample: 'Today I am going to check the alerts and review the application logs.',
                reactGood: 'Sounds like a solid plan.',
                reactBad: 'Sorry, I missed the plan. What are you going to work on?',
            },
            {
                bot: 'Are you blocked by anything right now?',
                ru: 'Есть что-то, что тебя блокирует?',
                hint: 'Если блокеров нет — скажи прямо. Если есть — назови: waiting for / need access to ...',
                keywords: ['blockers', 'no', 'waiting', 'need'],
                sample: 'No, I am not blocked. Everything I need is available.',
                reactGood: 'Perfect, thanks for the update.',
                reactBad: 'Let me rephrase: do you have any blockers or problems right now?',
            },
            {
                bot: 'Nice. Can you also review the pull request from the backend team today?',
                ru: 'Заодно глянешь пул-реквест от бэкенд-команды сегодня?',
                hint: 'Согласись и скажи, когда сделаешь. Формула: Sure, I will ... after ...',
                keywords: ['pull request', 'pr', 'review', 'will'],
                sample: 'Sure, I will review the pull request right after the standup.',
                reactGood: 'Thanks, that helps a lot.',
                reactBad: 'Sorry — will you have time to review that pull request today?',
            },
            {
                bot: 'After the standup, could you join the incident review call at eleven?',
                ru: 'После стендапа зайдёшь на разбор инцидента в одиннадцать?',
                hint: 'Подтверди и попроси ссылку на созвон.',
                keywords: ['yes', 'join', 'eleven', 'link'],
                sample: 'Yes, I will join at eleven. Could you send me the link?',
                reactGood: 'Sure, I will send the invitation right away. See you there!',
                reactBad: 'Okay, one more time: can you join the incident review at eleven?',
            },
        ],
    },
    {
        id: 'incident-call',
        title: 'Созвон по инциденту',
        level: 'B1 · Intermediate',
        icon: '🚨',
        scene: 'Продакшн-инцидент: сервис оформления заказов недоступен. Ты дежурный инженер, на линии — менеджер инцидента. Говори коротко и по делу.',
        goal: 'Доложить об инциденте: что случилось, масштаб, время, действия и сроки.',
        turns: [
            {
                bot: 'We have an alert about the checkout service. What is happening right now?',
                ru: 'У нас алерт по сервису оформления заказов. Что происходит сейчас?',
                hint: 'Доложи: сервис недоступен, пользователи видят ошибки 502.',
                keywords: ['service', 'down', 'errors', 'users'],
                sample: 'The checkout service is down. Users are getting 502 errors.',
                reactGood: 'Understood. Go on.',
                reactBad: 'Say again, please: what exactly is happening with the service?',
            },
            {
                bot: 'How many users are affected?',
                ru: 'Сколько пользователей затронуто?',
                hint: 'Назови число или долю: about two hundred users / ten percent of traffic.',
                keywords: ['users', 'affected', 'hundred', 'percent'],
                sample: 'About two hundred users are affected — about ten percent of the traffic.',
                reactGood: 'Okay, that is significant but manageable.',
                reactBad: 'I need the scale: how many users are affected?',
            },
            {
                bot: 'When did it start?',
                ru: 'Когда это началось?',
                hint: 'Назови время: It started about ten minutes ago, at fourteen ten.',
                keywords: ['started', 'minutes', 'ago', 'at'],
                sample: 'It started about ten minutes ago, around fourteen ten.',
                reactGood: 'Good, the timeline is clear.',
                reactBad: 'When did the outage start? Give me the time.',
            },
            {
                bot: 'Is it related to the release from this morning?',
                ru: 'Это связано с релизом сегодня утром?',
                hint: 'Дай гипотезу и действия: it may be related, we are checking / preparing a rollback.',
                keywords: ['release', 'checking', 'rollback', 'may'],
                sample: 'It may be related to the release. We are checking the connection and preparing a rollback.',
                reactGood: 'Agreed, prepare the rollback as a safety net.',
                reactBad: 'Could it be related to the release? What are you checking?',
            },
            {
                bot: 'What do you need from me right now?',
                ru: 'Что тебе нужно от меня прямо сейчас?',
                hint: 'Попроси конкретно: доступ, логи базы, помощь другого инженера.',
                keywords: ['help', 'logs', 'access', 'database'],
                sample: 'I need access to the production database logs and one more engineer for the investigation.',
                reactGood: 'Done, I am granting the access and pinging the backup engineer.',
                reactBad: 'What do you need? Logs, access, people?',
            },
            {
                bot: 'When will you update the team?',
                ru: 'Когда сообщишь команде обновление?',
                hint: 'Обещай срок: I will update the team in fifteen minutes.',
                keywords: ['update', 'minutes', 'fifteen', 'will'],
                sample: 'I will update the team in fifteen minutes, or earlier if we find the root cause.',
                reactGood: 'Perfect. The channel is yours at fifteen minutes. Good luck!',
                reactBad: 'Give me a concrete time for the next update.',
            },
        ],
    },
    {
        id: 'handover',
        title: 'Передача смены',
        level: 'A2/B1 · Pre-Intermediate',
        icon: '🔄',
        scene: 'Ты сдаёшь ночную смену дневному инженеру. Формула передачи: статус → открытые проблемы → план.',
        goal: 'Передать смену по формуле и не потерять ни одного открытого вопроса.',
        turns: [
            {
                bot: 'Hi! I am taking over the shift. What is the current status?',
                ru: 'Привет! Я принимаю смену. Какой сейчас статус?',
                hint: 'Скажи про статус: все сервисы работают и стабильны.',
                keywords: ['status', 'services', 'up', 'stable'],
                sample: 'Current status: all services are up and stable.',
                reactGood: 'Good start. Any issues?',
                reactBad: 'Sorry, what is the current status of the services?',
            },
            {
                bot: 'Any open issues I should know about?',
                ru: 'Есть открытые проблемы, о которых мне стоит знать?',
                hint: 'Назови проблему: один алерт, диск заполняется, нужно проверить.',
                keywords: ['open', 'issue', 'disk', 'alert'],
                sample: 'There is one open issue: the disk on the web server is filling up.',
                reactGood: 'Got it, I will watch the disk.',
                reactBad: 'Do you have any open issues or alerts?',
            },
            {
                bot: 'Okay. What did you already try?',
                ru: 'Понял. Что ты уже попробовал?',
                hint: 'Скажи в Past Simple: I checked the logs and cleaned the temporary files.',
                keywords: ['checked', 'logs', 'cleaned', 'try'],
                sample: 'I checked the logs and cleaned the temporary files, but I did not find the root cause yet.',
                reactGood: 'Good work, that narrows it down.',
                reactBad: 'What have you tried so far to fix it?',
            },
            {
                bot: 'What is the plan for the next steps?',
                ru: 'Какой план на следующие шаги?',
                hint: 'План: monitor the disk, plan a cleanup for tomorrow.',
                keywords: ['plan', 'monitor', 'cleanup', 'tomorrow'],
                sample: 'The plan is to monitor the disk tonight and plan a cleanup for tomorrow.',
                reactGood: 'Sounds good. Anything else?',
                reactBad: 'What are the next steps in your plan?',
            },
            {
                bot: 'Anything else I need to remember?',
                ru: 'Что-то ещё, о чём мне нужно помнить?',
                hint: 'Последние мелочи: один алерт заглушён, бэкенд-команда дежурит.',
                keywords: ['remember', 'muted', 'on-call', 'team'],
                sample: 'Please remember: one alert is muted, and the backend team is on call tonight.',
                reactGood: 'Noted. Thanks for the detailed handover — have a good rest!',
                reactBad: 'Anything special I should remember about tonight?',
            },
        ],
    },
    {
        id: 'interview',
        title: 'Собеседование: Junior DevOps',
        level: 'B1 · Intermediate',
        icon: '💼',
        scene: 'Техническое интервью на Junior DevOps. Отвечай коротко: 2–3 предложения на вопрос, с конкретикой.',
        goal: 'Пройти классическое интервью: о себе, мотивация, инструменты, кейс, вопросы работодателю.',
        turns: [
            {
                bot: 'Welcome! Could you tell me a little about yourself?',
                ru: 'Здравствуйте! Расскажите немного о себе.',
                hint: 'Имя, роль, стек: student, junior system administrator, Linux, Docker.',
                keywords: ['name', 'student', 'administrator', 'linux'],
                sample: 'My name is Artem. I am a student and a junior system administrator. I work with Linux and Docker every day.',
                reactGood: 'Thank you. Now a few technical questions.',
                reactBad: 'Could you introduce yourself: who you are and what you work with?',
            },
            {
                bot: 'Why do you want to work in DevOps?',
                ru: 'Почему вы хотите работать в DevOps?',
                hint: 'Мотивация: automation, infrastructure as code, интерес к системам.',
                keywords: ['devops', 'automation', 'infrastructure', 'interested'],
                sample: 'I am interested in automation and infrastructure as code. In DevOps I can build reliable systems and see the result immediately.',
                reactGood: 'Clear motivation, thank you.',
                reactBad: 'Why DevOps specifically? What attracts you to it?',
            },
            {
                bot: 'What tools do you use in your daily work?',
                ru: 'Какими инструментами вы пользуетесь в работе?',
                hint: 'Назови стек: Docker, Ansible, Bash, Prometheus/Grafana.',
                keywords: ['docker', 'ansible', 'bash', 'monitoring'],
                sample: 'I use Docker for containers, Ansible for configuration management, Bash for small scripts and Prometheus with Grafana for monitoring.',
                reactGood: 'A solid junior stack.',
                reactBad: 'Which tools and technologies do you use day to day?',
            },
            {
                bot: 'Tell me about a problem you solved recently.',
                ru: 'Расскажите о проблеме, которую вы недавно решили.',
                hint: 'История: сервис упал → логи → первопричина → фикс. Past Simple.',
                keywords: ['incident', 'logs', 'root cause', 'fixed'],
                sample: 'Recently the service went down. I checked the logs, found the root cause in the database connection, and fixed it.',
                reactGood: 'Good structured answer.',
                reactBad: 'Describe one real problem: what happened and how you fixed it.',
            },
            {
                bot: 'How do you learn new technologies?',
                ru: 'Как вы изучаете новые технологии?',
                hint: 'Практика + лаборатория + документация.',
                keywords: ['practice', 'lab', 'documentation', 'read'],
                sample: 'I learn by practice: I build a lab at home, read the official documentation and try to break and fix things.',
                reactGood: 'That is the right approach.',
                reactBad: 'How do you usually learn something new?',
            },
            {
                bot: 'Do you have any questions for us?',
                ru: 'Есть ли у вас вопросы к нам?',
                hint: 'Спроси про команду и дежурства: on-call process, team structure.',
                keywords: ['questions', 'team', 'on-call', 'process'],
                sample: 'Yes. How does your on-call process work, and what does the team structure look like?',
                reactGood: 'Good questions. We will cover the on-call process in the next interview. Thank you!',
                reactBad: 'Any questions about the team or the process?',
            },
        ],
    },
    {
        id: 'ticket-user',
        title: 'Пользователь с проблемой',
        level: 'A2 · Pre-Intermediate',
        icon: '🎫',
        scene: 'В поддержку пришёл пользователь: приложение не работает. Твоя задача — уточнить детали и дать сроки.',
        goal: 'Собрать детали проблемы и вежливо назвать сроки решения.',
        turns: [
            {
                bot: 'Hi, my application is not working. Can you help me?',
                ru: 'Здравствуйте, моё приложение не работает. Можете помочь?',
                hint: 'Поздоровайся и уточни: когда началось и какой текст ошибки.',
                keywords: ['hello', 'when', 'error', 'started'],
                sample: 'Hello. Could you tell me when it started and what error message you see?',
                reactGood: 'Sure. It started this morning.',
                reactBad: 'Of course I can help. What exactly do you see on the screen?',
            },
            {
                bot: 'It started this morning. I see an error 500 on the screen.',
                ru: 'Началось сегодня утром. На экране ошибка 500.',
                hint: 'Поблагодари, повтори деталь и скажи, что проверишь бэкенд-логи.',
                keywords: ['error', 'thank', 'check', 'logs'],
                sample: 'Thank you, I see the error 500. I will check the backend logs right now.',
                reactGood: 'Okay, thank you.',
                reactBad: 'So what will you do with the error 500?',
            },
            {
                bot: 'How long will it take?',
                ru: 'Сколько времени это займёт?',
                hint: 'Дай срок и обещай апдейт: give me ten minutes, I will update you.',
                keywords: ['minutes', 'update', 'time', 'will'],
                sample: 'Give me ten minutes, and I will update you as soon as I find something.',
                reactGood: 'Okay, I will wait.',
                reactBad: 'How long should I wait for the fix?',
            },
            {
                bot: 'Is it safe to keep working or should I stop?',
                ru: 'Мне можно продолжать работать или нужно остановиться?',
                hint: 'Дай понятный ответ: safe to view data, but wait with new changes.',
                keywords: ['safe', 'wait', 'data', 'changes'],
                sample: 'It is safe to view your existing data, but please wait with new changes.',
                reactGood: 'Understood, I will wait.',
                reactBad: 'Can I continue working or is it risky?',
            },
            {
                bot: 'Thanks for the help!',
                ru: 'Спасибо за помощь!',
                hint: 'Вежливый финал: you are welcome + апдейт по тикету.',
                keywords: ['welcome', 'ticket', 'update', 'resolve'],
                sample: 'You are welcome. I will update the ticket when the issue is resolved.',
                reactGood: 'Perfect. Have a nice day!',
                reactBad: 'Thank you too — will you tell me when it is fixed?',
            },
        ],
    },
    {
        id: 'maintenance',
        title: 'Согласование окна работ',
        level: 'B1 · Intermediate',
        icon: '🛠️',
        scene: 'С командой бэкенда согласовываешь окно работ по обновлению базы данных.',
        goal: 'Договориться о времени, длительности и запасном плане.',
        turns: [
            {
                bot: 'We plan to upgrade the database next week. What window works for you?',
                ru: 'Мы планируем обновить базу на следующей неделе. Какое окно тебе подходит?',
                hint: 'Предложи ночь выходного дня: I would prefer a night window on the weekend.',
                keywords: ['window', 'night', 'weekend', 'prefer'],
                sample: 'I would prefer a night window on the weekend, when the traffic is low.',
                reactGood: 'Good, a weekend night works for us too.',
                reactBad: 'Which time window is comfortable for you?',
            },
            {
                bot: 'How long do you need?',
                ru: 'Сколько времени тебе нужно?',
                hint: 'Назови длительность с запасом: about two hours including verification.',
                keywords: ['hours', 'two', 'including', 'verification'],
                sample: 'We need about two hours, including the verification and the smoke tests.',
                reactGood: 'Two hours is fine.',
                reactBad: 'How much time do you need for the upgrade?',
            },
            {
                bot: 'Is a short downtime acceptable?',
                ru: 'Короткий простой допустим?',
                hint: 'Согласись с условием: acceptable if we notify the users in advance.',
                keywords: ['downtime', 'acceptable', 'notify', 'users'],
                sample: 'A short downtime is acceptable if we notify the users in advance.',
                reactGood: 'We will send the notification to all users.',
                reactBad: 'Can we take a short downtime during the window?',
            },
            {
                bot: 'What should we prepare before the maintenance?',
                ru: 'Что нужно подготовить до начала работ?',
                hint: 'Бэкап и план отката: fresh backup and a rollback plan, tested on staging.',
                keywords: ['backup', 'rollback', 'test', 'staging'],
                sample: 'Please prepare a fresh backup and a rollback plan, tested on the staging server.',
                reactGood: 'Agreed, we will test everything on staging first.',
                reactBad: 'What preparations do you expect from our side?',
            },
            {
                bot: 'Who will be on call during the window?',
                ru: 'Кто будет на связи во время окна работ?',
                hint: 'Скажи, кто дежурит и что будешь доступен: the on-call engineer will be available.',
                keywords: ['on-call', 'engineer', 'available', 'join'],
                sample: 'The on-call engineer will be available the whole time, and I will join the support.',
                reactGood: 'Great, that gives us full coverage.',
                reactBad: 'Who will be available during the maintenance?',
            },
            {
                bot: 'Great, please confirm the plan by email.',
                ru: 'Отлично, подтверди план письмом на почту.',
                hint: 'Подтверди и назови срок: I will send the confirmation email today.',
                keywords: ['confirm', 'email', 'send', 'today'],
                sample: 'Yes, I will send the confirmation email with the plan today.',
                reactGood: 'Perfect, waiting for your email. See you at the window!',
                reactBad: 'Will you send the written confirmation?',
            },
        ],
    },
    {
        id: 'smalltalk',
        title: 'Small talk с коллегой',
        level: 'A2 · Pre-Intermediate',
        icon: '🌤️',
        scene: 'Перерыв, кофе, коллега из Лондона. Лёгкий разговор без терминов — тренировка естественной речи.',
        goal: 'Поддержать непринуждённый разговор: как дела, выходные, планы.',
        turns: [
            {
                bot: 'Hi! Long time no see. How are you doing?',
                ru: 'Привет! Давно не виделись. Как ты?',
                hint: 'Ответь и верни вопрос: I am doing well, thanks. How about you?',
                keywords: ['good', 'thanks', 'you', 'well'],
                sample: 'Hi! I am doing well, thanks. How about you?',
                reactGood: 'Not bad, thanks for asking!',
                reactBad: 'Hey, how are you doing these days?',
            },
            {
                bot: 'Not bad. How was your weekend?',
                ru: 'Неплохо. Как прошли выходные?',
                hint: 'Коротко про выходные: rested, walked, studied a bit.',
                keywords: ['weekend', 'good', 'rested', 'walked'],
                sample: 'It was good. I rested a bit and walked my dog in the park.',
                reactGood: 'Sounds nice and calm.',
                reactBad: 'How was your weekend? Did you do anything fun?',
            },
            {
                bot: 'Nice. Do you still work on that Linux course?',
                ru: 'Круто. Ты всё ещё занимаешься тем курсом по Linux?',
                hint: 'Да + конкретика: practising every day, building a home lab.',
                keywords: ['course', 'yes', 'learning', 'lab'],
                sample: 'Yes, I am still learning. I practise Linux every day and build a small home lab.',
                reactGood: 'Impressive, keep it up!',
                reactBad: 'Are you still studying Linux? How is it going?',
            },
            {
                bot: 'Cool. Any plans for tonight?',
                ru: 'Здорово. Планы на вечер есть?',
                hint: 'Планы простые: study a little and rest.',
                keywords: ['plans', 'tonight', 'study', 'rest'],
                sample: 'No big plans. I will study a little and then rest with a movie.',
                reactGood: 'Sounds like a good evening.',
                reactBad: 'What are your plans for tonight?',
            },
            {
                bot: 'Well, I have to run to a meeting. See you later!',
                ru: 'Ну, мне пора на встречу. До встречи!',
                hint: 'Попрощайся и пожелай удачи: see you later, good luck.',
                keywords: ['see', 'later', 'luck', 'meeting'],
                sample: 'See you later! Good luck at the meeting.',
                reactGood: 'Thanks! See you around.',
                reactBad: 'Okay, I am off to a meeting — see you!',
            },
        ],
    },
];

const Dialogue = (() => {
    let state = null; // { id, def, turnIdx, answers: [], phase: 'turn'|'react'|'done', attempts, last, showTrans, active: true }
    let liveText = '';

    const ALL_KEY = 'sysadmin-trainer-dialogues';

    function storeResults() {
        try { return JSON.parse(localStorage.getItem(ALL_KEY)) || {}; } catch { return {}; }
    }

    function saveResult(id, avg, turnScores) {
        const all = storeResults();
        const prev = all[id] || { best: 0 };
        all[id] = {
            best: Math.max(prev.best || 0, avg),
            last: avg,
            date: new Date().toISOString().slice(0, 10),
            turns: turnScores,
        };
        try { localStorage.setItem(ALL_KEY, JSON.stringify(all)); } catch { /* ignore */ }
        return all[id];
    }

    // Чистая проверка реплики: смысл по ключевым словам + чёткость по эталону.
    function scoreTurn(turn, heard) {
        const kw = (typeof Mic !== 'undefined')
            ? Mic.scoreKeywords(turn.keywords || [], heard)
            : { score: 0, found: [], missed: turn.keywords || [] };
        const clarity = (typeof Mic !== 'undefined')
            ? Mic.scorePronunciation(turn.sample || turn.bot, heard)
            : 0;
        const min = turn.minScore || 50;
        return {
            score: kw.score,
            clarity,
            ok: kw.score >= min,
            found: kw.found,
            missed: kw.missed,
            heard: heard || '',
        };
    }

    function currentTurn() {
        return state ? state.def.turns[state.turnIdx] : null;
    }

    function average(list) {
        if (!list.length) return 0;
        return Math.round(list.reduce((a, x) => a + x.score, 0) / list.length);
    }

    // ---------- Рендер: список диалогов ----------

    function renderList() {
        const listEl = document.getElementById('dialogueList');
        const bodyEl = document.getElementById('dialogueBody');
        if (!listEl || !bodyEl) return;
        bodyEl.innerHTML = '';
        const results = storeResults();
        listEl.style.display = '';
        listEl.innerHTML = DIALOGUES.map((d) => {
            const r = results[d.id];
            const badge = r
                ? `<span class="pron-score ${r.best >= 80 ? 'good' : r.best >= 50 ? 'mid' : 'bad'}">${r.best}%</span>`
                : '';
            return `
            <button class="dialogue-card" data-dlg-open="${d.id}">
                <div class="dlg-card-head">
                    <span class="dlg-icon">${d.icon}</span>
                    <span class="dlg-title">${d.title}</span>
                    <span class="dlg-level">${d.level}</span>
                    ${badge}
                </div>
                <div class="dlg-scene">${d.scene}</div>
                <div class="dlg-meta">${d.turns.length} реплик собеседника · цель: ${d.goal}</div>
            </button>`;
        }).join('');
    }

    // ---------- Открытие диалога ----------

    function open(id) {
        const def = DIALOGUES.find((d) => d.id === id);
        if (!def) return;
        state = { id: def.id, def, turnIdx: 0, answers: [], phase: 'turn', attempts: 0, last: null, showTrans: false };
        liveText = '';
        renderList();
        const listEl = document.getElementById('dialogueList');
        if (listEl) listEl.style.display = 'none';
        renderTurn();
        speakBot();
    }

    function speakBot() {
        const turn = currentTurn();
        if (turn && typeof Speech !== 'undefined') Speech.speak(turn.bot, 'en', { chunk: true });
    }

    function esc(t) {
        return String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    // ---------- Рендер: одна реплика ----------

    function renderTurn() {
        const body = document.getElementById('dialogueBody');
        if (!body || !state) return;
        if (state.phase === 'done') return renderDone(body);
        const turn = currentTurn();
        const total = state.def.turns.length;
        const isRecording = !!liveText || state.recording;

        let reactionBlock = '';
        if (state.phase === 'react' && state.last) {
            const l = state.last;
            reactionBlock = `
                <div class="dlg-bot dlg-reaction ${l.ok ? 'good' : 'bad'}">
                    <div class="dlg-speaker">🧑‍💼 Собеседник</div>
                    <div class="dlg-line">${esc(l.ok ? turn.reactGood : turn.reactBad)}</div>
                </div>
                <div class="dlg-answer">
                    <div class="dlg-answer-score ${l.score >= (turn.minScore || 50) ? 'good' : 'bad'}">${l.score}%</div>
                    <div class="dlg-answer-detail">
                        <div class="dlg-answer-text">Ты сказал: «${esc(l.heard || '(тишина)')}»</div>
                        ${l.found.length ? `<div class="exam-found">✓ ${esc(l.found.join(', '))}</div>` : ''}
                        ${l.missed.length ? `<div class="exam-missed">✗ ${esc(l.missed.join(', '))}</div>` : ''}
                        ${l.clarity < 50 ? '<div class="dlg-note">Речь распознана нечётко — говори медленнее и ближе к микрофону.</div>' : ''}
                    </div>
                </div>`;
            if (!l.ok && state.attempts < 2) {
                reactionBlock += `
                    <div class="dlg-actions">
                        <button class="exam-answer-btn" id="dlgRetryBtn">🎤 Попробовать снова</button>
                        <button class="audio-btn ghost" id="dlgForceNextBtn">Продолжить →</button>
                    </div>`;
            } else {
                if (!l.ok) {
                    reactionBlock += `<div class="dlg-sample">Эталон: <strong>${esc(turn.sample)}</strong>
                        <button class="audio-btn" data-dlg-play-sample="1">▶</button></div>`;
                }
                reactionBlock += `
                    <div class="dlg-actions">
                        <button class="exam-answer-btn" id="dlgNextTurnBtn">${state.turnIdx + 1 >= total ? 'Завершить диалог 🏁' : 'Следующая реплика →'}</button>
                    </div>`;
            }
        }

        body.innerHTML = `
            <div class="dlg-head">
                <button class="audio-btn ghost" id="dlgListBtn">← Все диалоги</button>
                <span class="dlg-progress-label">${state.def.icon} ${state.def.title} · реплика ${state.turnIdx + 1} из ${total}</span>
            </div>
            <div class="dlg-progress-bar"><div style="width:${(state.turnIdx / total) * 100}%"></div></div>
            <div class="dlg-bot">
                <div class="dlg-speaker">🧑‍💼 Собеседник</div>
                <div class="dlg-line">${esc(turn.bot)}</div>
                ${state.showTrans ? `<div class="dlg-ru">${esc(turn.ru)}</div>` : ''}
                <div class="dlg-actions">
                    <button class="audio-btn" id="dlgPlayBtn">▶ Прослушать</button>
                    <button class="audio-btn slow" id="dlgSlowBtn">🐢 Медленно</button>
                    <button class="audio-btn" id="dlgTransBtn">${state.showTrans ? '🙈 Скрыть перевод' : '🇷🇺 Перевод'}</button>
                </div>
            </div>
            <div class="dlg-hint">💡 Подсказка: ${esc(turn.hint)}</div>
            ${reactionBlock}
            ${!reactionBlock && state.phase === 'turn' ? `
                ${isRecording ? `
                    <div class="mic-live">
                        <div class="mic-live-head"><span class="mic-pulse"></span> Слушаю… отвечай по-английски</div>
                        <div class="mic-live-text" id="micLiveText">${esc(liveText) || '…'}</div>
                        <button class="audio-btn" id="dlgMicStopBtn">Остановить</button>
                    </div>` : `
                    <div class="dlg-actions">
                        <button class="exam-answer-btn" id="dlgMicBtn">🎤 Ответить в микрофон</button>
                        <button class="audio-btn ghost" id="dlgSkipTurnBtn">Пропустить реплику</button>
                    </div>`}` : ''}
            <div class="dlg-prev">${prevAnswersSummary()}</div>`;
    }

    function prevAnswersSummary() {
        if (!state.answers.length) return '';
        return state.answers.map((a, i) => `
            <div class="dlg-prev-row">
                <span>${i + 1}.</span>
                <span class="dlg-prev-text">${esc(a.heard || '(тишина)')}</span>
                <span class="pron-score ${a.score >= 70 ? 'good' : a.score >= 50 ? 'mid' : 'bad'}">${a.score}%</span>
            </div>`).join('');
    }

    // ---------- Микрофон ----------

    function startMic() {
        if (typeof Mic === 'undefined' || !Mic.isSupported()) return;
        state.recording = true;
        liveText = '';
        renderTurn();
        if (typeof Speech !== 'undefined') Speech.stop();
        Mic.start({
            lang: 'en-US',
            onInterim: (text) => {
                liveText = text;
                const el = document.getElementById('micLiveText');
                if (el) el.textContent = text || '…';
            },
            onEnd: (finalText) => {
                state.recording = false;
                liveText = '';
                if (!state) return;
                state.attempts += 1;
                state.last = scoreTurn(currentTurn(), finalText);
                state.phase = 'react';
                renderTurn();
            },
            onError: (err) => {
                if (!state) return;
                state.recording = false;
                liveText = '';
                renderTurn();
                const notes = {
                    'not-allowed': 'Доступ к микрофону запрещён — разреши его в браузере.',
                    'no-speech': 'Речь не распознана — говори громче и ближе к микрофону.',
                    'network': 'Распознавание речи требует интернет-соединения.',
                };
                const box = document.getElementById('dialogueBody');
                if (box) {
                    const div = document.createElement('div');
                    div.className = 'voice-warn';
                    div.textContent = '🎤 ' + (notes[err] || ('Ошибка: ' + err));
                    box.prepend(div);
                    setTimeout(() => div.remove(), 7000);
                }
            },
        });
    }

    // ---------- Переходы ----------

    function continueTurn() {
        if (!state || !state.last) return;
        state.answers.push({
            score: state.last.score,
            clarity: state.last.clarity,
            ok: state.last.ok,
            heard: state.last.heard,
            missed: state.last.missed,
            found: state.last.found,
        });
        const total = state.def.turns.length;
        state.last = null;
        state.attempts = 0;
        state.turnIdx += 1;
        if (state.turnIdx >= total) return finish();
        state.phase = 'turn';
        renderTurn();
        speakBot();
    }

    function retryTurn() {
        if (!state || !state.last) return;
        // Сохраняем неудачную попытку как попытку: attempts уже увеличен в startMic.
        state.last = null;
        state.phase = 'turn';
        renderTurn();
    }

    function skipTurn() {
        if (!state) return;
        state.last = { score: 0, clarity: 0, ok: false, heard: '', found: [], missed: currentTurn().keywords || [] };
        state.attempts = 2;
        state.phase = 'react';
        renderTurn();
    }

    function finish() {
        const avg = average(state.answers);
        const result = saveResult(state.id, avg, state.answers.map((a) => a.score));
        state.phase = 'done';
        renderDone(document.getElementById('dialogueBody'), avg, result);
        if (typeof App !== 'undefined' && App.rewardDialogue) App.rewardDialogue(avg, state.id);
    }

    function verdictFor(avg) {
        if (avg >= 80) return '🏆 Отличный диалог — ты держишь разговор уверенно';
        if (avg >= 60) return '👍 Хорошо — тебя понимают, но есть что отшлифовать';
        if (avg >= 40) return '📚 Средне — смысл доходит частично, повтори фразы для отработки';
        return '🔄 Начало положено — пройди фразы ниже и попробуй диалог заново';
    }

    function renderDone(body, avg, result) {
        if (!body) return;
        const turns = state.def.turns;
        const answers = state.answers;
        const rows = answers.map((a, i) => `
            <tr>
                <td>${i + 1}</td>
                <td>${esc(turnShort(turns[i].bot))}</td>
                <td>${esc(a.heard || '(тишина)')}</td>
                <td class="${a.score >= 70 ? 'term-ok' : a.score >= 50 ? '' : 'term-err'}"><strong>${a.score}%</strong></td>
                <td>${a.missed.length ? esc(a.missed.join(', ')) : '—'}</td>
            </tr>`).join('');

        // Фразы для отработки: реплики с баллом ниже 70%.
        const weak = answers.map((a, i) => ({ a, turn: turns[i], i })).filter((x) => x.a.score < 70);
        const drill = weak.map((x) => `
            <div class="dlg-drill-row" data-drill-row="${x.i}">
                <div class="dlg-drill-text">
                    <div class="dlg-drill-sample">${esc(x.turn.sample)}</div>
                    <div class="dlg-drill-goal">За реплику №${x.i + 1}: ${esc(x.turn.ru)}</div>
                </div>
                <div class="dlg-actions">
                    <button class="audio-btn" data-dlg-play-sample="${x.i}">▶</button>
                    <button class="audio-btn slow" data-dlg-slow-sample="${x.i}">🐢</button>
                    <button class="audio-btn mic" data-dlg-drill="${x.i}">🎤</button>
                    <span class="dlg-drill-score" id="dlgDrillScore${x.i}"></span>
                </div>
            </div>`).join('');

        const allGood = weak.length === 0;
        body.innerHTML = `
            <div class="exam-result">
                <div class="dlg-head">
                    <button class="audio-btn ghost" id="dlgListBtn">← Все диалоги</button>
                    <span class="dlg-progress-label">${state.def.icon} ${state.def.title}</span>
                </div>
                <div class="exam-avg">${avg}%</div>
                <div class="exam-verdict">${verdictFor(avg)}</div>
                <div class="placement-level-badge">Лучший результат: <strong>${result.best}%</strong> · последний: ${result.last}%</div>
                <table class="exam-table">
                    <tr><th>№</th><th>Собеседник сказал</th><th>Ты ответил</th><th>Балл</th><th>Не хватило слов</th></tr>
                    ${rows}
                </table>
                <h3 class="dlg-drill-head">🔁 Разбор и отработка ошибок</h3>
                ${allGood ? '<p class="exam-sub">Все реплики прошли с хорошим баллом — отработка не нужна. Попробуй диалог уровнем выше.</p>' : drill}
                <div class="dlg-actions">
                    <button class="exam-start-btn" id="dlgAgainBtn">Пройти диалог заново</button>
                    <button class="audio-btn ghost" id="dlgListBtn2">Выбрать другой диалог</button>
                </div>
            </div>`;
    }

    function turnShort(text) {
        const t = String(text || '');
        return t.length > 46 ? t.slice(0, 43) + '…' : t;
    }

    // Отработка фразы из разбора: микрофон → оценка против эталона.
    function drillMic(idx) {
        if (typeof Mic === 'undefined' || !Mic.isSupported() || !state) return;
        const turn = state.def.turns[idx];
        if (!turn) return;
        const scoreEl = document.getElementById('dlgDrillScore' + idx);
        if (scoreEl) scoreEl.textContent = '… слушаю';
        if (typeof Speech !== 'undefined') Speech.stop();
        Mic.start({
            lang: 'en-US',
            onEnd: (finalText) => {
                const score = Mic.scorePronunciation(turn.sample, finalText);
                if (scoreEl) {
                    scoreEl.textContent = `«${finalText || '(тишина)'}» — ${score}%`;
                    scoreEl.className = 'dlg-drill-score ' + (score >= 70 ? 'good' : score >= 50 ? 'mid' : 'bad');
                }
                if (state && state.phase === 'done' && typeof App !== 'undefined' && App.rewardDrill) {
                    App.rewardDrill(score);
                }
            },
            onError: (err) => {
                if (scoreEl) scoreEl.textContent = 'Ошибка микрофона: ' + err;
            },
        });
    }

    // ---------- Роутер кликов (вызывается из общего обработчика app.js) ----------

    function handleClick(e) {
        const openBtn = e.target.closest('[data-dlg-open]');
        if (openBtn) { open(openBtn.dataset.dlgOpen); return true; }
        if (e.target.closest('#dlgListBtn') || e.target.closest('#dlgListBtn2')) { renderList(); return true; }
        if (!state) return false;
        if (e.target.closest('#dlgPlayBtn')) { speakBot(); return true; }
        if (e.target.closest('#dlgSlowBtn')) {
            const turn = currentTurn();
            if (turn && typeof Speech !== 'undefined') Speech.speak(turn.bot, 'en', { rate: 0.62 });
            return true;
        }
        if (e.target.closest('#dlgTransBtn')) { state.showTrans = !state.showTrans; renderTurn(); return true; }
        if (e.target.closest('#dlgMicBtn')) { startMic(); return true; }
        if (e.target.closest('#dlgMicStopBtn')) { if (typeof Mic !== 'undefined') Mic.stop(); return true; }
        if (e.target.closest('#dlgRetryBtn')) { retryTurn(); return true; }
        if (e.target.closest('#dlgForceNextBtn') || e.target.closest('#dlgNextTurnBtn')) { continueTurn(); return true; }
        if (e.target.closest('#dlgSkipTurnBtn')) { skipTurn(); return true; }
        if (e.target.closest('#dlgAgainBtn')) { open(state.id); return true; }
        const playSample = e.target.closest('[data-dlg-play-sample]');
        if (playSample) {
            const idx = parseInt(playSample.dataset.dlgPlaySample, 10);
            const turn = state.def.turns[idx];
            if (turn) Speech.speak(turn.sample, 'en', { chunk: true });
            return true;
        }
        const slowSample = e.target.closest('[data-dlg-slow-sample]');
        if (slowSample) {
            const idx = parseInt(slowSample.dataset.dlgSlowSample, 10);
            const turn = state.def.turns[idx];
            if (turn) Speech.speak(turn.sample, 'en', { rate: 0.62 });
            return true;
        }
        const drill = e.target.closest('[data-dlg-drill]');
        if (drill) { drillMic(parseInt(drill.dataset.dlgDrill, 10)); return true; }
        return false;
    }

    function close() {
        if (typeof Speech !== 'undefined') Speech.stop();
        if (typeof Mic !== 'undefined') Mic.stop();
        state = null;
        liveText = '';
    }

    return {
        DIALOGUES, list: () => DIALOGUES,
        open, close, renderList, renderTurn, handleClick,
        scoreTurn, loadResults: storeResults,
        isActive: () => !!state,
        getState: () => state,
    };
})();
