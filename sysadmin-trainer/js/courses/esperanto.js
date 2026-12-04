// Курс эсперанто: 6 уроков. Язык читается как пишется — идеален для быстрого старта.
// Озвучка идёт русским голосом (эсперанто фонетически близок к русскому чтению
// латиницы), это отмечено в теории.

const ESPERANTO_LESSONS = [
    {
        id: 1,
        title: 'Алфавит и чтение',
        goal: 'Научиться читать эсперанто вслух: каждая буква = один звук, ударение всегда на предпоследний слог.',
        steps: [
            {
                title: 'Правило одного звука',
                theory: '<p>В эсперанто <b>каждая буква читается всегда одинаково</b>: нет исключений, как в английском. Ударение всегда на <b>предпоследний слог</b>: <b>sa-LU-ton</b>, <b>kaj</b>, <b>ES-tas</b>.</p><p>Особые буквы: <b>ĉ</b> = «ч», <b>ĝ</b> = «дж», <b>ĥ</b> = «х», <b>ĵ</b> = «ж», <b>ŝ</b> = «ш», <b>ŭ</b> = «у» (в дифтонгах).</p>',
                exercises: [
                    { type: 'choice', prompt: 'Как читается слово «ĉambro» (комната)?', options: ['чамбро', 'камбро', 'шамбро', 'жямбро'], answer: 0, explain: 'ĉ = ч.' },
                    { type: 'choice', prompt: 'Куда падает ударение в слове «esperanto»?', options: ['на первый слог', 'на предпоследний слог (ran)', 'на последний слог', 'ударения нет'], answer: 1, explain: 'es-pe-RAN-to.' },
                    { type: 'speaking', prompt: 'Прочитай вслух: «Saluton! Mi estas studento.»', answer: 'Saluton! Mi estas studento.', minScore: 45, lang: 'eo' },
                ],
            },
        ],
    },
    {
        id: 2,
        title: 'Приветствия и вежливость',
        goal: 'Здороваться, прощаться, благодарить — минимальный набор для общения.',
        steps: [
            {
                title: 'Базовые фразы',
                theory: '<p><b>Saluton!</b> — привет · <b>Bonan matenon</b> — доброе утро · <b>Bonan tagon</b> — добрый день · <b>Bonan nokton</b> — доброй ночи.</p><p><b>Kiel vi fartas?</b> — как дела? · <b>Bone, dankon</b> — хорошо, спасибо · <b>Ĝis revido</b> — до свидания · <b>Bonvolu</b> — пожалуйста · <b>Dankon</b> — спасибо · <b>Pardonon</b> — извините.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что значит «Dankon»?', options: ['Пожалуйста', 'Спасибо', 'Извините', 'Здравствуйте'], answer: 1 },
                    { type: 'input', prompt: 'Напиши «Спасибо, хорошо» по-эсперанто:', answer: 'bone dankon', accept: ['bone dankon', 'dankon bone'], explain: 'Bone, dankon.' },
                    { type: 'listening-audio', prompt: 'Прослушай приветствие и выбери перевод.', audio: 'Saluton! Kiel vi fartas?', options: ['Привет! Как дела?', 'Доброй ночи!', 'До свидания!', 'Спасибо большое!'], answer: 0, lang: 'eo' },
                ],
            },
            {
                title: 'Приветствие в чате',
                theory: '<p>Фразы для переписки: <b>Saluton, kiel vi?</b> — привет, как ты? · <b>Ĉu vi estas libera?</b> — ты свободен? · <b>Ĝis morgaŭ</b> — до завтра.</p><p>Слово <b>ĉu</b> ставится в начало вопроса с ответом «да/нет».</p>',
                exercises: [
                    { type: 'choice', prompt: 'Как спросить «Ты свободен?»', options: ['Ĉu vi estas libera?', 'Vi libera estas?', 'Kiel vi fartas?', 'Ĝis revido?'], answer: 0, explain: 'ĉu + прямой порядок слов.' },
                    { type: 'translate', prompt: 'Переведи на эсперанто: «До завтра!»', answer: 'Ĝis morgaŭ', keywords: ['ĝis', 'morgaŭ'], explain: 'Ĝis morgaŭ.' },
                ],
            },
        ],
    },
    {
        id: 3,
        title: 'Местоимения и глагол «быть»',
        goal: 'Строить простые предложения: кто есть кто.',
        steps: [
            {
                title: 'Местоимения',
                theory: '<p><b>mi</b> — я · <b>vi</b> — ты/вы · <b>li</b> — он · <b>ŝi</b> — она · <b>ĝi</b> — оно · <b>ni</b> — мы · <b>ili</b> — они.</p><p>Глагол «быть» — <b>esti</b>: mi <b>estas</b> (я есть), vi <b>estas</b> (ты есть) — форма одна для всех лиц!</p>',
                exercises: [
                    { type: 'choice', prompt: 'Как сказать «Я — студент»?', options: ['Mi studento', 'Mi estas studento', 'Mi estis studento', 'Estas mi studento'], answer: 1, explain: 'Глагол estas обязателен.' },
                    { type: 'input', prompt: 'Вставь местоимение: «___ estas programisto» (она — программист).', answer: 'ŝi', accept: ['ŝi', 'si'], explain: 'ŝi = она.' },
                    { type: 'speaking', prompt: 'Скажи вслух: «Я — студент, и я учу Linux.»', answer: 'Mi estas studento kaj mi lernas Linukson.', minScore: 40, lang: 'eo' },
                ],
            },
            {
                title: 'Вопросы и отрицания',
                theory: '<p>Вопрос: добавь <b>ĉu</b> в начало — «Ĉu vi estas studento?» (Ты студент?).</p><p>Отрицание: <b>ne</b> перед глаголом — «Mi <b>ne</b> estas kuracisto» (Я не врач).</p><p>Вопросительные слова: <b>kio</b> (что), <b>kiu</b> (кто/который), <b>kie</b> (где), <b>kiam</b> (когда).</p>',
                exercises: [
                    { type: 'choice', prompt: 'Как спросить «Ты студент?»', options: ['Vi estas studento?', 'Ĉu vi estas studento?', 'Estas vi studento?', 'Kio vi estas studento?'], answer: 1, explain: 'ĉu ставится в начало.' },
                    { type: 'input', prompt: 'Вставь отрицание: «Mi ___ estas kuracisto» (я не врач).', answer: 'ne' },
                    { type: 'translate', prompt: 'Переведи: «Где ты?»', answer: 'Kie vi estas?', keywords: ['kie', 'vi', 'estas'] },
                ],
            },
        ],
    },
    {
        id: 4,
        title: 'Существительные, прилагательные, множественное число',
        goal: 'Собирать слова из корней — главная суперсила эсперанто.',
        steps: [
            {
                title: 'Окончания -o, -a, -j',
                theory: '<p>Существительные заканчиваются на <b>-o</b>: libr<b>o</b> — книга, servil<b>o</b> — сервер (в широком смысле — «слуга»).</p><p>Прилагательные — на <b>-a</b>: bon<b>a</b> — хороший.</p><p>Множественное число — <b>-j</b>: libro<b>j</b> — книги, bonaj libroj — хорошие книги.</p><p>Приставки и суффиксы: <b>mal-</b> даёт противоположность: bona → <b>malbona</b> (плохой); <b>-in-</b> — женский род: amiko → amik<b>in</b>o (подруга).</p>',
                exercises: [
                    { type: 'choice', prompt: 'Как сказать «хорошие книги»?', options: ['bona libroj', 'bonaj libroj', 'bonaj libro', 'malbona libro'], answer: 1, explain: 'Прилагательное тоже получает -j.' },
                    { type: 'input', prompt: 'Сделай противоположным: bona → ___', answer: 'malbona', explain: 'Приставка mal-.' },
                    { type: 'choice', prompt: 'Что значит «malgranda»?', options: ['большой', 'маленький', 'средний', 'быстрый'], answer: 1, explain: 'granda (большой) + mal- = маленький.' },
                ],
            },
        ],
    },
    {
        id: 5,
        title: 'Глаголы и времена',
        goal: 'Говорить о прошлом, настоящем и будущем тремя окончаниями.',
        steps: [
            {
                title: '-as, -is, -os',
                theory: '<p>Всего три окончания: <b>-as</b> — настоящее (mi laboras — я работаю), <b>-is</b> — прошедшее (mi laboris — я работал), <b>-os</b> — будущее (mi laboros — я буду работать).</p><p>Инфинитив — <b>-i</b>: labori — работать. Прямое дополнение получает <b>-n</b>: Mi amas <b>vin</b> — я люблю тебя.</p>',
                exercises: [
                    { type: 'choice', prompt: '«Mi laboros» — это какое время?', options: ['прошедшее', 'настоящее', 'будущее', 'инфинитив'], answer: 2, explain: '-os = будущее.' },
                    { type: 'input', prompt: 'Поставь в прошедшее время: «li lernas» (он учится) → «li ___»', answer: 'lernis', explain: '-as → -is.' },
                    { type: 'translate', prompt: 'Переведи: «Я люблю тебя».', answer: 'Mi amas vin', keywords: ['mi', 'amas', 'vin'] },
                ],
            },
            {
                title: 'Аудирование: времена на слух',
                theory: '<p>Слушай окончание глагола — оно подскажет время: <b>-as</b> (сейчас), <b>-is</b> (раньше), <b>-os</b> (потом). Это единственная разница между «делаю», «делал» и «буду делать».</p>',
                exercises: [
                    { type: 'listening-audio', prompt: 'Прослушай и выбери время действия.', audio: 'Mi laboris en la oficejo hieraŭ.', options: ['прошедшее', 'настоящее', 'будущее', 'инфинитив'], answer: 0, lang: 'eo', explain: 'laboris → -is, прошедшее.' },
                    { type: 'listening-audio', prompt: 'Прослушай и выбери время действия.', audio: 'Morgaŭ mi laboros hejme.', options: ['прошедшее', 'настоящее', 'будущее', 'инфинитив'], answer: 2, lang: 'eo', explain: 'laboros → -os, будущее.' },
                    { type: 'speaking', prompt: 'Скажи вслух: «Завтра я буду работать дома.»', answer: 'Morgaŭ mi laboros hejme.', minScore: 40, lang: 'eo' },
                ],
            },
        ],
    },
    {
        id: 6,
        title: 'Числа и практика диалога',
        goal: 'Считать и вести простой диалог знакомства.',
        steps: [
            {
                title: 'Числа 0–10',
                theory: '<p><b>nul, unu, du, tri, kvar, kvin, ses, sep, ok, naŭ, dek</b>. Дальше — приставка: dek unu (11), dudek (20), tridek (30).</p><p>Вопрос «Сколько?» — <b>Kiom?</b> «Kiom da libroj?» — сколько книг?</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что такое «dudek tri»?', options: ['23', '32', '203', '33'], answer: 0, explain: 'du-dek (20) + tri = 23.' },
                    { type: 'input', prompt: 'Напиши цифру словом: 5 → ___', answer: 'kvin' },
                    { type: 'speaking', prompt: 'Проведи мини-диалог вслух: приветствие, имя, прощание.', answer: 'Saluton! Mi estas Artem. Kiel vi fartas? Bone, dankon. Ĝis revido!', minScore: 40, lang: 'eo' },
                ],
            },
            {
                title: 'Числа на слух',
                theory: '<p>Потренируй понимание чисел на слух. Помни: составные числа пишутся слитно — <b>dudek kvin</b> (25), <b>cent</b> (100).</p>',
                exercises: [
                    { type: 'listening-audio', prompt: 'Прослушай и выбери число.', audio: 'Mi havas dudek kvin jarojn kaj tri librojn.', options: ['25 и 3', '52 и 3', '15 и 3', '25 и 13'], answer: 0, lang: 'eo' },
                    { type: 'listening-audio', prompt: 'Прослушай и выбери число.', audio: 'La kurso kostas cent eŭrojn.', options: ['100 евро', '10 евро', '1000 евро', '50 евро'], answer: 0, lang: 'eo', explain: 'cent = 100.' },
                    { type: 'input', prompt: 'Напиши цифру 25 словами:', answer: 'dudek kvin', accept: ['dudek kvin', 'dudekkvin'] },
                ],
            },
        ],
    },
];

const ESPERANTO_EXAM = {
    title: 'Экзамен по эсперанто: чтение, слова, грамматика, говорение',
    intro: 'Четыре секции по материалу курса. Произношение в секции говорения оценивается по схожести с эталоном.',
    passScore: 60,
    sections: [
        {
            id: 'reading',
            title: 'Секция 1. Чтение и произношение',
            instructions: 'Особые буквы и ударение — основа чтения.',
            questions: [
                { type: 'choice', prompt: 'Как читается «ĝ» в слове «ĝi»?', options: ['г', 'дж', 'ж', 'х'], answer: 1 },
                { type: 'choice', prompt: 'Как читается «ŝ»?', options: ['ш', 'с', 'щ', 'ч'], answer: 0 },
                { type: 'choice', prompt: 'Ударение в слове «laboro»?', options: ['ЛА-бо-ро', 'ла-БО-ро', 'ла-бо-РО', 'нет ударения'], answer: 1 },
            ],
        },
        {
            id: 'vocab',
            title: 'Секция 2. Слова',
            instructions: 'Перевод базовой лексики.',
            questions: [
                { type: 'choice', prompt: 'Что значит «dankon»?', options: ['спасибо', 'пожалуйста', 'извините', 'до свидания'], answer: 0 },
                { type: 'input', prompt: 'Напиши «привет» по-эсперанто:', answer: 'saluton' },
                { type: 'choice', prompt: 'Что значит «malbona»?', options: ['хороший', 'плохой', 'большой', 'новый'], answer: 1 },
                { type: 'input', prompt: 'Напиши цифру 8 словом:', answer: 'ok' },
            ],
        },
        {
            id: 'grammar',
            title: 'Секция 3. Грамматика',
            instructions: 'Времена глаголов, множественное число, -n.',
            questions: [
                { type: 'choice', prompt: '«Mi laboris» — какое время?', options: ['настоящее', 'прошедшее', 'будущее', 'повелительное'], answer: 1 },
                { type: 'choice', prompt: 'Множественное число «libro»?', options: ['libroj', 'librojn', 'libros', 'libro'], answer: 0 },
                { type: 'input', prompt: 'Вставь окончание будущего: «mi parol__» (я буду говорить)', answer: 'os' },
                { type: 'choice', prompt: 'Что показывает «-n»?', options: ['прямое дополнение', 'множественное число', 'прошедшее время', 'вопрос'], answer: 0 },
            ],
        },
        {
            id: 'speaking',
            title: 'Секция 4. Говорение',
            instructions: 'Произнеси фразы вслух.',
            questions: [
                { type: 'speaking', prompt: 'Поздоровайся и представься.', answer: 'Saluton! Mi estas Artem.', minScore: 40, lang: 'eo' },
                { type: 'speaking', prompt: 'Скажи, что учишь эсперанто.', answer: 'Mi lernas Esperanton.', minScore: 40, lang: 'eo' },
            ],
        },
    ],
};

// Входное тестирование по эсперанто: 10 лёгких заданий на чтение и базовые слова.
const ESPERANTO_PLACEMENT = {
    title: 'Входное тестирование по эсперанто',
    intro: '10 заданий: чтение, приветствия, местоимения, времена. Определим стартовый урок.',
    levels: [
        { min: 0, name: 'С нуля', startLesson: 1, comment: 'Эсперанто создан, чтобы учиться быстро — начнём с алфавита.' },
        { min: 40, name: 'Читаю слова', startLesson: 2, comment: 'Буквы знакомы — переходи к фразам и местоимениям.' },
        { min: 70, name: 'База фраз', startLesson: 4, comment: 'Хорошая база: закрепи существительные/прилагательные и времена.' },
        { min: 90, name: 'Продвинутый', startLesson: 6, comment: 'Сильный уровень: сразу к числам на слух и разговорным фразам.' },
    ],
    questions: [
        { type: 'choice', prompt: 'Как читается ĉ?', options: ['ч', 'к', 'ш'], answer: 0 },
        { type: 'input', prompt: '«Привет» по-эсперанто (одно слово):', answer: 'saluton', accept: ['saluton'] },
        { type: 'input', prompt: '«Спасибо» (одно слово):', answer: 'dankon', accept: ['dankon'] },
        { type: 'choice', prompt: 'Куда падает ударение?', options: ['На предпоследний слог', 'На первый слог', 'На последний слог'], answer: 0 },
        { type: 'input', prompt: 'Местоимение «я»:', answer: 'mi', accept: ['mi'] },
        { type: 'input', prompt: 'Множественное число: libro → ? (латиницей)', answer: 'libroj', accept: ['libroj'] },
        { type: 'choice', prompt: 'Окончание будущего времени у глаголов?', options: ['-os', '-as', '-is'], answer: 0 },
        { type: 'input', prompt: 'Число «три» по-эсперанто:', answer: 'tri', accept: ['tri'] },
        { type: 'choice', prompt: 'Что значит «estas»?', options: ['есть (глагол-связка)', 'идёт', 'спасибо'], answer: 0 },
        { type: 'input', prompt: 'Как сказать «хорошо, спасибо» (два слова):', answer: 'bone dankon', accept: ['bone dankon'] },
    ],
};
