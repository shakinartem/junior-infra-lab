// Свободный разговор на темы (Conversation): собеседник ведёт беседу по выбранной
// теме на изучаемом языке, реагирует на твои слова и подхватывает ветки по ключевым
// словам, а после разговора показывает разбор: ошибки с правилами, метрики речи,
// транскрипт и фразы для отработки.
//
// Отличие от ДИАЛОГОВ (js/dialogue.js): там фиксированный сценарий на работу,
// здесь — свободная тема с пулом вопросов и выбором следующего вопроса по ответу.
//
// Ответ можно надиктовать в микрофон (Chrome/Edge, нужен интернет) ИЛИ напечатать
// руками — второй способ обязателен для эсперанто (у распознавания нет голоса eo)
// и удобен, когда микрофона нет. Оценка смысла — по ключевым словам, чёткость — по
// эталонной фразе; ошибки — по таблице типовых ошибок русскоговорящих (MISTAKE_RULES).
//
// Сценарные темы и эвристический разбор работают локально; AI-режим использует мост.

// Определяет, как озвучивать и распознавать речь для темы. lang: 'en' | 'eo' | 'ru'.
// ttsLang — код голоса Speech.speak; recogLang — локаль SpeechRecognition (её нет для eo).
function ttsLang(def) {
    const l = def && def.lang;
    return l === 'eo' ? 'eo' : (l === 'ru' ? 'ru' : 'en');
}
function recogLang(def) {
    const l = def && def.lang;
    return l === 'ru' ? 'ru-RU' : (l === 'eo' ? 'ru-RU' : 'en-US');
}
function langLabel(def) {
    const l = def && def.lang;
    return l === 'ru' ? 'русском' : (l === 'eo' ? 'эсперанто' : 'английском');
}

// ---- Таблица типовых ошибок: id, шаблон, как правильно, почему, примеры (для тестов) ----
const MISTAKE_RULES = [
    { id: 'i-am-agree', lang: 'en', re: /\bi (am|'m) agree\b/, fix: 'I agree', why: '«agree» — глагол, вспомогательное am не нужно.', example: 'I am agree with you', correct: 'I agree with you' },
    { id: 'i-have-years', lang: 'en', re: /\bi have \d+ years?\b/, fix: 'I am … years old', why: 'Возраст по-английски через be, а не через have.', example: 'I have 25 years', correct: 'I am 25 years old' },
    { id: 'on-the-picture', lang: 'en', re: /\bon the (picture|photo)\b/, fix: 'in the picture / in the photo', why: '«На картинке» — in, а не on (типичная калька с русского).', example: 'Look on the picture, it is a server', correct: 'Look at the picture, it is a server' },
    { id: 'in-the-weekend', lang: 'en', re: /\bin the weekend\b/, fix: 'at the weekend (BrE) / on the weekend (AmE)', why: 'Выходные — at/on, а не in.', example: 'I rest in the weekend', correct: 'I rest at the weekend' },
    { id: 'make-a-photo', lang: 'en', re: /\b(make|made|making) (a |the )?(photo|picture)\b/, fix: 'take a photo', why: '«Сделать фото» — take, не make.', example: 'I made a photo of the office', correct: 'I took a photo of the office' },
    { id: 'he-dont', lang: 'en', re: /\b(he|she|it) don'?t\b/, fix: "he / she / it doesn't", why: 'В 3-м лице единственного числа — doesn\'t.', example: "He don't work on Fridays", correct: "He doesn't work on Fridays" },
    { id: 'doesnt-past', lang: 'en', re: /\bdoesn'?t (went|did|made|took|saw|was|were|had)\b/, fix: "doesn't do / go / make / take / see", why: 'После doesn\'t — начальная форма глагола.', example: "She doesn't went to the meeting", correct: "She doesn't go to the meeting" },
    { id: 'didnt-past', lang: 'en', re: /\bdidn'?t (went|did|made|took|saw|was|were)\b/, fix: "didn't go / do / make / take / see", why: 'После didn\'t — начальная форма, прошедшее время уже в did.', example: "I didn't went home", correct: "I didn't go home" },
    { id: 'i-very-like', lang: 'en', re: /\bi very (like|love|enjoy)\b/, fix: 'I like … very much', why: '«Очень нравится» — like … very much, а не very like.', example: 'I very like Docker', correct: 'I like Docker very much' },
    { id: 'how-you-think', lang: 'en', re: /\bhow you (think|feel)\b/, fix: 'What do you think? / How do you feel?', why: 'В вопросе нужен вспомогательный do.', example: 'How you think about it?', correct: 'What do you think about it?' },
    { id: 'people-is', lang: 'en', re: /\bpeople (is|was)\b/, fix: 'people are / people were', why: '«people» — множественное число.', example: 'People is friendly here', correct: 'People are friendly here' },
    { id: 'much-countable', lang: 'en', re: /\bmuch (people|things|friends|servers|days|hours|tasks)\b/, fix: 'many people / things / friends / tasks', why: 'much — для неисчисляемых, many — для исчисляемых.', example: 'I have much tasks today', correct: 'I have many tasks today' },
    { id: 'will-can', lang: 'en', re: /\bwill can\b/, fix: 'will be able to', why: 'Два модальных глагола рядом нельзя: can → be able to.', example: 'I will can do it tomorrow', correct: 'I will be able to do it tomorrow' },
    { id: 'must-to', lang: 'en', re: /\bmust to\b/, fix: 'must … / have to …', why: 'После must — без to.', example: 'I must to check the logs', correct: 'I must check the logs' },
    { id: 'more-better', lang: 'en', re: /\bmore (better|worse|easier|harder)\b/, fix: 'better / worse / easier / harder', why: 'У этих слов уже есть сравнительная степень — «more» лишнее.', example: 'This server is more better', correct: 'This server is better' },
    { id: 'in-my-work', lang: 'en', re: /\bin my work\b/, fix: 'at work', why: '«На работе» — at work, а не in my work.', example: 'In my work I use Linux', correct: 'At work I use Linux' },
    { id: 'i-study-on', lang: 'en', re: /\bi (study|studied) on\b/, fix: 'I study at …', why: '«Учусь в вузе» — study at.', example: 'I study on the university', correct: 'I study at university' },
    { id: 'yesterday-present', lang: 'en', re: /\byesterday i (go|see|take|make|do|have|eat)\b/, fix: 'went / saw / took / made / did / had / ate', why: 'С «yesterday» нужен Past Simple.', example: 'Yesterday I go to the office', correct: 'Yesterday I went to the office' },
    { id: 'double-negative', lang: 'en', re: /\b(don'?t|didn'?t|doesn'?t)\s+\w+\s+(no|nothing|nobody|never|nowhere)\b/, fix: "… any / anything / anybody", why: 'Двойное отрицание в английском запрещено: not … any.', example: "I don't know nothing", correct: "I don't know anything" },
    { id: 'since-present', lang: 'en', re: /\bi (am|work|live|study)\b[^.]{0,30}\bsince\b/, fix: 'I have been working / living … since', why: 'Действие с «since» продолжается — нужен Present Perfect Continuous.', example: 'I work here since 2020', correct: 'I have been working here since 2020' },
];

// Наборы реакций собеседника (случайный выбор).
const CONV_REACTIONS = {
    en: {
        good: ['I see, interesting!', 'That sounds good.', 'Nice, thanks for sharing!', 'Got it, thank you.'],
        bad: ['Sorry, I did not quite catch that. Could you say it again, please?',
              'Hmm, I am not sure I understood. One more time, a bit slower?',
              'Could you repeat that? I want to make sure I get it right.'],
    },
    eo: {
        good: ['Bone! Dankon.', 'Interese! Dankon.', 'Mi komprenas vin. Dankon!', 'Tre bone!'],
        bad: ['Pardonon, mi ne komprenis. Bonvolu ripeti.', 'Bonvolu ripeti pli malrapide, mi petas.'],
    },
};

// ---- Темы для свободного разговора ----
// opener — первая реплика; questions — пул follow-up вопросов; triggers — слова в ответе
// пользователя, после которых этот вопрос становится особенно уместным (ветвление).
const CONVERSATION_TOPICS = [
    // ===== Английский =====
    {
        // Свободная беседа: вопросы генерирует настоящая модель (через локальный мост).
        // Тема видна только когда ИИ-мост запущен — см. renderList().
        id: 'ai-free', lang: 'en', icon: '🤖', title: 'Свободная беседа с ИИ', level: 'любой',
        __free: true,
        goal: 'Настоящая нейросеть ведёт беседу на любую тему, подстраивается под твой уровень и после каждой реплики исправляет ошибки. В конце — письменный разбор всего разговора.',
        vocab: [],
        opener: {
            bot: 'Hello! Let us just talk. Tell me, how are you today?',
            ru: 'Привет! Давай просто поговорим. Расскажи, как ты сегодня?',
            hint: 'Ответь 2–3 предложениями — дальше ИИ поведёт сам.',
            keywords: ['hello', 'well', 'today', 'fine'],
            sample: 'Hello! I am fine, thank you. Today I studied English and Linux.',
        },
        questions: [],
        defaultLength: 8,
    },
    {
        id: 'workday', lang: 'en', icon: '🧑💻', title: 'Мой рабочий день', level: 'A2',
        goal: 'Рассказать про свой день, задачи и перерывы — Present Simple и Past Simple.',
        vocab: [
            { en: 'schedule', ru: 'расписание' }, { en: 'task', ru: 'задача' }, { en: 'meeting', ru: 'встреча' },
            { en: 'break', ru: 'перерыв' }, { en: 'busy', ru: 'занятой' }, { en: 'deadline', ru: 'срок' },
        ],
        opener: {
            bot: 'Hi! Tell me, how was your day today?', ru: 'Привет! Расскажи, как прошёл твой день сегодня?',
            hint: 'Ответь 2–3 предложениями: был ли день занятым, что делал.',
            keywords: ['day', 'busy', 'work', 'tasks'],
            sample: 'My day was busy. I had several tasks and one short meeting in the morning.',
        },
        questions: [
            { bot: 'What did you do in the morning?', ru: 'Что ты делал утром?', hint: 'Список дел в Past Simple и Present Simple.', keywords: ['morning', 'started', 'check', 'work'], sample: 'In the morning I checked my tasks, read the messages and started with the most important one.', triggers: ['morning', 'task', 'check'] },
            { bot: 'And what are you working on right now?', ru: 'А над чем ты работаешь прямо сейчас?', hint: 'Назови текущую задачу и зачем она нужна.', keywords: ['now', 'working', 'project', 'learning'], sample: 'Right now I am working on my Linux lab and learning English for my future job in IT.', triggers: ['now', 'project', 'linux', 'study'] },
            { bot: 'How many meetings do you usually have during the day?', ru: 'Сколько встреч у тебя обычно за день?', hint: 'Число + мнение о встречах.', keywords: ['meetings', 'usually', 'one', 'two'], sample: 'I usually have one or two meetings a day, and the daily standup in the morning.', triggers: ['meeting', 'standup', 'team'] },
            { bot: 'Do you take breaks, or do you work all day without stopping?', ru: 'Ты делаешь перерывы или работаешь весь день без остановки?', hint: 'Скажи про перерывы и зачем они нужны.', keywords: ['breaks', 'rest', 'lunch', 'walk'], sample: 'I take short breaks every hour and I always have lunch away from my computer.', triggers: ['break', 'rest', 'lunch', 'tired'] },
            { bot: 'What is the best part of your day, and what is the hardest?', ru: 'Что в твоём дне самое лучшее, а что самое трудное?', hint: 'Сравни: the best part … the hardest part.', keywords: ['best', 'hardest', 'part', 'because'], sample: 'The best part is the morning when I am focused. The hardest part is staying focused after lunch.', triggers: ['best', 'worst', 'hardest', 'difficult'] },
        ],
    },
    {
        id: 'hobbies', lang: 'en', icon: '🎸', title: 'Хобби и свободное время', level: 'A2',
        goal: 'Говорить о увлечениях: как часто, почему нравится, чем занимался недавно.',
        vocab: [
            { en: 'hobby', ru: 'хобби' }, { en: 'work out', ru: 'тренироваться' }, { en: 'in my free time', ru: 'в свободное время' },
            { en: 'twice a week', ru: 'дважды в неделю' }, { en: 'to be into', ru: 'увлекаться' }, { en: 'relax', ru: 'расслабляться' },
        ],
        opener: {
            bot: 'Hi! What do you usually do in your free time?', ru: 'Привет! Что ты обычно делаешь в свободное время?',
            hint: 'Назови 1–2 увлечения и как часто ими занимаешься.',
            keywords: ['free time', 'hobby', 'usually', 'enjoy'],
            sample: 'In my free time I study Linux and walk with my dog. I also like listening to podcasts.',
        },
        questions: [
            { bot: 'How often do you do it?', ru: 'Как часто ты этим занимаешься?', hint: 'Частота: every day / twice a week / on weekends.', keywords: ['often', 'every', 'week', 'twice'], sample: 'I do it almost every day — after work, for about an hour.', triggers: ['often', 'every', 'week', 'day'] },
            { bot: 'What do you like most about it?', ru: 'Что тебе нравится в этом больше всего?', hint: 'Причина с because: расслабляет, развивает.', keywords: ['like', 'because', 'interesting', 'relax'], sample: 'I like it because it helps me relax and it is really interesting for me.', triggers: ['like', 'enjoy', 'because', 'interesting'] },
            { bot: 'Is there anything new you would like to try this year?', ru: 'Есть что-то новое, что хочется попробовать в этом году?', hint: 'Хочу попробовать: I would like to try …', keywords: ['would like', 'try', 'new', 'year'], sample: 'Yes, I would like to try climbing and maybe start playing the guitar.', triggers: ['try', 'new', 'want', 'would'] },
            { bot: 'Do you prefer doing things alone or with other people?', ru: 'Ты предпочитаешь заниматься этим один или с другими людьми?', hint: 'Сравнение: alone or with friends, и почему.', keywords: ['prefer', 'alone', 'friends', 'together'], sample: 'It depends. I prefer walking alone, but I like playing football with friends.', triggers: ['alone', 'friends', 'together', 'people'] },
            { bot: 'What did you do last weekend?', ru: 'Что ты делал в прошлые выходные?', hint: 'Past Simple: went, played, watched, walked.', keywords: ['weekend', 'went', 'watched', 'walked'], sample: 'Last weekend I walked with my dog, watched a series and studied a little.', triggers: ['weekend', 'saturday', 'sunday', 'yesterday'] },
        ],
    },
    {
        id: 'travel', lang: 'en', icon: '✈️', title: 'Путешествия', level: 'A2',
        goal: 'Рассказать о поездках: куда ездил, что понравилось, куда хочется.',
        vocab: [
            { en: 'trip', ru: 'поездка' }, { en: 'abroad', ru: 'за границей' }, { en: 'book a ticket', ru: 'купить билет' },
            { en: 'sights', ru: 'достопримечательности' }, { en: 'crowded', ru: 'людный' }, { en: 'memorable', ru: 'запоминающийся' },
        ],
        opener: {
            bot: 'Hi! Do you like travelling? Tell me about the last place you visited.',
            ru: 'Привет! Ты любишь путешествовать? Расскажи о последнем месте, где был.',
            hint: 'Место + когда + одно впечатление.',
            keywords: ['travel', 'visited', 'city', 'liked'],
            sample: 'Yes, I like travelling. Last year I visited Moscow and I liked the big parks and the metro.',
        },
        questions: [
            { bot: 'How did you travel there — by train, by plane or by car?', ru: 'Как ты туда добирался — на поезде, самолёте или машине?', hint: 'Транспорт + сколько времени заняла дорога.', keywords: ['travelled', 'train', 'plane', 'hours'], sample: 'I travelled by train. The trip took about twelve hours, but it was comfortable.', triggers: ['train', 'plane', 'car', 'bus'] },
            { bot: 'What did you like most about that place?', ru: 'Что тебе понравилось там больше всего?', hint: 'Понравилось: еда, люди, архитектура.', keywords: ['liked', 'most', 'food', 'people'], sample: 'I liked the atmosphere most of all. The people were friendly and the food was great.', triggers: ['liked', 'best', 'architecture', 'food'] },
            { bot: 'Do you prefer big cities or quiet places? Why?', ru: 'Ты предпочитаешь большие города или тихие места? Почему?', hint: 'Выбор + причина с because.', keywords: ['prefer', 'cities', 'quiet', 'because'], sample: 'I prefer quiet places because I can relax there, but big cities are also interesting.', triggers: ['prefer', 'city', 'quiet', 'crowded'] },
            { bot: 'What was the most difficult thing about your trip?', ru: 'Что было самым трудным в поездке?', hint: 'Трудность: язык, цены, дорога, планы.', keywords: ['difficult', 'language', 'expensive', 'plan'], sample: 'The most difficult thing was the language. Sometimes I could not explain what I needed.', triggers: ['difficult', 'problem', 'lost', 'expensive'] },
            { bot: 'Where would you like to go next, and why?', ru: 'Куда хотел бы поехать в следующий раз и почему?', hint: 'Мечта: I would like to go to … to see …', keywords: ['would like', 'next', 'go', 'see'], sample: 'Next I would like to go to Saint Petersburg to see the old buildings and the museums.', triggers: ['dream', 'next', 'want', 'would'] },
        ],
    },
    {
        id: 'food', lang: 'en', icon: '🍜', title: 'Еда и готовка', level: 'A2/B1',
        goal: 'Говорить о еде: что любишь, готовишь ли сам, что ел вчера.',
        vocab: [
            { en: 'dish', ru: 'блюдо' }, { en: 'tasty', ru: 'вкусный' }, { en: 'cook', ru: 'готовить' },
            { en: 'recipe', ru: 'рецепт' }, { en: 'healthy', ru: 'полезный' }, { en: 'takeaway', ru: 'еда на вынос' },
        ],
        opener: {
            bot: 'Hi! What is your favourite food?', ru: 'Привет! Какая твоя любимая еда?',
            hint: 'Назови блюдо и почему оно любимое.',
            keywords: ['food', 'favourite', 'like', 'dish'],
            sample: 'My favourite food is pasta with chicken. It is tasty and easy to cook.',
        },
        questions: [
            { bot: 'Can you cook? Who taught you?', ru: 'Ты умеешь готовить? Кто научил?', hint: 'Умею/не умею + кто научил.', keywords: ['cook', 'learned', 'mother', 'myself'], sample: 'I can cook basic dishes. My mother taught me, and now I cook for myself every day.', triggers: ['cook', 'kitchen', 'recipe', 'mother'] },
            { bot: 'How often do you eat out or order food?', ru: 'Как часто ты ешь вне дома или заказываешь еду?', hint: 'Частота + причина.', keywords: ['often', 'order', 'takeaway', 'restaurant'], sample: 'I order food once a week, usually on Friday, when I do not want to cook.', triggers: ['order', 'restaurant', 'cafe', 'takeaway'] },
            { bot: 'What did you eat yesterday? Was it healthy?', ru: 'Что ты ел вчера? Это было полезно?', hint: 'Past Simple: ate, had, cooked + оценка.', keywords: ['yesterday', 'ate', 'healthy', 'cooked'], sample: 'Yesterday I ate soup and vegetables. It was quite healthy, but I also had some chocolate.', triggers: ['yesterday', 'ate', 'breakfast', 'lunch', 'dinner'] },
            { bot: 'Is there any food you do not like at all?', ru: 'Есть еда, которую ты вообще не любишь?', hint: 'Не люблю: I do not like … at all.', keywords: ['do not like', 'food', 'taste', 'never'], sample: 'I do not like mushrooms at all. I do not like the taste and the texture.', triggers: ['dislike', 'hate', 'never', 'taste'] },
            { bot: 'If you had to eat one dish for a month, what would it be?', ru: 'Если бы месяц надо было есть одно блюдо, что бы это было?', hint: 'Условное: I would choose … because …', keywords: ['would', 'choose', 'month', 'because'], sample: 'I would choose rice with vegetables, because it is simple, tasty and I never get tired of it.', triggers: ['would', 'choose', 'month', 'always'] },
        ],
    },
    {
        id: 'movies', lang: 'en', icon: '🎬', title: 'Фильмы и сериалы', level: 'A2/B1',
        goal: 'Обсуждать фильмы: сюжет, впечатления, рекомендации.',
        vocab: [
            { en: 'plot', ru: 'сюжет' }, { en: 'episode', ru: 'эпизод' }, { en: 'boring', ru: 'скучный' },
            { en: 'recommend', ru: 'рекомендовать' }, { en: 'character', ru: 'персонаж' }, { en: 'soundtrack', ru: 'саундтрек' },
        ],
        opener: {
            bot: 'Hi! What was the last film or series you watched?', ru: 'Привет! Какой фильм или сериал ты смотрел последним?',
            hint: 'Название + жанр + одно впечатление.',
            keywords: ['watched', 'film', 'series', 'liked'],
            sample: 'The last series I watched was about space. I liked the plot and the main character.',
        },
        questions: [
            { bot: 'What was it about?', ru: 'О чём он был?', hint: 'Сюжет в 2 предложениях: In the story, …', keywords: ['about', 'story', 'main', 'characters'], sample: 'It is about a small team that saves a space station. The main character is an engineer.', triggers: ['about', 'story', 'plot', 'character'] },
            { bot: 'Why did you choose it?', ru: 'Почему ты его выбрал?', hint: 'Причина: рекомендация, трейлер, актёр.', keywords: ['chose', 'recommended', 'trailer', 'friend'], sample: 'My friend recommended it, and the trailer looked really interesting.', triggers: ['recommend', 'trailer', 'friend', 'advice'] },
            { bot: 'Do you prefer watching films in English or with translation?', ru: 'Ты предпочитаешь смотреть фильмы на английском или с переводом?', hint: 'Предпочтение + почему (для английского — практика).', keywords: ['prefer', 'english', 'subtitles', 'translation'], sample: 'I prefer English with subtitles. It is harder, but it is very good practice for me.', triggers: ['english', 'subtitles', 'translation', 'practice'] },
            { bot: 'What kind of films do you usually avoid?', ru: 'Какие фильмы ты обычно избегаешь?', hint: 'Избегаю: horror, boring dramas — и почему.', keywords: ['avoid', 'horror', 'boring', 'usually'], sample: 'I usually avoid horror films because they are not relaxing for me.', triggers: ['horror', 'avoid', 'scared', 'boring'] },
            { bot: 'Can you recommend something good to me?', ru: 'Можешь что-нибудь посоветовать мне?', hint: 'Рекомендация: You should watch … because …', keywords: ['recommend', 'should', 'watch', 'because'], sample: 'You should watch a documentary about the ocean. It is calm and the picture is beautiful.', triggers: ['recommend', 'should', 'advice', 'watch'] },
        ],
    },
    {
        id: 'tech', lang: 'en', icon: '📱', title: 'Технологии и гаджеты', level: 'B1',
        goal: 'Обсуждать технологии: как используешь, что нравится, куда движется индустрия.',
        vocab: [
            { en: 'device', ru: 'устройство' }, { en: 'useful', ru: 'полезный' }, { en: 'replace', ru: 'заменять' },
            { en: 'reliable', ru: 'надёжный' }, { en: 'screen time', ru: 'время у экрана' }, { en: 'update', ru: 'обновление' },
        ],
        opener: {
            bot: 'Hi! Which device do you use the most during the day?', ru: 'Привет! Какое устройство ты используешь чаще всего за день?',
            hint: 'Устройство + для чего именно.',
            keywords: ['device', 'use', 'laptop', 'phone'],
            sample: 'I use my laptop the most. I work, study and write scripts on it.',
        },
        questions: [
            { bot: 'Could you live without your phone for a week?', ru: 'Смог бы прожить без телефона неделю?', hint: 'Гипотеза: I could / I could not — и объясни.', keywords: ['could', 'without', 'phone', 'week'], sample: 'I could probably live without social media, but without maps and messages it would be hard.', triggers: ['without', 'phone', 'social', 'depend'] },
            { bot: 'What technology do you think is overrated?', ru: 'Какая технология, по-твоему, переоценена?', hint: 'Мнение: I think … is overrated because …', keywords: ['think', 'overrated', 'because', 'technology'], sample: 'I think smart watches are a bit overrated. A normal watch is enough for me.', triggers: ['overrated', 'think', 'hype', 'useless'] },
            { bot: 'How do you protect your data online?', ru: 'Как ты защищаешь свои данные в интернете?', hint: 'Пароли, менеджер паролей, двухфакторка, VPN.', keywords: ['password', 'manager', 'two-factor', 'secure'], sample: 'I use a password manager, two-factor authentication and I do not reuse passwords.', triggers: ['password', 'secure', 'privacy', 'data', 'vpn'] },
            { bot: 'Do you update your devices immediately or wait?', ru: 'Ты обновляешь устройства сразу или ждёшь?', hint: 'Обновления: важны для безопасности, но иногда ломают.', keywords: ['updates', 'security', 'wait', 'install'], sample: 'For security updates I install them fast, but for big system updates I usually wait a week.', triggers: ['update', 'install', 'security', 'version'] },
            { bot: 'What will computers look like in ten years?', ru: 'Как будут выглядеть компьютеры через десять лет?', hint: 'Прогноз: will, probably, maybe.', keywords: ['will', 'future', 'probably', 'computers'], sample: 'They will probably become smaller and more integrated with our bodies and homes.', triggers: ['future', 'will', 'ten years', 'ai'] },
        ],
    },
    {
        id: 'plans', lang: 'en', icon: '🎯', title: 'Планы и мечты', level: 'A2/B1',
        goal: 'Говорить о целях: ближайших и больших — going to, will, would like to.',
        vocab: [
            { en: 'goal', ru: 'цель' }, { en: 'achieve', ru: 'достигать' }, { en: 'improve', ru: 'улучшать' },
            { en: 'in the near future', ru: 'в ближайшем будущем' }, { en: 'dream', ru: 'мечта' }, { en: 'step', ru: 'шаг' },
        ],
        opener: {
            bot: 'Hi! What are your plans for the next month?', ru: 'Привет! Какие у тебя планы на следующий месяц?',
            hint: 'Планы: I am going to … / I want to …',
            keywords: ['plans', 'next', 'going', 'want'],
            sample: 'Next month I am going to finish my Linux course and start a new portfolio project.',
        },
        questions: [
            { bot: 'What is your biggest goal right now?', ru: 'Какая у тебя сейчас главная цель?', hint: 'Цель + почему она важна.', keywords: ['goal', 'biggest', 'job', 'because'], sample: 'My biggest goal is to find my first job in IT, because I want to grow as an engineer.', triggers: ['goal', 'dream', 'biggest', 'want'] },
            { bot: 'What do you do every day to move closer to it?', ru: 'Что ты делаешь каждый день, чтобы приблизиться к ней?', hint: 'Ежедневные шаги: I study / practise / read.', keywords: ['every day', 'study', 'practise', 'small'], sample: 'Every day I study for two hours, practise in my lab and read technical documentation.', triggers: ['every day', 'practise', 'study', 'learn'] },
            { bot: 'What could stop you, and how would you handle it?', ru: 'Что может тебе помешать и как ты с этим справишься?', hint: 'Риск (лень, время) + решение.', keywords: ['stop', 'lazy', 'time', 'plan'], sample: 'The main risk is laziness and no time. I handle it with a simple schedule and small daily steps.', triggers: ['lazy', 'time', 'stop', 'difficult', 'tired'] },
            { bot: 'Where do you see yourself in five years?', ru: 'Кем ты видишь себя через пять лет?', hint: 'I see myself as … / I hope I will …', keywords: ['five years', 'see', 'engineer', 'hope'], sample: 'In five years I see myself as a confident DevOps engineer with real production experience.', triggers: ['five years', 'future', 'career', 'engineer'] },
            { bot: 'If you could learn any skill instantly, what would it be?', ru: 'Если бы можно было мгновенно освоить любой навык, какой?', hint: 'Условное: I would learn … to …', keywords: ['would', 'learn', 'skill', 'instantly'], sample: 'I would learn to speak English perfectly, so I could work with any international team.', triggers: ['would', 'skill', 'instantly', 'learn'] },
        ],
    },
    {
        id: 'opinions', lang: 'en', icon: '💬', title: 'Мнение и спор', level: 'B1',
        goal: 'Выражать мнение, соглашаться и не соглашаться — вежливо и аргументированно.',
        vocab: [
            { en: 'in my opinion', ru: 'по моему мнению' }, { en: 'I agree / I disagree', ru: 'согласен / не согласен' },
            { en: 'argument', ru: 'аргумент' }, { en: 'on the one hand', ru: 'с одной стороны' },
            { en: 'however', ru: 'однако' }, { en: 'it depends', ru: 'это зависит' },
        ],
        opener: {
            bot: 'Hi! Some people say remote work makes teams weaker. What do you think?',
            ru: 'Привет! Некоторые говорят, что удалённая работа ослабляет команды. Что думаешь?',
            hint: 'Мнение + один аргумент: In my opinion … because …',
            keywords: ['think', 'opinion', 'because', 'remote'],
            sample: 'In my opinion it depends on the team. Remote work is good for focus, but the team needs good rituals.',
        },
        questions: [
            { bot: 'Can you give a small example from your own experience?', ru: 'Можешь привести пример из своего опыта?', hint: 'Пример: At my university / In my team …', keywords: ['example', 'experience', 'team', 'when'], sample: 'For example, at my university our group worked online and it went well because we had clear tasks.', triggers: ['example', 'experience', 'university', 'project'] },
            { bot: 'What is the strongest argument on the other side?', ru: 'Какой самый сильный аргумент у противоположной стороны?', hint: 'Признай другую точку: On the other hand …', keywords: ['other', 'argument', 'hand', 'but'], sample: 'On the other hand, working from home can be lonely, and young specialists learn slower without the office.', triggers: ['other', 'argument', 'however', 'but'] },
            { bot: 'Has your opinion changed after this discussion?', ru: 'Изменилось ли твоё мнение после этого разговора?', hint: 'I still think … / You have a point, but …', keywords: ['opinion', 'changed', 'still', 'think'], sample: 'You have a good point about learning, but I still think remote work is the future.', triggers: ['changed', 'still', 'point', 'agree'] },
            { bot: 'How do you politely disagree with a colleague?', ru: 'Как ты вежливо возражаешь коллеге?', hint: 'Фразы вежливого несогласия: I see your point, but …', keywords: ['disagree', 'politely', 'point', 'but'], sample: 'I usually say: I see your point, but I have a different view, and here is why.', triggers: ['disagree', 'politely', 'colleague', 'respect'] },
            { bot: 'Is it better to be right or to be kind in an argument?', ru: 'В споре важнее быть правым или быть доброжелательным?', hint: 'Выбор + объяснение.', keywords: ['better', 'kind', 'right', 'argument'], sample: 'I think it is better to be kind. Being right is useless if the team stops talking to you.', triggers: ['kind', 'right', 'argument', 'respect'] },
        ],
    },
    {
        id: 'city', lang: 'en', icon: '🏙️', title: 'Мой город: Саратов', level: 'A2',
        goal: 'Рассказать о родном городе: где, что есть, что нравится и что хочется изменить.',
        vocab: [
            { en: 'hometown', ru: 'родной город' }, { en: 'the Volga river', ru: 'Волга' }, { en: 'bridge', ru: 'мост' },
            { en: 'quiet', ru: 'тихий' }, { en: 'traffic', ru: 'движение' }, { en: 'it takes', ru: 'занимает (время)' },
        ],
        opener: {
            bot: 'Hi! Where are you from? Tell me about your hometown.', ru: 'Привет! Откуда ты? Расскажи о своём городе.',
            hint: 'Город + размер + одна деталь.',
            keywords: ['from', 'city', 'small', 'volga'],
            sample: 'I am from Saratov. It is a city on the Volga river, not very big but comfortable.',
        },
        questions: [
            { bot: 'What do people usually do there at the weekend?', ru: 'Чем люди обычно занимаются там на выходных?', hint: 'Занятия: walk along the river, visit parks.', keywords: ['weekend', 'people', 'park', 'walk'], sample: 'People usually walk along the river, visit parks and meet friends in cafes.', triggers: ['weekend', 'park', 'river', 'walk'] },
            { bot: 'What do you like and dislike about it?', ru: 'Что тебе нравится и что не нравится?', hint: 'Две стороны: I like … but I do not like …', keywords: ['like', 'dislike', 'traffic', 'because'], sample: 'I like the quiet centre and the old streets, but I do not like the traffic in the mornings.', triggers: ['traffic', 'like', 'dislike', 'center'] },
            { bot: 'How long does it take you to get to the centre?', ru: 'Сколько времени добираться до центра?', hint: 'Time: it takes me … minutes by bus.', keywords: ['takes', 'minutes', 'bus', 'centre'], sample: 'It takes me about thirty minutes by bus, or fifteen minutes by car.', triggers: ['takes', 'minutes', 'bus', 'walk'] },
            { bot: 'Would you like to live there forever, or move somewhere else?', ru: 'Хотел бы жить там всегда или переехать?', hint: 'Планы: I would like to / probably I will …', keywords: ['live', 'move', 'forever', 'would'], sample: 'I would like to try living in a bigger city for work, but I will always come back to visit.', triggers: ['move', 'live', 'forever', 'would'] },
            { bot: 'What would you change in your city if you could?', ru: 'Что бы ты изменил в своём городе, если бы мог?', hint: 'Условное: I would add / improve …', keywords: ['would', 'change', 'improve', 'add'], sample: 'I would improve public transport and add more places for sport near the river.', triggers: ['change', 'improve', 'add', 'would'] },
        ],
    },
    {
        id: 'health', lang: 'en', icon: '🏃', title: 'Спорт и здоровье', level: 'A2',
        goal: 'Говорить о привычках: спорт, сон, питание, самочувствие.',
        vocab: [
            { en: 'work out', ru: 'тренироваться' }, { en: 'sleep well', ru: 'хорошо спать' }, { en: 'stay active', ru: 'оставаться активным' },
            { en: 'tired', ru: 'уставший' }, { en: 'energy', ru: 'энергия' }, { en: 'habit', ru: 'привычка' },
        ],
        opener: {
            bot: 'Hi! Do you do any sport? Tell me about your routine.',
            ru: 'Привет! Ты занимаешься спортом? Расскажи о своём режиме.',
            hint: 'Спорт/активность + как часто.',
            keywords: ['sport', 'usually', 'walk', 'fitness'],
            sample: 'I do not go to the gym, but I walk with my dog every day and do simple exercises at home.',
        },
        questions: [
            { bot: 'How do you feel when you miss your routine for a week?', ru: 'Как ты себя чувствуешь, если на неделю выпадаешь из режима?', hint: 'Самочувствие: tired, less energy, sleepy.', keywords: ['feel', 'tired', 'energy', 'week'], sample: 'After a week without exercise I feel tired and I have less energy.', triggers: ['tired', 'energy', 'feel', 'sleep'] },
            { bot: 'Who helps you stay motivated?', ru: 'Кто помогает тебе не бросать?', hint: 'Мотивация: friends, goals, health.', keywords: ['motivated', 'friends', 'goal', 'helps'], sample: 'My dog is the best motivator — he needs a walk every day, no excuses.', triggers: ['motivate', 'friend', 'goal', 'dog'] },
            { bot: 'How many hours do you usually sleep?', ru: 'Сколько часов ты обычно спишь?', hint: 'Часы сна + как влияет на день.', keywords: ['sleep', 'hours', 'usually', 'seven'], sample: 'I usually sleep about seven hours, and when I sleep less I cannot focus well.', triggers: ['sleep', 'hours', 'night', 'rest'] },
            { bot: 'Do you think food affects your energy? How?', ru: 'Думаешь, еда влияет на энергию? Как?', hint: 'Влияние: After a heavy lunch I …', keywords: ['food', 'affects', 'energy', 'lunch'], sample: 'Yes, after a heavy lunch I feel sleepy, so I prefer light food during the day.', triggers: ['food', 'energy', 'lunch', 'sugar'] },
            { bot: 'What one habit would you like to change for your health?', ru: 'Какую одну привычку ты хотел бы изменить ради здоровья?', hint: 'I would like to … (sleep more, walk more).', keywords: ['habit', 'change', 'would', 'health'], sample: 'I would like to go to bed earlier and use my phone less before sleep.', triggers: ['habit', 'change', 'would', 'phone'] },
        ],
    },
    // ===== Русское мок-собеседование (junior SysAdmin / DevOps) =====
    // Это не урок языка: здесь тренируют СОДЕРЖАНИЕ ответа на интервью. Ведёт модель
    // (промпт buildPartnerSystem('ru') требует конкретики: команды, файлы, метрики,
    // последовательность «симптом → гипотеза → проверка → причина → фикс → профилактика»).
    {
        id: 'interview-linux', lang: 'ru', icon: '🐧', title: 'Интервью: Linux и эксплуатация', level: 'junior',
        __free: true, aiInterview: true,
        role: 'Ты — тимлид команды эксплуатации, проводишь техническое интервью на Junior Linux/SysAdmin.',
        goal: 'Тренировать развёрнутые ответы про Linux: systemd, диски, права, логи, сети — с конкретными командами.',
        vocab: [],
        opener: {
            bot: 'Привет! Я тимлид эксплуатации, у нас техническое интервью минут на десять. Начнём с базы: расскажи, как ты диагностируешь сервер, на который поступила жалоба «он тормозит» — с чего начнёшь?',
            ru: '',
            hint: 'Называй конкретные команды и метрики, а не общие слова.',
            keywords: ['начну', 'проверю', 'top', 'df', 'логи'],
            sample: 'Начну с top и vmstat: посмотрю load, долю iowait и память. Потом df -h и du, затем journalctl и iostat.',
        },
        questions: [],
        defaultLength: 8,
    },
    {
        id: 'interview-incident', lang: 'ru', icon: '🚨', title: 'Интервью: разбор инцидента', level: 'junior',
        __free: true, aiInterview: true,
        role: 'Ты — дежурный инженер SRE, проводишь интервью на Junior SysAdmin/DevOps и даёшь кейс-задачи про инциденты.',
        goal: 'Тренировать ход расследования: симптом → гипотезы → команды → первопричина → исправление → верификация → профилактика.',
        vocab: [],
        opener: {
            bot: 'Привет! Дам кейс. Прод-сервис отдаёт 502, при этом контейнер приложения «Up», а nginx запущен. Твои первые три шага — что проверишь и какими командами?',
            ru: '',
            hint: 'Иди по цепочке: балансировщик → upstream → порт → логи → состояние зависимостей.',
            keywords: ['проверю', 'логи', 'upstream', 'порт'],
            sample: 'Первым делом посмотрю логи nginx, потом проверю, слушает ли приложение порт (ss -lntp), затем docker logs и состояние upstream.',
        },
        questions: [],
        defaultLength: 8,
    },
    {
        id: 'interview-devops', lang: 'ru', icon: '⚙️', title: 'Интервью: Docker, CI и бэкапы', level: 'junior',
        __free: true, aiInterview: true,
        role: 'Ты — DevOps-инженер, проводишь интервью на Junior DevOps и спрашиваешь Docker, CI/CD, Ansible и бэкапы.',
        goal: 'Тренировать ответы про Compose, пайплайн, откат релиза, pg_dump и обязательный restore-тест.',
        vocab: [],
        opener: {
            bot: 'Привет! Поговорим про эксплуатацию. Опиши, как у тебя устроен деплой: от коммита до прода — какие шаги, и как ты откатываешься, если релиз лёгкий сломался?',
            ru: '',
            hint: 'Называй этапы пайплайна и конкретные команды отката.',
            keywords: ['пайплайн', 'откат', 'образ', 'те'],
            sample: 'Коммит → CI собирает образ и гоняет тесты → Compose поднимает стек → healthcheck. Откат — предыдущий тег образа и docker compose up -d.',
        },
        questions: [],
        defaultLength: 8,
    },
    {
        id: 'interview-hr', lang: 'ru', icon: '💼', title: 'Интервью: вопросы про тебя', level: 'junior',
        __free: true, aiInterview: true,
        role: 'Ты — hiring manager небольшой команды, проводишь HR-часть интервью на Junior SysAdmin (удалёнка из России).',
        goal: 'Тренировать короткие честные ответы про мотивацию, опыт, слабости и зарплатные ожидания — без воды.',
        vocab: [],
        opener: {
            bot: 'Привет! Давай по-человечески. Пару слов о себе: почему именно эксплуатация и почему тебе интересна эта позиция? Без длинных историй — двумя-тремя предложениями.',
            ru: '',
            hint: 'Конкретно: что умеешь, что интересно, чего хочешь. Без общих фраз.',
            keywords: ['потому', 'умею', 'интересно', 'хочу'],
            sample: 'Мне ближе эксплуатация: люблю докопаться до первопричины. Сам собрал домашний стенд с Docker и мониторингом, ищу удалённую junior-позицию с наставником.',
        },
        questions: [],
        defaultLength: 6,
    },

    // ===== Эсперанто =====
    {
        id: 'eo-salutoj', lang: 'eo', icon: '👋', title: 'Знакомство (эсперанто)', level: 'A1',
        goal: 'Поздороваться, назвать имя, город и работу — простая речь в настоящем времени.',
        vocab: [
            { en: 'Saluton', ru: 'привет' }, { en: 'Mi nomiĝas…', ru: 'меня зовут…' }, { en: 'Mi loĝas en…', ru: 'я живу в…' },
            { en: 'Mi laboras kiel…', ru: 'я работаю как…' }, { en: 'Dankon', ru: 'спасибо' }, { en: 'Ĝis revido', ru: 'до свидания' },
        ],
        opener: {
            bot: 'Saluton! Kiel vi nomiĝas?', ru: 'Привет! Как вас зовут?',
            hint: 'Ответь: Mi nomiĝas … Отвечай текстом или вслух.',
            keywords: ['mi', 'nomiĝas', 'saluton'],
            sample: 'Saluton! Mi nomiĝas Artem.',
        },
        questions: [
            { bot: 'Kie vi loĝas?', ru: 'Где вы живёте?', hint: 'Mi loĝas en … (urbo).', keywords: ['mi', 'loĝas', 'en'], sample: 'Mi loĝas en Saratov.', triggers: ['loĝas', 'urbo', 'hejmo'] },
            { bot: 'Kion vi laboras aŭ studas?', ru: 'Чем вы занимаетесь: работа или учёба?', hint: 'Mi studas… / Mi laboras kiel…', keywords: ['mi', 'studas', 'laboras'], sample: 'Mi studas kaj mi laboras kiel sistemadministranto.', triggers: ['studas', 'laboras', 'universitato'] },
            { bot: 'Ĉu vi parolas la anglan lingvon?', ru: 'Вы говорите по-английски?', hint: 'Jes, mi parolas… / Iomete — немного.', keywords: ['jes', 'parolas', 'angla'], sample: 'Jes, mi parolas la anglan lingvon iomete.', triggers: ['parolas', 'lingvo', 'angla'] },
            { bot: 'Kiujn lingvojn vi volas lerni?', ru: 'Какие языки вы хотите выучить?', hint: 'Mi volas lerni …', keywords: ['volas', 'lerni', 'lingvo'], sample: 'Mi volas lerni la anglan kaj la hispanan lingvojn.', triggers: ['volas', 'lerni', 'lingvoj'] },
        ],
    },
    {
        id: 'eo-tago', lang: 'eo', icon: '☀️', title: 'Mia tago (эсперанто)', level: 'A1',
        goal: 'Рассказать о своём дне: во сколько встаёшь, что делаешь, что ешь.',
        vocab: [
            { en: 'matene', ru: 'утром' }, { en: 'vespere', ru: 'вечером' }, { en: 'mi vekiĝas', ru: 'я просыпаюсь' },
            { en: 'manĝi', ru: 'есть' }, { en: 'labori', ru: 'работать' }, { en: 'dormi', ru: 'спать' },
        ],
        opener: {
            bot: 'Saluton! Rakontu pri via tago. Kiam vi vekiĝas?',
            ru: 'Привет! Расскажи о своём дне. Во сколько ты просыпаешься?',
            hint: 'Mi vekiĝas je la sepa (в семь).',
            keywords: ['mi', 'vekiĝas', 'je'],
            sample: 'Mi vekiĝas je la sepa matene.',
        },
        questions: [
            { bot: 'Kion vi manĝas matene?', ru: 'Что ты ешь утром?', hint: 'Mi manĝas … matene.', keywords: ['manĝas', 'matene', 'kafo'], sample: 'Matene mi manĝas kafon kaj poman panon.', triggers: ['manĝas', 'kafo', 'pano'] },
            { bot: 'Kion vi faras poste?', ru: 'Что ты делаешь потом?', hint: 'Poste mi … (laboras, studas, legas).', keywords: ['poste', 'mi', 'faras'], sample: 'Poste mi laboras kaj legas librojn.', triggers: ['laboras', 'studas', 'poste'] },
            { bot: 'Ĉu vi havas libertempon vespere?', ru: 'У тебя есть свободное время вечером?', hint: 'Vespere mi … / Jes, mi havas libertempon.', keywords: ['vespere', 'libertempo', 'jes'], sample: 'Jes, vespere mi havas libertempon kaj mi promenas kun mia hundo.', triggers: ['vespere', 'libertempo', 'promenas'] },
            { bot: 'Je kioma horo vi dormas?', ru: 'Во сколько ты ложишься спать?', hint: 'Mi dormas je la dek-unua.', keywords: ['dormas', 'je', 'horo'], sample: 'Mi dormas je la dek-unua vespere.', triggers: ['dormas', 'nokto', 'horo'] },
        ],
    },
    {
        id: 'eo-hobioj', lang: 'eo', icon: '🎨', title: 'Ŝatokupoj kaj planoj (эсперанто)', level: 'A1',
        goal: 'Рассказать об увлечениях и планах: ŝatas, volas, planas.',
        vocab: [
            { en: 'ŝatokupo', ru: 'хобби' }, { en: 'mi ŝatas', ru: 'мне нравится' }, { en: 'legi', ru: 'читать' },
            { en: 'ludi', ru: 'играть' }, { en: 'vojaĝi', ru: 'путешествовать' }, { en: 'plano', ru: 'план' },
        ],
        opener: {
            bot: 'Saluton! Kio estas via ŝatokupo?', ru: 'Привет! Какое у тебя хобби?',
            hint: 'Mia ŝatokupo estas … / Mi ŝatas …',
            keywords: ['ŝatokupo', 'mi', 'ŝatas'],
            sample: 'Saluton! Mia ŝatokupo estas legado kaj komputiloj.',
        },
        questions: [
            { bot: 'Kion vi ŝatas legi aŭ rigardi?', ru: 'Что тебе нравится читать или смотреть?', hint: 'Mi ŝatas legi … / rigardi …', keywords: ['ŝatas', 'legi', 'rigardi'], sample: 'Mi ŝatas legi librojn pri historio kaj rigardi filmojn.', triggers: ['legi', 'rigardi', 'libro', 'filmo'] },
            { bot: 'Ĉu vi ŝatas vojaĝi? Kien?', ru: 'Ты любишь путешествовать? Куда?', hint: 'Mi ŝatas vojaĝi al …', keywords: ['ŝatas', 'vojaĝi', 'al'], sample: 'Jes, mi ŝatas vojaĝi al novaj urboj kaj montoj.', triggers: ['vojaĝi', 'urbo', 'lando'] },
            { bot: 'Kion vi planas fari venontmonate?', ru: 'Что планируешь делать в следующем месяце?', hint: 'Mi planas … (lerni, labori, vojaĝi).', keywords: ['planas', 'fari', 'lerni'], sample: 'Mi planas lerni la anglan lingvon kaj labori pri mia projekto.', triggers: ['planas', 'lerni', 'projekto'] },
            { bot: 'Kial vi lernas Esperanton?', ru: 'Почему ты учишь эсперанто?', hint: 'Ĉar … — потому что.', keywords: ['lernas', 'ĉar', 'esperanton'], sample: 'Mi lernas Esperanton, ĉar ĝi estas facila kaj internacia lingvo.', triggers: ['lernas', 'ĉar', 'esperanto'] },
        ],
    },
];

const Conversation = (() => {
    // state: { def, length, picks: [], turns: [], phase, currentQ, askedIds, attempts,
    //          last, draft, rawSpeech, recording, showTrans, qIdx }
    let state = null;
    let liveText = '';
    const ALL_KEY = 'sysadmin-trainer-conversations';

    function storeAll() {
        try { return JSON.parse(localStorage.getItem(ALL_KEY)) || {}; } catch { return {}; }
    }

    function saveResult(topicId, avg, turnScores, words) {
        const all = storeAll();
        const prev = all[topicId] || { best: 0, words: 0, runs: 0 };
        all[topicId] = {
            best: Math.max(prev.best || 0, avg),
            last: avg,
            words: (prev.words || 0) + words,
            runs: (prev.runs || 0) + 1,
            date: new Date().toISOString().slice(0, 10),
            turns: turnScores,
        };
        try { localStorage.setItem(ALL_KEY, JSON.stringify(all)); } catch { /* ignore */ }
        return all[topicId];
    }

    // ---------- Чистые функции (тестируются без DOM) ----------

    // Разбор ответа: слова, русские вкрапления, слова-затычки, ошибки по таблице правил.
    function analyzeAnswer(text, lang) {
        const raw = String(text || '');
        const flat = raw.toLowerCase().replace(/’/g, "'").replace(/[^a-z0-9а-яё'\s]/gi, ' ').replace(/\s+/g, ' ').trim();
        const words = flat ? flat.split(' ').filter(Boolean) : [];
        const isRu = lang === 'ru';
        // Для русского интервью кириллица — это норма, а не «примесь русского в английском».
        const cyrillicWords = isRu ? [] : words.filter((w) => /[а-яё]/.test(w));
        const fillers = isRu
            ? words.filter((w) => ['ну', 'ээ', 'мм', 'как бы', 'типа', 'вот'].includes(w)).length
            : words.filter((w) => ['um', 'uh', 'erm', 'hmm', 'eh', 'mmm'].includes(w)).length;
        const mistakes = [];
        const rules = isRu ? [] : MISTAKE_RULES.filter((r) => !lang || r.lang === lang);
        for (const rule of rules) {
            const m = flat.match(rule.re);
            if (m) {
                mistakes.push({ id: rule.id, found: m[0], fix: rule.fix, why: rule.why });
            }
        }
        return {
            words: words.length,
            cyrillicWords: Array.from(new Set(cyrillicWords)),
            fillers,
            mistakes,
            isShort: words.length > 0 && words.length <= 3,
        };
    }

    // Метрики всего разговора.
    function computeMetrics(turns) {
        const spoken = turns.filter((t) => t.words > 0);
        const totalWords = turns.reduce((a, t) => a + t.words, 0);
        const scores = turns.map((t) => t.score);
        const clarities = turns.map((t) => t.clarity).filter((c) => typeof c === 'number');
        const mistakes = turns.reduce((a, t) => a + t.mistakes.length, 0);
        const uniq = new Set();
        turns.forEach((t) => (t.text ? t.text.toLowerCase().split(/\s+/) : []).forEach((w) => uniq.add(w)));
        return {
            turns: turns.length,
            spokenTurns: spoken.length,
            totalWords,
            avgWords: turns.length ? Math.round((totalWords / turns.length) * 10) / 10 : 0,
            avgScore: scores.length ? Math.round(scores.reduce((a, x) => a + x, 0) / scores.length) : 0,
            avgClarity: clarities.length ? Math.round(clarities.reduce((a, x) => a + x, 0) / clarities.length) : null,
            mistakes,
            uniqueWords: uniq.size,
        };
    }

    // Следующий вопрос: ветвление по trigger-словам, иначе — следующий неиспользованный.
    function pickNextQuestion(topics, heard, askedIds) {
        const flat = String(heard || '').toLowerCase();
        const remaining = topics.filter((q) => !askedIds.includes(q.id));
        if (!remaining.length) return null;
        const byTrigger = remaining.filter((q) => (q.triggers || []).some((t) => flat.includes(t)));
        if (byTrigger.length) return byTrigger[Math.floor(Math.random() * byTrigger.length)];
        return remaining[0];
    }

    // Оценка одного ответа: смысл по ключевым словам + чёткость по эталону.
    function scoreAnswer(q, text, rawSpeech, lang) {
        const kw = Mic.scoreKeywords(q.keywords || [], text);
        const clarity = (rawSpeech && lang !== 'eo') ? Mic.scorePronunciation(q.sample || q.bot, rawSpeech) : null; // ru/en — есть распознавание
        const min = q.minScore || 50;
        return {
            score: kw.score,
            clarity,
            ok: kw.score >= min,
            found: kw.found,
            missed: kw.missed,
            text: String(text || ''),
        };
    }

    // ---------- Рендер ----------

    function renderList() {
        const listEl = document.getElementById('convList');
        const bodyEl = document.getElementById('convBody');
        if (!listEl || !bodyEl) return;
        // Идёт разговор — не прячем его за списком тем, просто перерисовываем.
        if (state) {
            bodyEl.style.display = '';
            listEl.style.display = 'none';
            render();
            return;
        }
        bodyEl.innerHTML = '';
        bodyEl.style.display = 'none';
        listEl.style.display = '';
        const all = storeAll();
        const aiOk = typeof AI !== 'undefined' && AI.isReady();
        const aiSt = (typeof AI !== 'undefined') ? AI.status() : { ok: false, checked: false };
        const aiNote = aiOk
            ? `<div class="voice-ok">🤖 Живой ИИ подключён: собеседник отвечает настоящей моделью${aiSt.model ? ' (' + aiSt.model + ')' : ''} через локальный мост. Тема «Свободная беседа с ИИ» ведёт разговор сама и исправляет ошибки после каждой реплики.</div>`
            : `<div class="voice-warn">🤖 Живой ИИ не подключён${aiSt.error ? ' (' + esc(aiSt.error) + ')' : ''}. Запусти локальный мост — <code>python ai_server.py</code> — и обнови страницу: появится тема «Свободная беседа с ИИ», где собеседник отвечает настоящей моделью. Остальные темы работают и так.</div>`;
        const langs = [
            { id: 'en', title: '🇬🇧 Английский — свободный разговор' },
            { id: 'ru', title: '🇷🇺 Русское собеседование — мок-интервью junior SysAdmin/DevOps' },
            { id: 'eo', title: '💚 Эсперанто — свободный разговор (отвечай текстом)' },
        ];
        listEl.innerHTML = aiNote + langs.map((lg) => {
            const topics = CONVERSATION_TOPICS.filter((t) => t.lang === lg.id && (!t.__free || aiOk));
            if (!topics.length) return '';
            return `
                <div class="conv-lang-head">${lg.title}</div>
                <div class="conv-topics">
                    ${topics.map((t) => {
                        const r = all[t.id];
                        const badge = r ? `<span class="pron-score ${r.best >= 80 ? 'good' : r.best >= 50 ? 'mid' : 'bad'}">${r.best}%</span>` : '';
                        const meta = t.aiInterview
                            ? 'модель ведёт интервью · кейсы и уточняющие вопросы · разбор после каждой реплики'
                            : t.__free
                            ? 'ведёт нейросеть · любая тема · исправления после каждой реплики'
                            : `${t.questions.length + 1} вопросов · слова темы: ${t.vocab.slice(0, 3).map((v) => v.en).join(', ')}…`;
                        return `
                        <button class="dialogue-card" data-conv-open="${t.id}">
                            <div class="dlg-card-head">
                                <span class="dlg-icon">${t.icon}</span>
                                <span class="dlg-title">${t.title}</span>
                                <span class="dlg-level">${t.level}</span>
                                ${badge}
                            </div>
                            <div class="dlg-scene">${t.goal}</div>
                            <div class="dlg-meta">${meta}</div>
                        </button>`;
                    }).join('')}
                </div>`;
        }).join('');
    }

    function render() {
        const body = document.getElementById('convBody');
        if (!body || !state) return;
        // Обратный отсчёт перед живым разговором показываем поверх любой фазы.
        if (state.hfCountdown > 0) {
            body.innerHTML = `
                <div class="hf-countdown">
                    <div class="hf-count">${state.hfCountdown}</div>
                    <div class="hf-count-hint">Приготовься говорить — разговор начнётся сам, кнопки не нужны</div>
                </div>`;
            return;
        }
        if (state.phase === 'intro') return renderIntro(body);
        if (state.phase === 'done') {
            // Отчёт можно перерисовать в любой момент (например, когда придёт разбор от ИИ).
            const metrics = computeMetrics(state.turns);
            const result = storeAll()[state.def.id] || { best: 0, last: 0, words: 0, runs: 1 };
            return renderDone(body, metrics, result);
        }
        return renderTurn(body);
    }

    function esc(t) {
        return String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function start(topicId) {
        const def = CONVERSATION_TOPICS.find((t) => t.id === topicId);
        if (!def) return;
        const aiReady = typeof AI !== 'undefined' && AI.isReady();
        state = {
            def,
            length: def.defaultLength || 5,
            picks: [], turns: [], phase: 'intro',
            currentQ: null, askedIds: [], attempts: 0, last: null,
            draft: '', rawSpeech: '', recording: false, showTrans: false, qIdx: 0,
            // ИИ-режим: живая модель вместо сценария (по умолчанию включён, если мост запущен).
            aiMode: aiReady,
            aiModel: (typeof AI !== 'undefined' && AI.status().model) || null,
            aiLevel: (function () {
                try { return localStorage.getItem('sysadmin-trainer-ai-level') || 'A2'; } catch { return 'A2'; }
            })(),
            aiHistory: [], aiBusy: false, aiError: null, aiAnalysis: null, aiAnalysisBusy: false,
            aiStream: '', aiTimer: null, aiStartedAt: 0,
            pronTarget: null,
            nextLine: null,
            // Живой режим: без кнопок отправки — слушаем сами, отвечаем на паузе.
            handsFree: (function () { try { return localStorage.getItem('sysadmin-trainer-handsfree') !== 'off'; } catch { return true; } })(),
            captions: (function () { try { return localStorage.getItem('sysadmin-trainer-captions') !== 'off'; } catch { return true; } })(),
            paused: false,
            listening: false,
            liveCaption: '',
            silenceTimer: null,
            reactTimer: null,
            hfCountdown: 0,
            hfTimer: null,
            hfError: null,
            hfNote: '',        // подсказка живого режима (шум/эхо/тишина)
            hfSpokenNext: '',  // текст NEXT, уже прочитанный потоковым голосом
            hfSpokenChars: 0,  // сколько символов NEXT уже поставлено в озвучку
            speakQueue: [],    // очередь предложений для голоса (речь идёт с первых слов)
            speakingNow: false,// прямо сейчас звучит кусок реплики
            speechWps: 0,      // темп речи пользователя (слов в секунду) — для окна тишины
            aiRetried: false,  // была ли одна автоматическая повторная попытка
            fillerSpokenAt: 0, // когда сказали «Hmm…», чтобы не повторяться
            showType: false,   // живой режим принудительно переключён на текст
        };
        liveText = '';
        const listEl = document.getElementById('convList');
        const bodyEl = document.getElementById('convBody');
        if (listEl) listEl.style.display = 'none';
        // Тело разговора в разметке скрыто по умолчанию — показываем его при старте.
        if (bodyEl) { bodyEl.style.display = ''; bodyEl.innerHTML = ''; }
        render();
    }

    function renderIntro(body) {
        const t = state.def;
        const aiSt = (typeof AI !== 'undefined') ? AI.status() : { ok: false, checked: true, models: [] };
        // Блок ИИ: статус, переключатель, выбор модели.
        let aiBlock;
        if (aiSt.ok) {
            const models = aiSt.models || [];
            aiBlock = `
                <div class="conv-ai-block">
                    <label class="conv-ai-toggle">
                        <input type="checkbox" id="convAiToggle" ${state.aiMode ? 'checked' : ''}>
                        🤖 Собеседник — живой ИИ${aiSt.model ? ' (' + esc(aiSt.model) + ')' : ''}
                    </label>
                    <div class="conv-ai-model-row">
                        <span>уровень собеседника:</span>
                        <select id="convAiLevel" class="voice-select">
                            ${['A2', 'B1', 'B2'].map((lv) => `<option value="${lv}" ${lv === state.aiLevel ? 'selected' : ''}>${lv}${lv === 'A2' ? ' — простые фразы' : lv === 'B1' ? ' — увереннее' : ' — живая речь'}</option>`).join('')}
                        </select>
                    </div>
                    ${models.length ? `
                        <div class="conv-ai-model-row">
                            <span>модель:</span>
                            <select id="convAiModel" class="voice-select">
                                ${models.map((m) => `<option value="${esc(m)}" ${m === state.aiModel ? 'selected' : ''}>${esc(m)}</option>`).join('')}
                            </select>
                        </div>` : ''}
                    <div class="conv-tip">С ИИ разговор идёт свободно, а после <strong>каждой</strong> реплики появляется разбор ошибок;
                    в конце — письменный разбор всего разговора. Без ИИ работает сценарий с вопросами и правилами.
                    Данные идут только на твой локальный мост (127.0.0.1).</div>
                </div>`;
        } else {
            aiBlock = `<div class="voice-warn">🤖 Живой ИИ не подключён${aiSt.error ? ' (' + esc(aiSt.error) + ')' : ''}.
                Разговор пойдёт по сценарию. Чтобы включить настоящую модель: запусти <code>python ai_server.py</code>
                рядом с тренажёром и обнови страницу.</div>`;
        }
        const len = state.length;
        body.innerHTML = `
            <div class="exam-intro">
                <h3>${t.icon} ${t.title} <span class="dlg-level">${t.level}</span></h3>
                <p class="exam-sub">${t.goal}</p>
                <p class="exam-sub">Как это работает: жмёшь <strong>«Начать разговор»</strong> → собеседник говорит
                (▶ у его реплики — повторить, 🐢 — медленно) → под его репликой появляется
                <strong>🎤 «Сказать в микрофон»</strong>: говоришь, и ответ уходит сам. Можно и текстом —
                Enter отправляет. В конце — разбор: ошибки, метрики речи, транскрипт и фразы для отработки.</p>
                ${t.vocab && t.vocab.length ? `
                <div class="conv-vocab">
                    <div class="conv-vocab-head">Слова темы (попробуй использовать их в ответах):</div>
                    ${t.vocab.map((v) => `<span class="conv-vocab-chip">${v.en} — ${v.ru}</span>`).join('')}
                </div>` : ''}
                ${aiBlock}
                <div class="conv-hf-block">
                    <label class="conv-ai-toggle">
                        <input type="checkbox" id="convHfToggle" ${state.handsFree ? 'checked' : ''}>
                        🎙 Живой режим: без кнопок — собеседник слушает сам и отвечает, когда ты договорил</label>
                    <label class="conv-ai-toggle">
                        <input type="checkbox" id="convCcToggle" ${state.captions ? 'checked' : ''}>
                        CC Субтитры: показывать текст на экране</label>
                    ${state.def.lang === 'eo'
                        ? '<div class="voice-warn">💚 Эсперанто распознаётся только текстом: распознавания эсперанто нет ни в одном браузере, поэтому живой режим в этой теме выключен.</div>'
                        : (typeof Mic !== 'undefined' && Mic.isSupported()) ? '' :
                        '<div class="voice-warn">🎙 Живой режим требует распознавания речи (Chrome или Edge). Пока доступен текстовый ввод.</div>'}
                </div>
                <div class="placement-actions">
                    <span class="conv-length-label">Длина разговора:</span>
                    <button class="audio-btn conv-len ${len === 3 ? 'active' : ''}" data-conv-len="3">3 ответа</button>
                    <button class="audio-btn conv-len ${len === 5 ? 'active' : ''}" data-conv-len="5">5 ответов</button>
                    <button class="audio-btn conv-len ${len === 8 ? 'active' : ''}" data-conv-len="8">8 ответов</button>
                    <button class="exam-start-btn" id="convBeginBtn">Начать разговор 🎤</button>
                </div>
            </div>`;
    }

    function begin(length) {
        state.length = length || state.length;
        // Живой режим: сначала обратный отсчёт «приготовься говорить».
        const canHandsFree = state.handsFree && !eoTextOnly()
            && typeof Mic !== 'undefined' && Mic.isSupported();
        if (canHandsFree) {
            return startCountdown(3, () => {
                if (!state) return;
                if (state.aiMode && typeof AI !== 'undefined' && AI.isReady()) return aiBegin();
                state.currentQ = { ...state.def.opener, id: 'opener' };
                state.askedIds = ['opener'];
                state.phase = 'turn';
                render();
                speakQuestion({ onDone: startListening });
            });
        }
        // Живой ИИ: реплики генерирует модель (если мост запущен и режим включён).
        if (state.aiMode && typeof AI !== 'undefined' && AI.isReady()) return aiBegin();
        state.currentQ = { ...state.def.opener, id: 'opener' };
        state.askedIds = ['opener'];
        state.phase = 'turn';
        render();
        speakQuestion({ onDone: state.handsFree ? startListening : null });
        checkSpeakStarted();
    }

    // ---------- Живой ИИ: реплики генерирует модель ----------

    // Живое обновление блока «ИИ печатает» без полной перерисовки (текст юзера не теряется).
    function updateAiStream(text) {
        const el = document.getElementById('convStream');
        if (el) el.textContent = text;
        maybeSpeakStreamedNext();
        const t = document.getElementById('convStreamTime');
        if (t && state && state.aiStartedAt) t.textContent = ((Date.now() - state.aiStartedAt) / 1000).toFixed(1) + ' с';
    }

    function startAiTimer() {
        if (!state) return;
        state.aiStartedAt = Date.now();
        if (state.aiTimer) clearInterval(state.aiTimer);
        state.aiTimer = setInterval(() => {
            if (!state || !state.aiBusy) {
                if (state && state.aiTimer) { clearInterval(state.aiTimer); state.aiTimer = null; }
                return;
            }
            const sec = (Date.now() - state.aiStartedAt) / 1000;
            const t = document.getElementById('convStreamTime');
            if (t) t.textContent = sec.toFixed(1) + ' с';
            // Живой режим: секунды ожидания видны в панели, и паузу заполняет вставка.
            const st = document.getElementById('hfStatus');
            if (st) st.textContent = hfStatusText();
            maybeSpeakFiller();
            const tip = document.getElementById('convStreamTip');
            if (tip && sec > 30) {
                tip.textContent = 'Модель отвечает дольше обычного (' + Math.round(sec) + ' с) — подожди ещё немного или воспользуйся «🔁 Повторить запрос».';
            }
        }, 300);
    }

    function stopAiTimer() {
        if (state && state.aiTimer) { clearInterval(state.aiTimer); state.aiTimer = null; }
    }

    // Один запрос к модели: сначала стриминг (текст виден сразу), при сбое — обычный запрос.
    function aiRequest(messages, opts) {
        const useStream = typeof AI.chatStream === 'function';
        const run = useStream
            ? AI.chatStream(messages, { ...opts, onDelta: (soFar) => updateAiStream(soFar) })
            : Promise.resolve({ ok: false, error: 'нет стриминга' });
        return run.then((res) => {
            if (res.ok) return res;
            // Стриминг не удался — пробуем обычный путь (другая модель из серверного fallback-цепочки).
            return AI.chat(messages, opts).then((res2) => (res2.ok ? res2 : { ok: false, error: res2.error || res.error }));
        });
    }

    // Короткий вопрос-подхват, если модель забыла закончить реплику вопросом.
    function pickFollowUp() {
        const variants = ['What about you?', 'And what about you?', 'How about you?'];
        return variants[Math.floor(Date.now() / 1000) % variants.length];
    }

    function applyPartnerReply(res, target) {
        // Ответ дописан: отдаём в голос последний незакрытый хвост NEXT,
        // чтобы из озвучки ничего не пропало.
        if (state && res && res.text && state.aiMode) {
            state.aiStream = res.text;
            maybeSpeakStreamedNext(true);
        }
        let p;
        try {
            p = AI.parsePartner(res.text);
        } catch (e) {
            // state.last бывает null на старте разговора (begin) — не падаем на нём.
            if (state.last) {
                state.last.aiError = 'Не удалось разобрать ответ ИИ: ' + (e && e.message ? e.message : e);
                state.last.aiRaw = res.text || '';
                state.last.aiBusy = false;
            } else {
                state.aiError = 'Не удалось разобрать ответ ИИ: ' + (e && e.message ? e.message : e);
                state.aiStream = res.text || '';
            }
            render();
            return;
        }
        if (state.last) state.last.aiRaw = res.text || '';
        if (target === 'begin') {
            state.aiHistory.push({ role: 'assistant', content: p.next });
            state.currentQ = {
                bot: p.next, ru: p.ru,
                hint: 'Ответь 2–3 предложениями: мысль, деталь и причина.',
                sample: '', keywords: [], ai: true,
                meta: { model: res.model, elapsed: res.elapsed },
            };
            state.phase = 'turn';
            render();
            speakQuestion({ onDone: state.handsFree ? startListening : null });
            return;
        }
        // Реплика в середине разговора.
        if (p.score !== null) state.last.score = p.score;
        state.last.aiFix = p.fix;
        state.last.ok = (p.score === null) ? true : p.score >= 50;
        state.last.meta = { model: res.model, elapsed: res.elapsed };
        // Модель иногда отвечает без вопроса — тогда собеседник «повиснет»: добавляем подхват.
        if (p.next && !/[?？]/.test(p.next)) {
            p.next = p.next.replace(/\s+$/, '') + ' ' + pickFollowUp();
        }
        state.aiHistory.push({ role: 'assistant', content: p.next });
        state.nextLine = {
            bot: p.next, ru: p.ru,
            hint: 'Ответь 2–3 предложениями: мысль, деталь и причина.',
            sample: '', keywords: [], ai: true,
            meta: { model: res.model, elapsed: res.elapsed },
        };
        if (typeof App !== 'undefined' && App.rewardConversationTurn) App.rewardConversationTurn(state.last.score);
        state.last.aiDone = true;
        render();
        scheduleNextInHandsFree();
    }

    function aiBegin(retry) {
        if (!retry) {
            state.aiHistory = [{ role: 'system', content: AI.buildPartnerSystem(state.def, state.def.lang, state.aiLevel) }];
            state.aiHistory.push({ role: 'user', content: 'Start the conversation now: greet the student, introduce the topic in one short line and ask your first question.' });
        }
        state.phase = 'turn';
        state.aiBusy = true;
        state.aiError = null;
        state.aiStream = '';
        state.speakWarn = false;
        state.currentQ = { bot: '…', ru: '', hint: 'ИИ подбирает первый вопрос…', sample: '', keywords: [], ai: true };
        state.askedIds = ['ai'];
        render();
        startAiTimer();
        aiRequest(state.aiHistory, { model: state.aiModel, maxTokens: 500 }).then((res) => {
            if (!state) return;
            state.aiBusy = false;
            stopAiTimer();
            if (!res.ok) {
                state.aiError = res.error || 'модель не ответила';
                // Если у темы есть сценарные вопросы — продолжаем по сценарию, чтобы занятие не сорвалось.
                if (state.def.questions && state.def.questions.length) {
                    aiFallback('ИИ недоступен (' + state.aiError + ') — продолжаем по сценарию.');
                    return;
                }
                render();
                return;
            }
            try {
                applyPartnerReply(res, 'begin');
            } catch (e) {
                state.aiError = 'Не удалось разобрать ответ ИИ: ' + (e && e.message ? e.message : e);
                state.aiStream = res.text || '';
                render();
            }
        });
    }

    // Реплика пользователя в ИИ-режиме: модель отвечает, исправляет ошибки и ставит балл.
    function aiTurn(text, isRetry) {
        if (!isRetry) {
            state.aiHistory.push({ role: 'user', content: text || '(the student said nothing and skipped the turn)' });
            state.aiRetried = false;
        }
        state.hfSpokenNext = '';
        state.hfSpokenChars = 0;
        clearSpeechQueue();
        if (state.last) { state.last.aiBusy = true; state.last.aiError = null; }
        state.aiError = null;
        state.aiStream = '';
        render();
        startAiTimer();
        aiRequest(state.aiHistory, { model: state.aiModel, maxTokens: 500 }).then((res) => {
            if (!state || state.phase !== 'react') return;
            state.aiBusy = false;
            stopAiTimer();
            if (state.last) state.last.aiBusy = false;
            if (!res.ok) {
                state.aiError = res.error || 'модель не ответила';
                // Живой режим: одна автоповторка, потом извиняемся голосом и слушаем дальше —
                // разговор не должен обрываться из-за просадки пула.
                if (state.handsFree && !state.paused && !state.aiRetried) {
                    state.aiRetried = true;
                    render();
                    setTimeout(() => { if (state && state.handsFree && !state.paused) aiTurn('', true); }, 1200);
                    return;
                }
                render();
                if (state.handsFree && !state.paused) {
                    setTimeout(() => {
                        if (state && state.handsFree && !state.paused && state.phase === 'turn') {
                            speakShortThenListen('Sorry, I lost you for a second. Can you say that again?');
                        }
                    }, 600);
                }
                return;
            }
            applyPartnerReply(res, 'turn');
        });
    }

    // Мост отказал посреди разговора — возвращаемся к сценарию (честно сообщаем).
    function aiFallback(reason) {
        state.aiError = reason;
        state.aiMode = false;
        state.aiBusy = false;
        stopAiTimer();
        const pool = state.def.questions.map((q, i) => ({ ...q, id: 'q' + i }));
        if (pool.length) {
            const seen = state.askedIds || [];
            const picked = pickNextQuestion(pool, '', seen);
            if (picked) {
                state.currentQ = picked;
                state.askedIds.push(picked.id);
                state.phase = 'turn';
                render();
                speakQuestion({ onDone: state.handsFree ? startListening : null });
                return;
            }
        }
        // Свободная тема без вопросов — завершаем разговор тем, что есть.
        finishRun();
    }

    // Произнести фразу собеседника за ней: микрофон → совпадение с эталоном.
    // Лучший балл за реплику идёт в «Чёткость речи» отчёта.
    function pronMic() {
        if (!state || !state.nextLine || typeof Mic === 'undefined' || !Mic.isSupported()) return;
        const target = state.nextLine.bot;
        const scoreEl = document.getElementById('convPronScore');
        if (scoreEl) scoreEl.textContent = '… слушаю';
        if (typeof Speech !== 'undefined') Speech.stop();
        Mic.start({
            lang: recogLang(state.def),
            onEnd: (heard) => {
                const score = Mic.scorePronunciation(target, heard);
                if (scoreEl) {
                    scoreEl.textContent = heard ? score + '%' : '(тишина)';
                    scoreEl.className = 'dlg-drill-score ' + (score >= 70 ? 'good' : score >= 50 ? 'mid' : 'bad');
                }
                if (state && state.last) {
                    state.last.clarity = Math.max(state.last.clarity || 0, score);
                }
                if (typeof App !== 'undefined' && App.rewardDrill) App.rewardDrill(score);
            },
            onError: (err) => {
                if (scoreEl) scoreEl.textContent = 'Ошибка микрофона: ' + err;
            },
        });
    }

    // Письменный разбор всего разговора от ИИ (в конце) — тоже стримингом.
    function aiRunAnalysis() {
        state.aiAnalysisBusy = true;
        render();
        const transcript = state.turns.map((t, i) => {
            const qq = (t.questionRef && t.questionRef.bot) || t.question || '';
            return `#${i + 1}\nСобеседник: ${qq}\nСтудент: ${t.text || '(молчание)'}`;
        }).join('\n\n');
        const messages = [
            { role: 'system', content: AI.buildAnalysisSystem(state.def.lang, state.aiLevel, state.def) },
            { role: 'user', content: 'Транскрипт разговора:\n\n' + transcript },
        ];
        aiRequest(messages, { model: state.aiModel, maxTokens: 1200 }).then((res) => {
            if (!state) return;
            state.aiAnalysisBusy = false;
            if (res.ok) {
                state.aiAnalysis = AI.parseAnalysis(res.text);
            } else {
                state.aiError = res.error;
            }
            if (state.phase === 'done') render();
        });
    }

    // Если через 1.5 с озвучка не началась — подсказываем, что делать.
    function checkSpeakStarted() {
        if (typeof Speech === 'undefined' || !Speech.getLastStatus) return;
        setTimeout(() => {
            if (!state) return;
            const st = Speech.getLastStatus();
            if (st.started || st.error) return;
            state.speakWarn = true;
            render();
        }, 1500);
    }

    function speakQuestion(opts) {
        opts = opts || {};
        if (!state || !state.currentQ) return;
        let speakOn = true;
        try { speakOn = localStorage.getItem('sysadmin-trainer-dialogue-speak') !== 'off'; } catch { /* ignore */ }
        const onDone = typeof opts.onDone === 'function' ? opts.onDone : null;
        // Эту реплику уже прочитал потоковый голос — второй раз не читаем, просто
        // дожидаемся конца звука и переходим к слушанию.
        if (state.hfSpokenNext) {
            const spoken = state.hfSpokenNext;
            state.hfSpokenNext = '';
            const full = String((state.currentQ && state.currentQ.bot) || '');
            if (spoken.length >= full.length * 0.8 || spoken.length >= 120) {
                if (onDone) waitForSpeechThenListen();
                return;
            }
            // Прочитали только фрагмент — договариваем целиком.
        }
        if (!speakOn) { if (onDone) setTimeout(onDone, 900); return; }
        if (state.paused && !opts.force) { if (onDone) setTimeout(onDone, 400); return; }
        if (typeof Speech !== 'undefined') {
            let fired = false;
            const done = () => { if (fired) return; fired = true; if (onDone) onDone(); };
            // Если ещё звучит короткая вставка («Hmm…»), даём ей договорить — без обрезки.
            if (Speech.isSpeaking()) {
                let tries = 8;
                const waitFree = () => {
                    if (!state) { return; }
                    if (Speech.isSpeaking() && tries-- > 0) { setTimeout(waitFree, 200); return; }
                    startSpeak();
                };
                const startSpeak = () => {
                    if (!state || state.paused) { if (onDone) onDone(); return; }
                    Speech.speak(state.currentQ.bot, ttsLang(state.def),
                        { chunk: true, onDone: onDone ? done : undefined });
                    armSpeechWatchdog(done, () => fired);
                };
                waitFree();
                return;
            }
            Speech.speak(state.currentQ.bot, ttsLang(state.def),
                { chunk: true, onDone: onDone ? done : undefined });
            armSpeechWatchdog(done, () => fired);
        } else if (onDone) {
            setTimeout(onDone, 600);
        }

    }

    // Сколько текста NEXT уже пришло (без строк RU/FIX/SCORE). Чистая функция.
    function nextPortion(streamText) {
        const text = String(streamText || '');
        const m = /^\s*(?:\*\*)?NEXT(?:\*\*)?\s*[:\-]\s*([\s\S]*)$/i.exec(text);
        if (!m) return '';
        let body = m[1];
        const cut = body.search(/\n\s*(?:\*\*)?(?:RU|FIX|SCORE)(?:\*\*)?\s*[:\-]/i);
        if (cut >= 0) body = body.slice(0, cut);
        return body;
    }

    // Режет текст на готовые к озвучке куски по знакам конца предложения.
    // flush=true — отдать и незакрытый хвост (ответ дописан). Очень длинный хвост
    // без точки отдаём и так, чтобы голос не ждал бесконечно.
    function splitSpeakable(text, flush) {
        const src = String(text || '');
        const parts = [];
        let buf = '';
        for (let i = 0; i < src.length; i++) {
            const ch = src[i];
            buf += ch;
            if (ch === '.' || ch === '!' || ch === '?' || ch === '…') {
                const next = src[i + 1];
                if (next === undefined || /\s/.test(next)) {
                    const piece = buf.trim();
                    if (piece.length >= 8) { parts.push(piece); buf = ''; }
                }
            }
        }
        const rest = buf.trim();
        if (flush && rest) { parts.push(rest); return { parts, rest: '' }; }
        if (!flush && rest.length >= 130) { parts.push(rest); return { parts, rest: '' }; }
        return { parts, rest: buf };
    }

    // Чистая функция: возвращает готовую строку NEXT, если модель уже её дописала
    // (то есть дальше в потоке пошла метка RU/FIX/SCORE), иначе — null.
    function extractStreamedNext(streamText) {
        const text = String(streamText || '');
        if (text.length < 16) return null;
        const m = /^\s*(?:\*\*)?NEXT(?:\*\*)?\s*[:\-]\s*([\s\S]*?)\n\s*(?:\*\*)?(?:RU|FIX|SCORE)(?:\*\*)?\s*[:\-]/i.exec(text);
        if (!m) return null;
        const line = m[1].replace(/\s+/g, ' ').trim();
        if (line.length < 12) return null;
        return line;
    }

    // Реплику собеседника читаем вслух, НЕ дожидаясь конца генерации: модель сначала
    // пишет NEXT, а потом уже RU/FIX/SCORE. Как только строка NEXT закрылась — говорим.
    // Так пауза в разговоре ≈ время до первого куска текста, а не до всего ответа.
    function speechEnabled() {
        try { return localStorage.getItem('sysadmin-trainer-dialogue-speak') !== 'off'; } catch { return true; }
    }

    // Очередь озвучки: речь идёт ПО МЕРЕ ПОСТУПЛЕНИЯ текста. Первое предложение начинает
    // звучать, как только модель его дописала, следующее — сразу за ним. Пауза получается
    // примерно «время до первого предложения», а ритм — человеческий, а не «вся реплика
    // через шесть секунд».
    function enqueueSpeech(text) {
        const piece = String(text || '').trim();
        if (!state || !piece) return;
        state.speakQueue.push(piece);
        pumpSpeech();
    }

    function clearSpeechQueue() {
        if (!state) return;
        state.speakQueue = [];
        state.speakingNow = false;
    }

    function pumpSpeech() {
        if (!state || state.speakingNow || !state.speakQueue.length) return;
        if (state.paused || !speechEnabled()) { state.speakQueue = []; return; }
        if (typeof Speech === 'undefined' || !Speech.isSupported()) { state.speakQueue = []; return; }
        const piece = state.speakQueue.shift();
        // Короткая пауза между предложениями — звучит естественнее, чем встык.
        const gap = state.lastSpeechEndAt ? Math.max(0, 90 - (Date.now() - state.lastSpeechEndAt)) : 0;
        setTimeout(() => {
            if (!state || state.paused) return;
            state.speakingNow = true;
            try {
                Speech.speak(piece, ttsLang(state.def), {
                    chunk: false,
                    onDone: () => {
                        if (!state) return;
                        state.speakingNow = false;
                        state.lastSpeechEndAt = Date.now();
                        pumpSpeech();
                    },
                });
            } catch (e) {
                state.speakingNow = false;
                pumpSpeech();
            }
        }, gap);
    }

    function speechBusy() {
        if (!state) return false;
        if (state.speakingNow || (state.speakQueue && state.speakQueue.length)) return true;
        return typeof Speech !== 'undefined' && Speech.isSpeaking();
    }

    // Забираем из потока новые слова NEXT и отдаём их в озвучку готовыми предложениями.
    // force=true — ответ дописан, отдаём и незакрытый хвост.
    function maybeSpeakStreamedNext(force) {
        if (!state || state.paused || !speechEnabled()) return;
        if (typeof Speech === 'undefined' || !Speech.isSupported()) return;
        const portion = nextPortion(state.aiStream);
        if (!portion) return;
        const fresh = portion.slice(state.hfSpokenChars || 0);
        if (!fresh.trim()) return;
        const finished = !!force || /\n\s*(?:\*\*)?(?:RU|FIX|SCORE)/i.test(String(state.aiStream || ''));
        const split = splitSpeakable(fresh, finished);
        if (!split.parts.length) return;
        state.hfSpokenChars = portion.length - split.rest.length;
        state.hfSpokenNext = portion.trim();   // speakQuestion увидит: уже озвучено
        state.fillerSpokenAt = Date.now();     // вставка «Hmm…» больше не нужна
        state.lastSpeechEndAt = 0;
        split.parts.forEach(enqueueSpeech);
    }

    // Ждём, пока договорит потоковая озвучка, и сразу включаем слушание.
    function waitForSpeechThenListen() {
        if (!state || !state.handsFree || state.paused) return;
        let tries = 60; // максимум ~15 с
        const tick = () => {
            if (!state) return;
            if (!speechBusy() || tries-- <= 0) {
                startListening();
                return;
            }
            setTimeout(tick, 200);
        };
        setTimeout(tick, 250);
    }

    // Короткая фраза голосом, после которой снова слушаем (аварийный путь).
    function speakShortThenListen(line) {
        if (!state) return;
        let speakOn = true;
        try { speakOn = localStorage.getItem('sysadmin-trainer-dialogue-speak') !== 'off'; } catch { /* ignore */ }
        if (typeof Speech === 'undefined' || !speakOn) { startListening(); return; }
        try { Speech.speak(line, ttsLang(state.def), { onDone: startListening }); } catch (e) { /* ignore */ }
        // Если озвучка молчит — всё равно продолжаем разговор.
        setTimeout(() => { if (state && state.handsFree && !state.listening && !state.paused) startListening(); }, 6000);
    }

    // Предохранитель живого режима: браузер может молча проглотить озвучку
    // (нет голосов, звук выключен) — тогда onDone не придёт и разговор замрёт.
    // Сторожевой таймер озвучки: браузер может молча проглотить фразу (нет голосов,
    // звук выключен) — тогда onDone не придёт и живой разговор замрёт. Получает
    // колбэки параметрами, потому что живёт на уровне модуля.
    function armSpeechWatchdog(onDone, isFired) {
        if (typeof onDone !== 'function') return;
        const t0 = Date.now();
        const myState = state; // сторож живёт только для этого разговора
        const wd = setInterval(() => {
            if (isFired() || state !== myState || state.phase === 'done' || state.paused) { clearInterval(wd); return; }
            const now = Date.now();
            const st = Speech.getLastStatus ? Speech.getLastStatus() : null;
            // Статус относится именно к этому вызову озвучки (он сбрасывается на каждый speak).
            const fresh = !!(st && st.at >= t0 - 50);
            const neverStarted = fresh && !st.started && now - t0 > 6000; // браузер молча проглотил фразу
            const silent = !Speech.isSpeaking() && now - t0 > 4000;
            // Ожидаемая длительность фразы + запас: onend может не прийти вовсе.
            const words = String((state.currentQ && state.currentQ.bot) || '').split(/\s+/).length;
            const cap = Math.max(7000, words * 450 + 3000);
            if (neverStarted || silent || now - t0 > cap) {
                clearInterval(wd);
                onDone();
            }
        }, 1000);
    }

    // ---------- Текущая реплика ----------

    function renderTurn(body) {
        const q = state.currentQ;
        const total = state.length;
        const done = state.turns.length;
        const isRecording = state.recording;
        // Разбор прошлой реплики, чтобы замечание не исчезало в потоке разговора.
        const lastTurn = state.turns.length ? state.turns[state.turns.length - 1] : null;
        const lastFix = lastTurn && lastTurn.aiFix ? lastTurn.aiFix
            : (lastTurn && lastTurn.mistakes && lastTurn.mistakes.length ? lastTurn.mistakes.map((m) => m.fix).join('; ') : '');
        // Панель живого режима нужна и в текстовом режиме — из неё возвращаются к голосу.
        const hfBar = state.handsFree ? `
            <div class="hf-bar">
                <span class="hf-status" id="hfStatus">${hfStatusText()}</span>
                <span class="hf-actions">
                    <button class="audio-btn" id="hfPauseBtn">${state.paused ? '▶ Продолжить' : '⏸ Пауза'}</button>
                    <button class="audio-btn" id="hfCaptionsBtn" title="Субтитры: показывать текст на экране">CC ${state.captions ? 'вкл' : 'выкл'}</button>
                    <button class="audio-btn" id="hfTypeBtn">${state.showType ? '🎙 Голосом' : '⌨ написать'}</button>
                    <button class="audio-btn" id="hfFinishBtn" title="Закончить разговор и получить разбор ошибок">🏁 Завершить</button>
                </span>
            </div>` : '';

        let reaction = '';
        if (state.phase === 'react' && state.last) {
            const l = state.last;
            if (state.aiMode) {
                // ИИ-режим: разбор от модели (следующая реплика придёт отдельным пузырём).
                reaction = `
                    ${l.aiBusy ? `
                    <div class="dlg-bot dlg-reaction">
                        <div class="dlg-speaker">🤖 ИИ · <span id="convStreamTime">0.0 с</span></div>
                        <div class="dlg-line" id="convStream">${state.captions ? esc(state.aiStream || '') : '🤖 Собеседник печатает… (субтитры выключены)'}</div>
                        <div class="conv-tip" id="convStreamTip">Модель печатает ответ — кнопка микрофона станет активной сразу после её реплики.</div>
                    </div>` : ''}
                    <div class="dlg-answer">
                        <div class="dlg-answer-score ${l.score >= 50 ? 'good' : 'bad'}">${l.score}%</div>
                        <div class="dlg-answer-detail">
                            <div class="dlg-answer-text">Ты сказал: «${esc(l.text || '(тишина)')}»</div>
                            ${l.aiFix ? `<div class="conv-ai-fix">🛠 ИИ: ${esc(l.aiFix)}</div>`
                                : (l.aiBusy ? '' : (l.aiDone ? '<div class="exam-found">✓ ИИ не нашёл ошибок в этой фразе</div>' : ''))}
                            ${l.mistakes.length ? `<div class="exam-missed">Автопроверка: ${l.mistakes.map((m) => esc(m.fix)).join('; ')}</div>` : ''}
                            ${typeof l.clarity === 'number' && l.clarity < 50 ? '<div class="dlg-note">Речь распознана нечётко — говори медленнее и ближе к микрофону.</div>' : ''}
                            ${l.meta ? `<div class="dlg-note">Ответила модель ${esc(l.meta.model || '—')}${l.meta.elapsed ? ' за ' + (l.meta.elapsed / 1000).toFixed(1) + ' с' : ''}</div>` : ''}
                        </div>
                    </div>
                    ${!l.aiBusy && state.nextLine ? `
                        <div class="dlg-drill-row">
                            <div class="dlg-drill-text">
                                <div class="dlg-drill-sample">${esc(state.nextLine.bot)}</div>
                                <div class="dlg-drill-goal">🎤 Повтори фразу собеседника вслух — тренировка произношения (идёт в «Чёткость речи»)</div>
                            </div>
                            <div class="dlg-actions">
                                <button class="audio-btn" id="convPronPlayBtn">▶</button>
                                <button class="audio-btn slow" id="convPronSlowBtn">🐢</button>
                                <button class="audio-btn mic" id="convPronMicBtn">🎤</button>
                                <span class="dlg-drill-score" id="convPronScore"></span>
                            </div>
                        </div>` : ''}
                    ${state.aiError ? `<div class="voice-warn">🤖 ${esc(state.aiError)} <button class="audio-btn" id="convAiRetryBtn">🔁 Повторить запрос</button></div>` : ''}
                    ${l.aiRaw && !l.aiFix ? `<div class="dlg-bot dlg-reaction"><div class="dlg-speaker">🧑‍💼 Собеседник (сырой ответ ИИ)</div><div class="dlg-line">${state.captions ? esc(l.aiRaw) : '🔊 Субтитры выключены'}</div></div>` : ''}
                    ${!l.aiBusy ? `
                        <div class="dlg-actions">
                            <button class="exam-answer-btn" id="convNextBtn">${state.turns.length + 1 >= state.length ? 'Завершить и разобрать 🏁' : 'Дальше →'}</button>
                        </div>` : ''}`;
            } else {
                const reactionLine = l.ok ? pickReaction('good') : pickReaction('bad');
                reaction = `
                    <div class="dlg-bot dlg-reaction ${l.ok ? 'good' : 'bad'}">
                        <div class="dlg-speaker">🧑‍💼 Собеседник</div>
                        <div class="dlg-line">${esc(reactionLine)}</div>
                    </div>
                    <div class="dlg-answer">
                        <div class="dlg-answer-score ${l.ok ? 'good' : 'bad'}">${l.score}%</div>
                        <div class="dlg-answer-detail">
                            <div class="dlg-answer-text">Ты сказал: «${esc(l.text || '(тишина)')}»</div>
                            ${l.found.length ? `<div class="exam-found">✓ ${esc(l.found.join(', '))}</div>` : ''}
                            ${l.missed.length ? `<div class="exam-missed">✗ ${esc(l.missed.join(', '))}</div>` : ''}
                            ${typeof l.clarity === 'number' && l.clarity < 50 ? '<div class="dlg-note">Речь распознана нечётко — говори медленнее и ближе к микрофону.</div>' : ''}
                        </div>
                    </div>
                    ${l.mistakes.length ? `
                        <div class="conv-mistakes">
                            <div class="conv-mistakes-head">🛠 Замечания по этой реплике:</div>
                            ${l.mistakes.map((m) => `<div class="conv-mistake"><code>${esc(m.found)}</code> → <strong>${esc(m.fix)}</strong><span class="conv-mistake-why">${esc(m.why)}</span></div>`).join('')}
                        </div>` : ''}
                    ${!l.ok && state.attempts < 2 ? `
                        <div class="dlg-actions">
                            <button class="exam-answer-btn" id="convRetryBtn">🎤 Попробовать снова</button>
                            <button class="audio-btn ghost" id="convForceNextBtn">Продолжить разговор →</button>
                        </div>` : `
                        <div class="dlg-actions">
                            <button class="exam-answer-btn" id="convNextBtn">${done >= total ? 'Завершить и разобрать 🏁' : 'Дальше →'}</button>
                        </div>`}
                    ${!l.ok && q.sample ? `<div class="dlg-sample">Эталон: <strong>${esc(q.sample)}</strong>
                        <button class="audio-btn" data-conv-play-sample="current">▶</button></div>` : ''}`;
            }
        }

        body.innerHTML = `
            <div class="dlg-head">
                <button class="audio-btn ghost" id="convListBtn">← Все темы</button>
                <span class="dlg-progress-label">${state.def.icon} ${state.def.title} · ответ ${Math.min(done + 1, total)} из ${total}</span>
                <button class="audio-btn ghost" id="convFinishBtn" title="Закончить раньше и посмотреть разбор">🏁 Завершить</button>
            </div>
            <div class="dlg-progress-bar"><div style="width:${(done / total) * 100}%"></div></div>
            ${hfBar}
            <div class="dlg-bot">
                <div class="dlg-speaker">🧑‍💼 Собеседник</div>
                ${state.captions
                    ? `<div class="dlg-line">${esc(q.bot)}</div>`
                    : '<div class="dlg-line dlg-line-muted">🔊 Субтитры выключены — слушай реплику (включить: CC в панели сверху)</div>'}
                ${state.showTrans ? `<div class="dlg-ru">${esc(q.ru)}</div>` : ''}
                <div class="dlg-actions">
                    <button class="audio-btn" id="convPlayBtn">▶ Прослушать</button>
                    <button class="audio-btn slow" id="convSlowBtn">🐢 Медленно</button>
                    <button class="audio-btn" id="convTransBtn">${state.showTrans ? '🙈 Скрыть перевод' : '🇷🇺 Перевод'}</button>
                </div>
                ${state.speakWarn ? '<div class="voice-warn">🔇 Озвучка не началась. Нажми «▶ Прослушать» (браузеры запускают синтез речи после клика) или выбери другой голос в строке «🗣 Голос ИИ» вверху.</div>' : ''}
            </div>
            <div class="dlg-hint">💡 Подсказка: ${esc(q.hint)}</div>
            ${reaction}
            ${!reaction && state.phase === 'turn' ? `
                ${state.aiBusy ? `
                    <div class="dlg-bot dlg-reaction">
                        <div class="dlg-speaker">🤖 ИИ · <span id="convStreamTime">0.0 с</span></div>
                        <div class="dlg-line" id="convStream">${state.captions ? esc(state.aiStream || '') : '🤖 Собеседник печатает… (субтитры выключены)'}</div>
                        <div class="conv-tip" id="convStreamTip">Модель печатает ответ — текст появляется по мере генерации.</div>
                        <div class="dlg-actions">
                            <button class="audio-btn mic" id="convMicBtn" disabled title="Микрофон включится, когда собеседник договорит">🎤 Сказать в микрофон</button>
                            <span class="conv-tip">станет активной сразу после ответа собеседника</span>
                            <button class="audio-btn ghost" id="convAiCancelBtn">⏹ Отказаться от ИИ (по сценарию)</button>
                        </div>
                    </div>
                    ${state.aiError ? `<div class="voice-warn">🤖 ${esc(state.aiError)} <button class="audio-btn" id="convAiRetryBtn">🔁 Повторить запрос</button></div>` : ''}
                ` : `
                ${hfActive() ? `
                <div class="hf-live">
                    <div class="hf-live-head" id="hfLiveHead">${hfLiveHeadText()}</div>
                    ${state.captions ? `<div class="hf-live-text" id="hfCaption">${esc(state.liveCaption || '') || (state.listening ? '…' : '')}</div>` : ''}
                    ${lastFix ? `<div class="hf-last-fix">🛠 Из прошлой реплики: ${esc(lastFix)}</div>` : ''}
                    ${state.hfNote ? `<div class="hf-note" id="hfNote">${esc(state.hfNote)}</div>` : ''}
                    ${state.hfError ? `<div class="voice-warn">${esc(state.hfError)}</div>` : ''}
                    <div class="conv-tip">Скажи фразу и просто сделай паузу — ответ уйдёт сам. Если распознавание шумит, нажми «⌨ написать».</div>
                </div>` : `
                <div class="conv-answer-block">
                    <div class="conv-input-row">
                        <textarea id="convAnswer" class="conv-input" rows="3" placeholder="${(state.def.lang === 'ru' ? 'Отвечай как на собеседовании — по делу, с командами и шагами…' : state.def.lang === 'eo' ? 'Напиши ответ на эсперанто…' : 'Напиши ответ на английском (можно надиктовать и поправить)…')}">${esc(state.draft)}</textarea>
                    </div>
                    <div class="dlg-actions">
                        ${isRecording ? `
                            <div class="mic-live">
                                <div class="mic-live-head"><span class="mic-pulse"></span> Слушаю… говори на ${langLabel(state.def)}</div>
                                <div class="mic-live-text" id="micLiveText">${esc(liveText) || '…'}</div>
                                <button class="audio-btn" id="convMicStopBtn">Остановить</button>
                            </div>` : `
                            <button class="exam-answer-btn" id="convMicBtn">🎤 Сказать в микрофон</button>
                            <button class="answer-btn" id="convSubmitBtn">✅ Отправить ответ</button>
                            <button class="audio-btn ghost" id="convSkipBtn">Пропустить реплику</button>`}
                    </div>
                    <div class="conv-tip">${state.aiMode ? '🤖 Живой ИИ: после отправки собеседник ответит и разберёт ошибки.' : 'Можно печатать и исправлять текст перед отправкой — оценка смысла идёт по этому полю.'}</div>
                </div>`}`}` : ''}
            <div class="dlg-prev">${prevSummary()}</div>`;
    }

    function prevSummary() {
        if (!state.turns.length) return '';
        return state.turns.map((t, i) => `
            <div class="dlg-prev-row">
                <span>${i + 1}.</span>
                <span class="dlg-prev-text">${esc(t.text || '(тишина)')}</span>
                <span class="pron-score ${t.score >= 70 ? 'good' : t.score >= 50 ? 'mid' : 'bad'}">${t.score}%</span>
            </div>`).join('');
    }

    function pickReaction(kind) {
        const set = (CONV_REACTIONS[state.def.lang] || CONV_REACTIONS.en)[kind] || CONV_REACTIONS.en[kind];
        return set[Math.floor(Math.random() * set.length)];
    }

    // ---------- Микрофон ----------

    function startMic() {
        if (typeof Mic === 'undefined' || !Mic.isSupported()) {
            setDraftNote('Микрофон недоступен (нужен Chrome/Edge и интернет) — отвечай текстом.');
            return;
        }
        state.recording = true;
        liveText = '';
        render();
        Speech.stop();
        Mic.start({
            lang: recogLang(state.def),
            onInterim: (text) => {
                liveText = text;
                const el = document.getElementById('micLiveText');
                if (el) el.textContent = text || '…';
            },
            onEnd: (finalText) => {
                if (!state) return;
                state.recording = false;
                state.rawSpeech = finalText || '';
                state.draft = (finalText || '').trim();
                liveText = '';
                // Главное для «живого» разговора: сказал — сразу ушло собеседнику,
                // без лишнего клика. Текст всё равно виден в разборе реплики.
                if (state.draft) {
                    finishTurn(state.draft);
                    return;
                }
                render();
                setDraftNote('🎤 Не расслышал — скажи ещё раз или напиши текстом.');
            },
            onError: (err) => {
                if (!state) return;
                state.recording = false;
                liveText = '';
                render();
                const notes = {
                    'not-allowed': 'Доступ к микрофону запрещён — разреши его в браузере.',
                    'no-speech': 'Речь не распознана — говори громче и ближе к микрофону.',
                    'network': 'Распознавание речи требует интернет-соединения.',
                };
                setDraftNote('🎤 ' + (notes[err] || ('Ошибка: ' + err)));
            },
        });
    }

    function setDraftNote(text) {
        const body = document.getElementById('convBody');
        if (!body) return;
        const div = document.createElement('div');
        div.className = 'voice-warn';
        div.textContent = text;
        body.prepend(div);
        setTimeout(() => div.remove(), 7000);
    }

    // ---------- Ход беседы ----------

    function submit() {
        if (!state || state.phase !== 'turn') return;
        const box = document.getElementById('convAnswer');
        const text = box ? box.value : state.draft;
        state.draft = text || '';
        finishTurn(text);
    }

    function finishTurn(text) {
        const q = state.currentQ;
        state.hfNote = '';
        state.fillerSpokenAt = 0;
        state.hfSpokenNext = '';
        state.hfSpokenChars = 0;
        clearSpeechQueue();
        const analysis = analyzeAnswer(text, state.def.lang);
        const clarity = (state.rawSpeech && state.def.lang !== 'eo' && q.sample)
            ? Mic.scorePronunciation(q.sample, state.rawSpeech) : null;
        state.attempts += 1;
        state.last = {
            text: String(text || ''),
            words: analysis.words,
            mistakes: analysis.mistakes,
            cyrillicWords: analysis.cyrillicWords,
            fillers: analysis.fillers,
            isShort: analysis.isShort,
            clarity,
            score: 0,
            ok: true,
            found: [],
            missed: [],
            aiFix: null,
            aiDone: false,
            aiRaw: '',
            aiBusy: false,
        };

        // ИИ-режим: балл, исправления и следующую реплику даёт модель.
        if (state.aiMode && typeof AI !== 'undefined' && AI.isReady()) {
            state.last.aiBusy = true;
            state.last.score = analysis.words >= 8 ? 60 : 45; // временная оценка, пока ИИ думает
            state.phase = 'react';
            render();
            aiTurn(String(text || ''));
            return;
        }

        // Сценарный режим: смысл по ключевым словам.
        const scored = scoreAnswer(q, text, state.rawSpeech, state.def.lang);
        state.last.score = scored.score;
        state.last.ok = scored.ok;
        state.last.found = scored.found;
        state.last.missed = scored.missed;
        state.phase = 'react';
        render();
        if (typeof App !== 'undefined' && App.rewardConversationTurn) App.rewardConversationTurn(state.last.score);
        scheduleNextInHandsFree();
    }

    function retry() {
        if (!state) return;
        state.last = null;
        state.phase = 'turn';
        render();
    }

    function skip() {
        if (!state) return;
        state.attempts = 2;
        state.rawSpeech = '';
        state.last = null;
        finishTurn('');
    }

    // Зафиксировать последний ответ (если он ещё не в списке реплик).
    function pushLast() {
        if (state && state.last) {
            state.turns.push({ ...state.last, questionRef: state.currentQ, question: state.currentQ.bot });
            state.last = null;
        }
    }

    function next() {
        if (!state || !state.last) return;
        if (state.last.aiBusy) return; // ждём ответ модели
        // Запоминаем вопрос, на который отвечал пользователь (для транскрипта и отработки).
        pushLast();
        state.attempts = 0;
        state.draft = '';
        state.rawSpeech = '';
        if (state.turns.length >= state.length) return finishRun();
        // ИИ-режим: следующая реплика уже пришла от модели.
        if (state.aiMode && state.nextLine) {
            state.currentQ = state.nextLine;
            state.nextLine = null;
            state.phase = 'turn';
            render();
            speakQuestion({ onDone: state.handsFree ? startListening : null });
            return;
        }
        // Ветвление: вопрос с trigger-словом из последнего ответа, иначе — следующий в пуле.
        const pool = state.def.questions.map((q, i) => ({ ...q, id: 'q' + i }));
        const lastText = state.turns[state.turns.length - 1].text || '';
        state.currentQ = pickNextQuestion(pool, lastText, state.askedIds);
        if (!state.currentQ) return finishRun();
        state.askedIds.push(state.currentQ.id);
        state.phase = 'turn';
        render();
        speakQuestion({ onDone: state.handsFree ? startListening : null });
    }

    function finishRun() {
        stopListening();
        if (state && state.paused) state.paused = false;
        pushLast(); // досрочное завершение не теряет текущий ответ
        const metrics = computeMetrics(state.turns);
        const result = saveResult(state.def.id, metrics.avgScore, state.turns.map((t) => t.score), metrics.totalWords);
        state.phase = 'done';
        renderDone(document.getElementById('convBody'), metrics, result);
        if (typeof App !== 'undefined' && App.rewardConversation) App.rewardConversation(metrics.avgScore, metrics.totalWords, state.aiMode);
        // Словарь ошибок: офлайн-правила + исправления от ИИ попадают в «📖 Мои ошибки».
        if (typeof Mistakes !== 'undefined' && state.turns.length) {
            const added = Mistakes.recordFromConversation(state.turns, state.def.lang);
            if (added && typeof App !== 'undefined' && App.notifyMistakes) App.notifyMistakes(added);
        }
        // Письменный разбор от ИИ — отдельным запросом, чтобы отчёт показался сразу.
        if (state.aiMode && typeof AI !== 'undefined' && AI.isReady() && state.turns.length) aiRunAnalysis();
    }

    function verdictFor(avg) {
        if (avg >= 80) return '🏆 Отличный разговор — ты держишь беседу уверенно';
        if (avg >= 60) return '👍 Хороший разговор — тебя понимают, есть что отшлифовать';
        if (avg >= 40) return '📚 Средне — смысл доходит частично, посмотри разбор и фразы ниже';
        return '🔄 Разговор состоялся, но ответы короткие — попробуй длиннее и с деталями';
    }

    function renderDone(body, metrics, result) {
        if (!body) return;
        const turns = state.turns;
        const rows = turns.map((t, i) => `
            <tr>
                <td>${i + 1}</td>
                <td>${esc(shorten(t.question || ''))}</td>
                <td>${esc(t.text || '(тишина)')}</td>
                <td class="${t.score >= 70 ? 'term-ok' : t.score >= 50 ? '' : 'term-err'}"><strong>${t.score}%</strong></td>
                <td>${typeof t.clarity === 'number' ? t.clarity + '%' : '—'}</td>
            </tr>`).join('');

        // Сводка ошибок: сколько раз каждая и примеры.
        const mistakeMap = {};
        turns.forEach((t) => t.mistakes.forEach((m) => {
            if (!mistakeMap[m.id]) mistakeMap[m.id] = { ...m, count: 0, examples: [] };
            mistakeMap[m.id].count += 1;
            if (mistakeMap[m.id].examples.length < 3) mistakeMap[m.id].examples.push(t.text);
        }));
        const mistakeRows = Object.values(mistakeMap).map((m) => `
            <div class="conv-mistake-card">
                <div class="conv-mistake-head"><span class="conv-mistake-count">×${m.count}</span> <strong>${esc(m.fix)}</strong></div>
                <div class="conv-mistake-why">${esc(m.why)}</div>
                <div class="conv-mistake-ex">Ты сказал: ${m.examples.map((e) => `«${esc(e)}»`).join(', ')}</div>
            </div>`).join('');

        // Русские вкрапления.
        const cyr = [];
        turns.forEach((t) => (t.cyrillicWords || []).forEach((w) => { if (!cyr.includes(w)) cyr.push(w); }));

        // Фразы для отработки: реплики с баллом ниже 70.
        const weak = turns.map((t, i) => ({ t, i })).filter((x) => x.t.score < 70);
        const drill = weak.map((x) => {
            const q = x.t.questionRef || {};
            return `
            <div class="dlg-drill-row">
                <div class="dlg-drill-text">
                    <div class="dlg-drill-sample">${esc(q.sample || '')}</div>
                    <div class="dlg-drill-goal">Ответ на вопрос: ${esc(q.bot || '')}</div>
                </div>
                <div class="dlg-actions">
                    <button class="audio-btn" data-conv-play-drill="${x.i}">▶</button>
                    <button class="audio-btn slow" data-conv-slow-drill="${x.i}">🐢</button>
                    <button class="audio-btn mic" data-conv-drill-mic="${x.i}">🎤</button>
                    <span class="dlg-drill-score" id="convDrillScore${x.i}"></span>
                </div>
            </div>`;
        }).join('');

        // Транскрипт с озвучкой реплик собеседника.
        const transcript = turns.map((t, i) => `
            <div class="conv-transcript-row">
                <div class="conv-transcript-bot">🧑‍💼 ${esc(t.questionRef && t.questionRef.bot ? t.questionRef.bot : t.question || '')}
                    <button class="audio-btn" data-conv-play-bot="${i}">▶</button></div>
                <div class="conv-transcript-user">🙋 ${esc(t.text || '(тишина)')}</div>
                ${t.mistakes.length ? `<div class="conv-transcript-fix">→ ${t.mistakes.map((m) => esc(m.fix)).join('; ')}</div>` : ''}
            </div>`).join('');

        const metricsCards = [
            { label: 'Реплик', value: metrics.turns },
            { label: 'Слов сказано', value: metrics.totalWords },
            { label: 'Слов в ответе', value: metrics.avgWords },
            { label: 'Смысл', value: metrics.avgScore + '%' },
            { label: 'Чёткость речи', value: metrics.avgClarity === null ? '—' : metrics.avgClarity + '%' },
            { label: 'Ошибок найдено', value: metrics.mistakes },
        ].map((c) => `<div class="conv-metric"><div class="conv-metric-value">${c.value}</div><div class="conv-metric-label">${c.label}</div></div>`).join('');

        body.innerHTML = `
            <div class="exam-result">
                <div class="dlg-head">
                    <button class="audio-btn ghost" id="convListBtn">← Все темы</button>
                    <span class="dlg-progress-label">${state.def.icon} ${state.def.title} · разбор разговора</span>
                </div>
                <div class="exam-avg">${metrics.avgScore}%</div>
                <div class="exam-verdict">${verdictFor(metrics.avgScore)}</div>
                <div class="placement-level-badge">Лучший результат по теме: <strong>${result.best}%</strong> · разговоров: ${result.runs} · слов всего: ${result.words}</div>
                <div class="conv-metrics">${metricsCards}</div>
                ${state.aiMode ? `
                    <h3 class="dlg-drill-head">🤖 Разбор от ИИ</h3>
                    ${state.aiAnalysisBusy ? `
                        <div class="dlg-bot dlg-reaction">
                            <div class="dlg-speaker">🤖 ИИ · <span id="convStreamTime">0.0 с</span></div>
                            <div class="dlg-line" id="convStream">${state.captions ? esc(state.aiStream || '') : '🤖 Собеседник печатает… (субтитры выключены)'}</div>
                            <div class="conv-tip">Разбор пишется по ходу — текст появляется по мере генерации.</div>
                        </div>` : ''}
                    ${state.aiAnalysis ? `<div class="ai-analysis">${esc(state.aiAnalysis).replace(/\n/g, '<br>')}</div>` : ''}
                    ${!state.aiAnalysisBusy && !state.aiAnalysis ? `<p class="exam-sub">Разбор от ИИ недоступен${state.aiError ? ': ' + esc(state.aiError) : ''}.
                        <button class="audio-btn" id="convAiAnalysisRetryBtn">🔁 Повторить разбор</button> Ниже работает автоматический разбор.</p>` : ''}` : ''}
                ${cyr.length ? `<div class="voice-warn">🇷🇺 В ответах проскакивали русские слова: ${cyr.map((w) => esc(w)).join(', ')}. Попробуй заранее вспомнить их по-английски.</div>` : ''}
                ${metrics.avgWords < 5 ? `<div class="voice-warn">✍️ Ответы были короткими (в среднем ${metrics.avgWords} слов). Цель — 2–3 предложения: тема + деталь + причина (because …).</div>` : ''}
                <h3 class="dlg-drill-head">🛠 Разбор ошибок</h3>
                ${mistakeRows || '<p class="exam-sub">Грубых ошибок по таблице типовых правил не найдено — отлично!</p>'}
                <h3 class="dlg-drill-head">📋 Разговор целиком</h3>
                <table class="exam-table">
                    <tr><th>№</th><th>Вопрос</th><th>Твой ответ</th><th>Смысл</th><th>Чёткость</th></tr>
                    ${rows}
                </table>
                <div class="conv-transcript">${transcript}</div>
                <h3 class="dlg-drill-head">🔁 Фразы для отработки</h3>
                ${weak.length ? drill : '<p class="exam-sub">Все ответы были сильными — можно переходить к теме уровнем выше.</p>'}
                <h3 class="dlg-drill-head">📚 Слова темы</h3>
                <div class="conv-vocab">${state.def.vocab.map((v) => {
                    const used = turns.some((t) => t.text.toLowerCase().includes(v.en.toLowerCase().split(' ')[0]));
                    return `<span class="conv-vocab-chip ${used ? 'used' : ''}">${used ? '✓ ' : ''}${v.en} — ${v.ru}</span>`;
                }).join('')}</div>
                <div class="dlg-actions">
                    <button class="exam-start-btn" id="convAgainBtn">Поговорить заново</button>
                    <button class="audio-btn ghost" id="convMistakesBtn">📖 Отработать мои ошибки</button>
                    <button class="audio-btn ghost" id="convListBtn2">Выбрать другую тему</button>
                </div>
            </div>`;
    }

    function shorten(text) {
        const t = String(text || '');
        return t.length > 46 ? t.slice(0, 43) + '…' : t;
    }

    // Отработка фразы: микрофон → оценка против эталона темы.
    function drillMic(idx) {
        const t = state.turns[idx];
        const q = t && t.questionRef;
        if (!q || typeof Mic === 'undefined' || !Mic.isSupported()) return;
        const scoreEl = document.getElementById('convDrillScore' + idx);
        if (scoreEl) scoreEl.textContent = '… слушаю';
        Speech.stop();
        Mic.start({
            lang: recogLang(state.def),
            onEnd: (finalText) => {
                const score = Mic.scorePronunciation(q.sample, finalText);
                if (scoreEl) {
                    scoreEl.textContent = `«${finalText || '(тишина)'}» — ${score}%`;
                    scoreEl.className = 'dlg-drill-score ' + (score >= 70 ? 'good' : score >= 50 ? 'mid' : 'bad');
                }
                if (typeof App !== 'undefined' && App.rewardDrill) App.rewardDrill(score);
            },
            onError: (err) => { if (scoreEl) scoreEl.textContent = 'Ошибка микрофона: ' + err; },
        });
    }

    // ---------- Роутер кликов ----------

    function handleClick(e) {
        const openBtn = e.target.closest('[data-conv-open]');
        if (openBtn) { start(openBtn.dataset.convOpen); return true; }
        if (!state) return false;
        // Переключатель «живой ИИ» в интро.
        const aiTgl = e.target.closest('#convAiToggle');
        if (aiTgl) { state.aiMode = !!aiTgl.checked; render(); return true; }
        // Живой режим: тумблеры, пауза, субтитры, завершение, текстовый ввод.
        const hfTgl = e.target.closest('#convHfToggle');
        if (hfTgl) { toggleHandsFree(!!hfTgl.checked); return true; }
        const ccTgl = e.target.closest('#convCcToggle');
        if (ccTgl) { toggleCaptions(!!ccTgl.checked); return true; }
        if (e.target.closest('#hfPauseBtn')) { togglePause(); return true; }
        if (e.target.closest('#hfCaptionsBtn')) { toggleCaptions(!state.captions); return true; }
        if (e.target.closest('#hfFinishBtn')) { finishRun(); return true; }
        if (e.target.closest('#hfTypeBtn')) {
            state.showType = !state.showType;
            if (state.showType) { stopListening(); render(); }
            else { render(); startListening(); }
            return true;
        }
        // Повтор запроса к ИИ после сбоя (и в начале разговора, и в середине).
        if (e.target.closest('#convAiRetryBtn')) {
            if (state.last && state.phase === 'react') aiTurn('', true);
            else aiBegin(true);
            return true;
        }
        // Отказаться от ИИ в начале разговора — продолжить по сценарию.
        if (e.target.closest('#convAiCancelBtn')) {
            aiFallback('ИИ отключён по твоей просьбе — продолжаем по сценарию.');
            return true;
        }
        // Повторить письменный разбор от ИИ.
        if (e.target.closest('#convAiAnalysisRetryBtn')) {
            state.aiError = null;
            aiRunAnalysis();
            return true;
        }
        // Тренировка произношения: повторить фразу собеседника (▶ / 🐢 / 🎤).
        if (e.target.closest('#convPronPlayBtn') && state.nextLine) {
            Speech.speak(state.nextLine.bot, ttsLang(state.def), { chunk: true });
            return true;
        }
        if (e.target.closest('#convPronSlowBtn') && state.nextLine) {
            Speech.speak(state.nextLine.bot, ttsLang(state.def), { rate: 0.62 });
            return true;
        }
        if (e.target.closest('#convPronMicBtn')) { pronMic(); return true; }
        // «Все темы» = выйти из разговора (иначе слушание продолжалось бы в фоне).
        if (e.target.closest('#convListBtn') || e.target.closest('#convListBtn2')) { close(); renderList(); return true; }
        if (e.target.closest('#convBeginBtn')) { begin(state.length); return true; }
        const lenBtn = e.target.closest('[data-conv-len]');
        if (lenBtn) {
            state.length = parseInt(lenBtn.dataset.convLen, 10);
            render();
            return true;
        }
        if (e.target.closest('#convPlayBtn')) { state.speakWarn = false; speakQuestion(); return true; }
        if (e.target.closest('#convSlowBtn')) { Speech.speak(state.currentQ.bot, ttsLang(state.def), { rate: 0.62 }); return true; }
        if (e.target.closest('#convTransBtn')) { state.showTrans = !state.showTrans; render(); return true; }
        if (e.target.closest('#convMicBtn')) { startMic(); return true; }
        if (e.target.closest('#convMicStopBtn')) { Mic.stop(); return true; }
        if (e.target.closest('#convSubmitBtn')) { submit(); return true; }
        if (e.target.closest('#convSkipBtn')) { skip(); return true; }
        if (e.target.closest('#convRetryBtn')) {
            // Сохраняем ответ пользователя для правки.
            const l = state.last;
            state.draft = l ? l.text : '';
            retry();
            return true;
        }
        if (e.target.closest('#convForceNextBtn') || e.target.closest('#convNextBtn')) { next(); return true; }
        if (e.target.closest('#convFinishBtn')) { finishRun(); return true; }
        if (e.target.closest('#convAgainBtn')) { start(state.def.id); return true; }
        const playSample = e.target.closest('[data-conv-play-sample]');
        if (playSample) { Speech.speak(state.currentQ.sample, ttsLang(state.def), { chunk: true }); return true; }
        const playDrill = e.target.closest('[data-conv-play-drill]');
        if (playDrill) {
            const t = state.turns[parseInt(playDrill.dataset.convPlayDrill, 10)];
            if (t && t.questionRef) Speech.speak(t.questionRef.sample, ttsLang(state.def), { chunk: true });
            return true;
        }
        const slowDrill = e.target.closest('[data-conv-slow-drill]');
        if (slowDrill) {
            const t = state.turns[parseInt(slowDrill.dataset.convSlowDrill, 10)];
            if (t && t.questionRef) Speech.speak(t.questionRef.sample, ttsLang(state.def), { rate: 0.62 });
            return true;
        }
        const playBot = e.target.closest('[data-conv-play-bot]');
        if (playBot) {
            const t = state.turns[parseInt(playBot.dataset.convPlayBot, 10)];
            if (t && t.questionRef) Speech.speak(t.questionRef.bot, ttsLang(state.def), { chunk: true });
            return true;
        }
        const drill = e.target.closest('[data-conv-drill-mic]');
        if (drill) { drillMic(parseInt(drill.dataset.convDrillMic, 10)); return true; }
        return false;
    }

    function close() {
        if (typeof Speech !== 'undefined') Speech.stop();
        // (сторожевой таймер озвучки останавливается сам: он проверяет state.phase)
        if (typeof Mic !== 'undefined') Mic.stop();
        if (state) {
            if (state.hfTimer) { clearInterval(state.hfTimer); state.hfTimer = null; }
            state.handsFree = false; // глушим автопродолжение после закрытия панели
        }
        stopHfTimers();
        stopAiTimer();
        state = null;
        liveText = '';
    }

    // ---------- Живой режим (hands-free): отсчёт, слушание, субтитры ----------

    const SILENCE_MS = 1500;      // базовое окно тишины (используется как база расчёта)

    // Окно тишины не константа: оно зависит от того, похоже ли, что человек договорил.
    // Короткая фраза или висячий союз — ждём дольше; явный знак конца, который поставило
    // распознавание, — можно отвечать быстрее. Медленная речь = больше времени на паузу.
    function silenceWindow(text, wordsPerSec) {
        const t = String(text || '').trim();
        const words = t ? t.split(/\s+/).filter(Boolean).length : 0;
        if (!words) return 1400;
        let ms = SILENCE_MS;
        if (words <= 2) ms = 1900;                            // только начал говорить
        else if (words <= 5) ms = 1550;                       // короткая, но осмысленная
        if (/[.!?…]["')\]»]?$/.test(t)) ms = 950;             // распознавание закрыло фразу
        // Висячий союз/предлог на конце — почти наверняка середина предложения.
        if (/(?:^|\s)(?:и|а|но|или|потому|что|чтобы|если|когда|же|to|and|but|or|because|so|the|a|an|of|in|with|for|that|my|your)$/i.test(t)) {
            ms = Math.max(ms, 2200);
        }
        const wps = wordsPerSec && wordsPerSec > 0 ? wordsPerSec : 2.2;
        if (wps < 1.3) ms = Math.round(ms * 1.5);             // очень медленная речь
        else if (wps < 1.8) ms = Math.round(ms * 1.25);       // говорит неспешно
        else if (wps > 3.2) ms = Math.round(ms * 0.85);       // тараторит — не тянем
        if (words >= 16) ms = Math.min(ms, 1150);             // длинная тирада, конец рядом
        return Math.max(650, Math.min(3300, ms));
    }
    const REACT_DELAY_MS = 1600;  // сколько показываем разбор, прежде чем задать следующий вопрос
    const MAX_PHRASE_MS = 45000;  // предохранитель против бесконечной реплики

    // Заголовок блока слушания — тот же смысл, что и в строке статуса.
    function hfLiveHeadText() {
        if (!state) return '';
        if (state.paused) return '⏸ Пауза — жми «Продолжить»';
        if (state.listening) return '<span class="mic-pulse"></span> Слушаю… говори свободно, отвечу сам, когда договоришь';
        if (state.aiBusy) return '🤖 Собеседник думает…';
        return '💬 Собеседник говорит…';
    }

    function hfStatusText() {
        if (!state) return '';
        if (state.paused) return '⏸ Пауза — нажми «Продолжить»';
        if (state.showType) return '⌨ Текстовый режим — ответь кнопкой «Отправить» (вернуться к голосу: «🎙 Голосом»)';
        if (state.aiBusy) {
            const sec = state.aiStartedAt ? Math.round((Date.now() - state.aiStartedAt) / 1000) : 0;
            return '🤖 Собеседник думает…' + (sec >= 2 ? ' ' + sec + ' с' : '');
        }
        if (state.listening) return '🎙 Слушаю… говори свободно, отвечу когда договоришь';
        return '💬 Собеседник говорит…';
    }

    // Пока модель думает, вслух ничего не звучит — заполняем паузу живой вставкой.
    const FILLER_MS = 4500;
    const FILLERS = ['Hmm…', 'Let me think…', 'Right…', 'Okay, so…'];

    function maybeSpeakFiller() {
        if (!state || !state.handsFree || !state.aiBusy || state.paused) return;
        if (state.fillerSpokenAt) return;
        if (speechBusy()) return;   // уже что-то звучит — пауза не пустая
        if (!state.aiStartedAt || Date.now() - state.aiStartedAt < FILLER_MS) return;
        if (typeof Speech === 'undefined' || !Speech.isSupported()) return;
        let speakOn = true;
        try { speakOn = localStorage.getItem('sysadmin-trainer-dialogue-speak') !== 'off'; } catch { /* ignore */ }
        if (!speakOn) return;
        state.fillerSpokenAt = Date.now();
        try { Speech.speak(FILLERS[Math.floor(Date.now() / 1000) % FILLERS.length], 'en'); } catch (e) { /* ignore */ }
    }

    // Субтитры и статус обновляем точечно, чтобы не сбивать живой текст.
    function updateHfEls() {
        if (!state) return;
        const cap = document.getElementById('hfCaption');
        if (cap) cap.textContent = state.liveCaption || (state.listening ? '…' : '');
        const st = document.getElementById('hfStatus');
        if (st) st.textContent = hfStatusText();
        const head = document.getElementById('hfLiveHead');
        if (head) head.innerHTML = hfLiveHeadText();
        const note = document.getElementById('hfNote');
        if (note) note.textContent = state.hfNote || '';
    }

    function stopHfTimers() {
        if (state && state.silenceTimer) { clearTimeout(state.silenceTimer); state.silenceTimer = null; }
        if (state && state.reactTimer) { clearTimeout(state.reactTimer); state.reactTimer = null; }
    }

    // Новый кусок речи — сбрасываем таймер тишины: фраза ещё не закончена.
    function armSilenceTimer() {
        if (!state || !state.handsFree || state.paused) return;
        if (state.silenceTimer) clearTimeout(state.silenceTimer);
        const started = state.phraseStartAt || Date.now();
        // Темп речи: слова сказанного / время с начала фразы (сглаживаем).
        const seen = (state.liveCaption || '').trim();
        if (seen) {
            const secs = Math.max(0.4, (Date.now() - started) / 1000);
            const wps = seen.split(/\s+/).filter(Boolean).length / secs;
            state.speechWps = state.speechWps ? state.speechWps * 0.6 + wps * 0.4 : wps;
        }
        const window = silenceWindow(state.liveCaption, state.speechWps);
        state.silenceMs = window;   // фактическое окно (видно в диагностике и тестах)
        state.silenceTimer = setTimeout(() => {
            if (!state || state.paused || state.phase !== 'turn') return;
            const text = (state.liveCaption || '').trim();
            const tooLong = Date.now() - started > MAX_PHRASE_MS;
            if (text) {
                // Шум и эхо собеседника в разговор не отдаём: иначе «mmm» превращается в реплику.
                if (isNoisePhrase(text)) {
                    state.hfNote = '🎙 Это похоже на шум — скажи фразу целиком, я слушаю';
                    state.liveCaption = '';
                    updateHfEls();
                    armSilenceTimer();
                    return;
                }
                if (looksLikeEcho(text)) {
                    state.hfNote = '🔊 Микрофон услышал мою же реплику — говори, я жду тебя';
                    state.liveCaption = '';
                    updateHfEls();
                    armSilenceTimer();
                    return;
                }
                state.hfNote = '';
                sendHfPhrase(text);
                return;
            }
            // Тишина: пустую реплику не отправляем — просто ждём и подсказываем.
            if (tooLong) {
                state.hfNote = '🎙 Не слышу фразу — скажи ещё раз или нажми «⌨ написать»';
                updateHfEls();
            }
            armSilenceTimer();
        }, window);
    }

    // Микрофон легко отдаёт «mmm», «uh», «hmm» — это не ответ пользователя, а шум.
    const NOISE_RE = /^(m+|mm+|h+m+|hm+|u+h+|u+m+|e+r+m*|a+h+|o+h+|e+h+|м+|мм+|э+м+|ага|ну+|huh+|mhm+|mm+hmm)$/i;

    function isNoisePhrase(text) {
        const t = String(text || '').toLowerCase().replace(/[.,!?…"'\-]+/g, ' ').replace(/\s+/g, ' ').trim();
        if (!t) return true;
        const words = t.split(' ').filter(Boolean);
        // Одно слово: междометие — шум; короткое осмысленное («yes», «coffee») — ответ.
        if (words.length === 1) return NOISE_RE.test(words[0]) || words[0].length < 3;
        // Вся фраза из междометий («uh hmm mmm») — тоже шум.
        return words.every((w) => NOISE_RE.test(w));
    }

    // Микрофон часто ловит хвост озвучки собеседника: почти все слова фразы —
    // из его же вопроса. Значит, это эхо, а не ответ.
    function looksLikeEcho(text) {
        const q = state && state.currentQ ? String(state.currentQ.bot || '') : '';
        const t = String(text || '');
        if (q.length < 12 || t.length < 12) return false;
        const words = t.toLowerCase().replace(/[^a-zа-яё' ]+/gi, ' ').split(/\s+/).filter(Boolean);
        if (words.length < 3) return false;
        const qw = {};
        q.toLowerCase().replace(/[^a-zа-яё' ]+/gi, ' ').split(/\s+/).forEach((w) => { if (w) qw[w] = 1; });
        const hit = words.filter((w) => qw[w]).length;
        return hit / words.length >= 0.9;
    }

    // Фраза закончена: прекращаем слушать и отдаём текст в разговор.
    function sendHfPhrase(text) {
        if (!state || state.paused || state.phase !== 'turn') return;
        stopHfTimers();
        try { if (typeof Mic !== 'undefined') Mic.stop(); } catch (e) { /* ignore */ }
        state.listening = false;
        state.liveCaption = '';
        finishTurn(String(text || ''));
    }

    // Живой цикл работает только там, где есть распознавание речи и не включён текст.
    function hfActive() {
        return !!(state && state.handsFree && !state.showType && eoTextOnly() === false
            && typeof Mic !== 'undefined' && Mic.isSupported());
    }

    // Эсперанто распознаванием речи не поддержан ни в одном браузере — там только текст.
    function eoTextOnly() {
        return !!(state && state.def && state.def.lang === 'eo');
    }

    function startListening() {
        if (!state || !state.handsFree || state.showType || state.paused || state.phase === 'done') return;
        if (typeof Mic === 'undefined' || !Mic.isSupported()) return;
        if (state.listening) return;
        state.listening = true;
        state.liveCaption = '';
        state.hfError = null;
        state.phraseStartAt = Date.now();
        updateHfEls();
        if (typeof Speech !== 'undefined') Speech.stop();
        Mic.start({
            lang: recogLang(state.def),
            continuous: true,
            onInterim: (text) => {
                if (!state) return;
                state.liveCaption = text;
                updateHfEls();
                armSilenceTimer();
            },
            onActivity: () => armSilenceTimer(),
            onEnd: (finalText) => {
                if (!state) return;
                state.listening = false;
                updateHfEls();
                const text = (state.liveCaption || finalText || '').trim();
                if (text && !state.paused && state.phase === 'turn') { sendHfPhrase(text); return; }
                if (state.handsFree && !state.paused && state.phase !== 'done') setTimeout(startListening, 400);
            },
            onError: (err) => {
                if (!state) return;
                state.listening = false;
                updateHfEls();
                const notes = {
                    'not-allowed': '🎤 Доступ к микрофону запрещён — разреши его для сайта (иконка замка слева от адреса).',
                    'network': '🎤 Распознавание речи требует интернета. Пока отвечай текстом (кнопка «⌨ написать»).',
                    'audio-capture': '🎤 Микрофон не найден в системе.',
                };
                if (notes[err]) {
                    state.hfError = notes[err];
                    render();
                    return;
                }
                if (!state.paused && state.phase !== 'done') setTimeout(startListening, 500);
            },
        });
    }

    function stopListening() {
        if (!state) return;
        state.listening = false;
        state.liveCaption = '';
        stopHfTimers();
        try { if (typeof Mic !== 'undefined') Mic.stop(); } catch (e) { /* ignore */ }
        updateHfEls();
    }

    function toggleHandsFree(on) {
        if (!state) return;
        state.handsFree = !!on;
        try { localStorage.setItem('sysadmin-trainer-handsfree', state.handsFree ? 'on' : 'off'); } catch { /* ignore */ }
        if (!state.handsFree) stopListening();
        render();
        if (state.handsFree && state.phase === 'turn' && !state.aiBusy) startListening();
    }

    function toggleCaptions(on) {
        if (!state) return;
        state.captions = !!on;
        try { localStorage.setItem('sysadmin-trainer-captions', state.captions ? 'on' : 'off'); } catch { /* ignore */ }
        render();
    }

    function togglePause() {
        if (!state) return;
        state.paused = !state.paused;
        if (state.paused) {
            if (typeof Speech !== 'undefined') Speech.stop();
            stopListening();
        } else if (state.handsFree && state.phase === 'turn' && !state.aiBusy) {
            speakQuestion({ onDone: startListening, force: true });
        }
        render();
    }

    // Обратный отсчёт «приготовься говорить» перед началом разговора.
    function startCountdown(seconds, done) {
        state.hfCountdown = seconds;
        render();
        clearInterval(state.hfTimer);
        state.hfTimer = setInterval(() => {
            if (!state) return;
            state.hfCountdown -= 1;
            if (state.hfCountdown <= 0) {
                clearInterval(state.hfTimer);
                state.hfTimer = null;
                state.hfCountdown = 0;
                render();
                if (typeof done === 'function') done();
                return;
            }
            render();
        }, 1000);
    }

    // В живом режиме собеседник сам задаёт следующий вопрос после короткого разбора.
    function scheduleNextInHandsFree() {
        if (!state || !state.handsFree || state.paused) return;
        clearTimeout(state.reactTimer);
        state.reactTimer = setTimeout(() => {
            if (!state || state.paused || state.phase === 'done') return;
            if (state.phase === 'react' && state.last) next();
        }, REACT_DELAY_MS);
    }

    // Смена модели ИИ (выпадающий список в интро).
    function setModel(name) {
        if (state && name) state.aiModel = name;
    }

    // Смена уровня собеседника (A2/B1/B2) — сохраняется между сессиями.
    function setAiLevel(v) {
        if (state && v) state.aiLevel = v;
        try { localStorage.setItem('sysadmin-trainer-ai-level', v); } catch { /* ignore */ }
        if (state && state.phase === 'intro') render();
    }

    return {
        TOPICS: CONVERSATION_TOPICS, MISTAKE_RULES, REACTIONS: CONV_REACTIONS,
        start, close, render, renderList, handleClick, begin, setModel, setAiLevel,
        setHandsFree: toggleHandsFree, setCaptions: toggleCaptions, togglePause, startListening, stopListening,
        extractStreamedNext,
        nextPortion, splitSpeakable, silenceWindow,
        getHf: () => (state ? {
            note: state.hfNote || '',
            handsFree: state.handsFree, captions: state.captions, paused: state.paused,
            listening: state.listening, liveCaption: state.liveCaption, countdown: state.hfCountdown, error: state.hfError,
        } : null),
        analyzeAnswer, computeMetrics, pickNextQuestion, scoreAnswer,
        loadResults: storeAll,
        isActive: () => !!state,
        getState: () => state,
    };
})();
