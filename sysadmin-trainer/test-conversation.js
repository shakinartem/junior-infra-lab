// Тест движка свободных разговоров (Conversation): темы, правила ошибок,
// анализатор ответов, ветвление, метрики и полный прогон беседы на заглушках DOM.
// Запуск: node test-conversation.js
const fs = require('fs');
const vm = require('vm');

const els = {};
function mk(id) {
    return {
        id, innerHTML: '', textContent: '', value: '', style: {}, dataset: {}, className: '',
        classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
        appendChild() {}, addEventListener() {}, focus() {}, prepend() {},
        querySelectorAll: () => [], querySelector: () => null,
        closest: () => ({ classList: { toggle() {} } }),
    };
}

const sandbox = {
    console,
    document: {
        getElementById: (id) => els[id] || (els[id] = mk(id)),
        querySelectorAll: () => [], querySelector: () => null,
        createElement: () => mk('created'),
        addEventListener: () => {},
        body: { classList: { toggle() {} }, dataset: {}, appendChild() {} },
    },
    localStorage: {
        _d: {},
        getItem(k) { return this._d[k] || null; },
        setItem(k, v) { this._d[k] = String(v); },
        removeItem(k) { delete this._d[k]; },
    },
    window: { scrollTo() {}, speechSynthesis: null },
    setTimeout: (fn) => 0, clearTimeout: () => {},
    setInterval: () => 0, clearInterval: () => {},
};
sandbox.window.document = sandbox.document;
sandbox.window.addEventListener = () => {};

const ctx = vm.createContext(sandbox);
for (const f of ['js/speech.js', 'js/mic.js', 'js/conversation.js']) {
    vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
}

let pass = 0, fail = 0;
function check(name, ok, detail) {
    if (ok) { pass++; console.log('OK  ' + name); }
    else { fail++; console.log('FAIL ' + name + (detail ? ' — ' + detail : '')); }
}

const Conversation = vm.runInContext('Conversation', ctx);
const TOPICS = Conversation.TOPICS;
const RULES = Conversation.MISTAKE_RULES;

console.log('=== Темы разговоров ===');
{
    const en = TOPICS.filter((t) => t.lang === 'en');
    const eo = TOPICS.filter((t) => t.lang === 'eo');
    check('Тем на английском ≥ 10', en.length >= 10, `${en.length}`);
    check('Тем на эсперанто ≥ 3', eo.length >= 3, `${eo.length}`);
    check('id тем уникальны', new Set(TOPICS.map((t) => t.id)).size === TOPICS.length);
    let bad = null;
    for (const t of TOPICS) {
        if (!t.id || !t.lang || !t.title || !t.level || !t.icon || !t.goal) bad = `тема ${t.id}: нет метаданных`;
        if (!t.__free && (!t.vocab || t.vocab.length < 4)) bad = `тема ${t.id}: слов < 4`;
        t.vocab.forEach((v) => { if (!v.en || !v.ru) bad = `тема ${t.id}: слово без перевода`; });
        const op = t.opener;
        // Для русского интервью перевод реплики не нужен: она уже на русском.
        if (!op || !op.bot || (t.lang !== 'ru' && !op.ru) || !op.hint || !op.sample || !op.keywords || op.keywords.length < 3) bad = `тема ${t.id}: плохой opener`;
        // У свободной темы (__free) вопросы генерирует ИИ — пул не нужен.
        if (!t.__free && (!t.questions || t.questions.length < 4)) bad = `тема ${t.id}: вопросов < 4`;
        t.questions.forEach((qq) => {
            if (!qq.bot || !qq.ru || !qq.hint || !qq.sample) bad = `тема ${t.id}: вопрос без текста/перевода/подсказки/эталона`;
            if (!qq.keywords || qq.keywords.length < 3) bad = `тема ${t.id}: мало ключевых слов`;
            if (!qq.triggers || qq.triggers.length < 2) bad = `тема ${t.id}: нет triggers для ветвления`;
        });
    }
    check('Все темы заполнены корректно', !bad, bad || '');
    const totalQ = TOPICS.reduce((a, t) => a + t.questions.length, 0);
    console.log(`     тем: ${TOPICS.length} (en ${en.length}, eo ${eo.length}), вопросов всего: ${totalQ}`);
}

console.log('\n=== Таблица типовых ошибок ===');
{
    check('Правил ≥ 15', RULES.length >= 15, `${RULES.length}`);
    check('id правил уникальны', new Set(RULES.map((r) => r.id)).size === RULES.length);
    let bad = null;
    let fired = 0;
    let falsePositives = 0;
    for (const rule of RULES) {
        if (!rule.id || !rule.re || !rule.fix || !rule.why || !rule.example || !rule.correct) {
            bad = `правило ${rule.id}: неполное описание`;
            continue;
        }
        // Пример с ошибкой должен срабатывать.
        const a = Conversation.analyzeAnswer(rule.example, rule.lang);
        if (a.mistakes.some((m) => m.id === rule.id)) fired++;
        else bad = `правило ${rule.id}: не сработало на «${rule.example}»`;
        // Правильная версия не должна срабатывать.
        const b = Conversation.analyzeAnswer(rule.correct, rule.lang);
        if (b.mistakes.length) {
            falsePositives++;
            bad = `правило ${rule.id}: ложное срабатывание на «${rule.correct}» (${b.mistakes.map((m) => m.id).join(',')})`;
        }
    }
    check('Все примеры ошибок распознаются', fired === RULES.length, `${fired}/${RULES.length}`);
    check('Нет ложных срабатываний на правильных фразах', falsePositives === 0, `${falsePositives}`);
    check('Все правила описаны полностью', !bad, bad || '');
    check('Правильные примеры без ошибок', RULES.every((r) => Conversation.analyzeAnswer(r.correct, r.lang).mistakes.length === 0));
}

console.log('\n=== Анализатор ответов ===');
{
    const a1 = Conversation.analyzeAnswer('I am agree with you, it is a good plan', 'en');
    check('Найдена ошибка «I am agree»', a1.mistakes.some((m) => m.id === 'i-am-agree'));
    const a2 = Conversation.analyzeAnswer('I agree with you, it is a good plan', 'en');
    check('Правильный ответ без ошибок', a2.mistakes.length === 0, JSON.stringify(a2.mistakes));
    const a3 = Conversation.analyzeAnswer('я согласен с тобой', 'en');
    check('Русские слова определяются', a3.cyrillicWords.length >= 3, JSON.stringify(a3.cyrillicWords));
    const a4 = Conversation.analyzeAnswer('Yes', 'en');
    check('Короткий ответ помечен как короткий', a4.isShort === true && a4.words === 1);
    const a5 = Conversation.analyzeAnswer('Um, uh, I think hmm it is fine', 'en');
    check('Слова-затычки считаются', a5.fillers >= 3, `${a5.fillers}`);
    const a6 = Conversation.analyzeAnswer('That is a great idea, because it saves time', 'en');
    check('Длинный правильный ответ не короткий', a6.isShort === false && a6.mistakes.length === 0);
    const a7 = Conversation.analyzeAnswer('', 'en');
    check('Пустой ответ: 0 слов, без ошибок', a7.words === 0 && a7.mistakes.length === 0);
    // Эсперанто: грамматических правил нет, но русские вкрапления ловятся.
    const a8 = Conversation.analyzeAnswer('Mi lernas esperanton', 'eo');
    check('Эсперанто: без английских правил', a8.mistakes.length === 0);
}

console.log('\n=== Метрики ===');
{
    const turns = [
        { text: 'My day was busy and I worked a lot', score: 100, clarity: 80, words: 8, mistakes: [] },
        { text: 'I have 25 years', score: 50, clarity: 40, words: 4, mistakes: [{ id: 'x' }] },
        { text: 'ok', score: 0, clarity: null, words: 1, mistakes: [] },
    ];
    const m = Conversation.computeMetrics(turns);
    check('Метрики: реплик 3', m.turns === 3);
    check('Метрики: всего слов 13', m.totalWords === 13, `${m.totalWords}`);
    check('Метрики: средний смысл 50', m.avgScore === 50, `${m.avgScore}`);
    check('Метрики: средняя чёткость 60', m.avgClarity === 60, `${m.avgClarity}`);
    check('Метрики: ошибок 1', m.mistakes === 1);
    check('Метрики: пустой список не падает', Conversation.computeMetrics([]).avgScore === 0);
}

console.log('\n=== Ветвление вопросов ===');
{
    const topic = TOPICS.find((t) => t.id === 'workday');
    const pool = topic.questions.map((q, i) => ({ ...q, id: 'q' + i }));
    // Ответ про встречи → должен подхватиться вопрос с trigger 'meeting'.
    const pickMeeting = Conversation.pickNextQuestion(pool, 'I had a meeting with the team today', []);
    check('Ветвление: вопрос про встречи подхвачен', (pickMeeting.triggers || []).includes('meeting'), pickMeeting.bot);
    // Ответ без триггеров → первый неиспользованный.
    const pickPlain = Conversation.pickNextQuestion(pool, 'blah blah', []);
    check('Без триггеров берётся первый неиспользованный', pickPlain.id === 'q0');
    // Все спрошены → null.
    const askedAll = pool.map((q) => q.id);
    check('Когда все вопросы заданы — null', Conversation.pickNextQuestion(pool, 'meeting', askedAll) === null);
    // Уже заданные не повторяются.
    const pick2 = Conversation.pickNextQuestion(pool, 'meeting', ['q2']);
    check('Заданные вопросы не повторяются', pick2.id !== 'q2');
}

console.log('\n=== Полный прогон разговора (заглушки DOM) ===');
{
    const topic = TOPICS.find((t) => t.id === 'workday');
    const clickConv = (sel) => Conversation.handleClick({ target: { closest: (s) => (s === sel ? {} : null) } });

    Conversation.start('workday');
    check('start → фаза intro', Conversation.isActive() && Conversation.getState().phase === 'intro');
    check('Intro отрисован', els.convBody.innerHTML.includes('Мой рабочий день'));

    clickConv('#convBeginBtn');
    check('begin → фаза turn, вопрос — opener', Conversation.getState().phase === 'turn' && Conversation.getState().currentQ.bot === topic.opener.bot);
    check('Поле ответа отрисовано', els.convBody.innerHTML.includes('convAnswer'));

    // Пять осмысленных ответов: берём эталонные фразы вопросов — они гарантированно
    // содержат ключевые слова, поэтому прогон детерминирован при любом ветвлении.
    els.convAnswer = mk('convAnswer'); // поле ответа, как его создаёт интерфейс
    for (let i = 0; i < 5; i++) {
        els.convAnswer.value = Conversation.getState().currentQ.sample;
        clickConv('#convSubmitBtn');
        const st = Conversation.getState();
        check(`Реплика ${i + 1}: фаза react, балл посчитан`, st.phase === 'react' && st.last && st.last.score > 0, `score=${st.last && st.last.score}`);
        clickConv('#convNextBtn');
    }
    const st = Conversation.getState();
    check('После 5 ответов разговор завершён', st.phase === 'done', st.phase);
    check('Отчёт разбора отрисован', els.convBody.innerHTML.includes('Разбор ошибок') && els.convBody.innerHTML.includes('Разговор целиком'));
    check('Метрики в отчёте есть', els.convBody.innerHTML.includes('Слов сказано'));
    check('Транскрипт с репликами есть', els.convBody.innerHTML.includes('conv-transcript-row'));

    const res = Conversation.loadResults()['workday'];
    check('Результат сохранён (runs=1)', res && res.runs === 1, JSON.stringify(res && { runs: res.runs, best: res.best }));
    check('Лучший балл > 0', res && res.best > 0, `${res && res.best}`);
    check('Слова посчитаны', res && res.words > 20, `${res && res.words}`);
    const turnsSaved = st.turns.length;
    check('Все 5 реплик в разборе', turnsSaved === 5, `${turnsSaved}`);
    check('У каждой реплики запомнен вопрос', st.turns.every((t) => t.questionRef && t.questionRef.bot));

    // Кнопка «Завершить» на свежем старте — досрочный разбор.
    Conversation.start('travel');
    clickConv('#convBeginBtn');
    els.convAnswer.value = 'Yes, I like travelling. Last year I visited Moscow.';
    clickConv('#convSubmitBtn');
    clickConv('#convNextBtn');
    clickConv('#convFinishBtn');
    check('Досрочное завершение даёт разбор', Conversation.getState().phase === 'done' && Conversation.getState().turns.length === 1);

    // Повторный прогон увеличивает runs и копит слова.
    Conversation.start('workday');
    clickConv('#convBeginBtn');
    els.convAnswer.value = 'My day was busy with tasks and work.';
    clickConv('#convSubmitBtn');
    clickConv('#convFinishBtn');
    const res2 = Conversation.loadResults()['workday'];
    check('Повторный разговор: runs=2', res2.runs === 2, `${res2.runs}`);
    check('Слова накапливаются', res2.words > res.words, `${res2.words} vs ${res.words}`);
}

console.log('');
console.log('=== Потоковая озвучка: когда реплику уже можно читать вслух ===');
{
    const ex = Conversation.extractStreamedNext;
    const ready = 'NEXT: Hey, nice to see you! How was your day?\nRU: Привет';
    check('готовая строка NEXT извлекается', ex(ready) === 'Hey, nice to see you! How was your day?', String(ex(ready)));
    check('пока метки RU нет — ещё не читаем', ex('NEXT: Hey, nice to see you! How was your') === null);
    check('жирные метки (**NEXT**:) тоже понимаются',
        ex('**NEXT**: Oh nice, really?\n**FIX**: -') === 'Oh nice, really?', String(ex('**NEXT**: Oh nice, really?\n**FIX**: -')));
    check('слишком короткий NEXT не читаем', ex('NEXT: Hi!\nRU: Привет') === null);
    check('пустой поток — null', ex('') === null);
    const multi = 'NEXT: First line here,\nsecond line follows.\nSCORE: 80';
    check('многострочный NEXT склеивается в одну строку',
        ex(multi) === 'First line here, second line follows.', String(ex(multi)));
}

console.log('');
console.log('=== Живой режим: отсчёт, слушание, автопродолжение ===');
{
    // Управляемые таймеры: колбэки выполняем вручную, чтобы проверить сам цикл.
    const timers = [];
    sandbox.setTimeout = (fn, ms) => { timers.push({ fn, ms, iv: false, done: false }); return timers.length; };
    sandbox.clearTimeout = () => {};
    sandbox.setInterval = (fn, ms) => { timers.push({ fn, ms, iv: true, done: false }); return timers.length; };
    sandbox.clearInterval = () => {};
    const fire = (ms, iv) => {
        const t = timers.find((x) => x.ms === ms && x.iv === !!iv && !x.done);
        if (!t) return false;
        t.done = true;
        t.fn();
        return true;
    };

    // Фейковое распознавание речи: держим объект, чтобы эмулировать сказанную фразу.
    let rec = null;
    class FakeRec {
        constructor() { rec = this; this.continuous = false; }
        start() { this.started = true; }
        stop() { this.stopped = true; }
    }
    sandbox.window.SpeechRecognition = FakeRec;
    const clickConv = (sel) => Conversation.handleClick({ target: { closest: (s) => (s === sel ? {} : null) } });

    check('живой режим включён по умолчанию', Conversation.getHf() && Conversation.getHf().handsFree === true);
    Conversation.start('workday');
    check('в интро есть тумблер живого режима', els.convBody.innerHTML.includes('convHfToggle'));

    clickConv('#convBeginBtn');
    check('после старта показан обратный отсчёт', Conversation.getState().hfCountdown === 3 && els.convBody.innerHTML.includes('hf-countdown'));
    check('во время отсчёта поля ввода нет', !els.convBody.innerHTML.includes('convAnswer'));
    // Интервал отсчёта «тикает» сам: вызываем его колбэк столько же раз.
    const tick = () => { const t = timers.find((x) => x.ms === 1000 && x.iv); if (t) t.fn(); };
    for (let i = 0; i < 3; i++) tick();
    const st1 = Conversation.getState();
    const firstBot = st1.currentQ.bot; // getState() живой — фиксируем текст первого вопроса
    check('отсчёт окончен — разговор начался', st1.hfCountdown === 0 && st1.phase === 'turn');
    check('панель живого режима отрисована', els.convBody.innerHTML.includes('hfStatus') && els.convBody.innerHTML.includes('hfFinishBtn'));
    check('собеседник договорил — микрофон включился сам', Conversation.getHf().listening === true && !!rec);
    check('распознавание идёт непрерывно', !!rec && rec.continuous === true);
    check('вместо поля ввода — блок живого слушания', els.convBody.innerHTML.includes('hf-live') && !els.convBody.innerHTML.includes('convAnswer'));

    // Пользователь говорит: приходит промежуточный текст, пауза — и реплика уходит сама.
    const phrase = st1.currentQ.sample;
    rec.onresult({ resultIndex: 0, results: [{ isFinal: false, 0: { transcript: phrase } }] });
    check('живые субтитры показывают речь', Conversation.getHf().liveCaption === phrase);
    const winPhrase = Conversation.getState().silenceMs;
    check('окно тишины посчитано под фразу', typeof winPhrase === 'number' && winPhrase >= 650 && winPhrase <= 3300, `${winPhrase}`);
    check('таймер тишины взведён', fire(winPhrase, false));
    const st2 = Conversation.getState();
    check('реплика ушла без кнопок: показан разбор', st2.phase === 'react' && st2.last && st2.last.score > 0, 'score=' + (st2.last && st2.last.score));
    check('после отправки микрофон выключен', Conversation.getHf().listening === false);

    // Через паузу собеседник сам задаёт следующий вопрос и снова слушает.
    check('запланирован следующий вопрос', fire(1600, false));
    const st3 = Conversation.getState();
    check('разговор продолжается сам', st3.phase === 'turn' && st3.currentQ.bot !== firstBot);
    check('слушание возобновилось автоматически', Conversation.getHf().listening === true);

    // Шум («mmm») и эхо собственной озвучки не должны становиться репликами.
    const turnsBefore = Conversation.getState().turns.length;
    rec.onresult({ resultIndex: 0, results: [{ isFinal: false, 0: { transcript: 'mmm' } }] });
    fire(Conversation.getState().silenceMs, false);
    check('шум «mmm» не уходит как реплика', Conversation.getState().turns.length === turnsBefore && Conversation.getState().phase === 'turn',
          'turns=' + Conversation.getState().turns.length);
    check('и показывается подсказка про шум', /шум/i.test(Conversation.getHf().note || ''), Conversation.getHf().note);
    rec.onresult({ resultIndex: 0, results: [{ isFinal: false, 0: { transcript: Conversation.getState().currentQ.bot } }] });
    fire(Conversation.getState().silenceMs, false);
    check('эхо вопроса собеседника не уходит как ответ', Conversation.getState().turns.length === turnsBefore && Conversation.getState().phase === 'turn');
    check('и подсказка про эхо', /эхо|услышал/i.test(Conversation.getHf().note || ''), Conversation.getHf().note);

    // Пауза и продолжение.
    clickConv('#hfPauseBtn');
    check('пауза останавливает слушание', Conversation.getHf().paused === true && Conversation.getHf().listening === false);
    clickConv('#hfPauseBtn');
    check('«Продолжить» возвращает слушание', Conversation.getHf().paused === false && Conversation.getHf().listening === true);

    // Субтитры.
    clickConv('#hfCaptionsBtn');
    check('субтитры выключаются по кнопке', Conversation.getHf().captions === false && els.convBody.innerHTML.includes('dlg-line-muted'));
    clickConv('#hfCaptionsBtn');
    check('субтитры включаются обратно', Conversation.getHf().captions === true && els.convBody.innerHTML.includes('hfCaption'));

    // Текстовый ввод как запасной путь.
    clickConv('#hfTypeBtn');
    check('кнопка «написать» отдаёт поле ввода', Conversation.getState().showType === true && els.convBody.innerHTML.includes('convAnswer'));
    check('в текстовом режиме панель остаётся — есть путь назад к голосу', els.convBody.innerHTML.includes('hfTypeBtn'));
    clickConv('#hfTypeBtn');
    check('кнопка «голосом» возвращает слушание', Conversation.getState().showType === false && els.convBody.innerHTML.includes('hf-live') && Conversation.getHf().listening === true);

    // Завершение разговора — сразу отчёт по ошибкам.
    clickConv('#hfFinishBtn');
    check('завершение даёт отчёт по ошибкам', Conversation.getState().phase === 'done' && els.convBody.innerHTML.includes('Разбор ошибок'));
    check('после завершения микрофон выключен', Conversation.getHf().listening === false);

    // Тумблер живого режима выключает цикл и запоминается.
    Conversation.setHandsFree(false);
    check('живой режим отключается тумблером', Conversation.getHf() === null || Conversation.getHf().handsFree === false);
    check('настройка сохранилась', sandbox.localStorage.getItem('sysadmin-trainer-handsfree') === 'off');
    Conversation.start('travel');
    clickConv('#convBeginBtn');
    check('без живого режима старт сразу, без отсчёта', Conversation.getState().phase === 'turn' && els.convBody.innerHTML.includes('convAnswer'));
    Conversation.setHandsFree(true);
    Conversation.close();
}

console.log('');
console.log('=== Русское собеседование (темы интервью) ===');
{
    const ru = TOPICS.filter((t) => t.lang === 'ru');
    check('Тем интервью ≥ 4', ru.length >= 4, `${ru.length}`);
    check('Все помечены как интервью', ru.every((t) => t.aiInterview && t.__free));
    let bad = null;
    ru.forEach((t) => {
        if (!t.role || !t.goal) bad = `${t.id}: нет role/goal`;
        if (!t.opener.bot || !t.opener.hint || !t.opener.sample) bad = `${t.id}: неполный opener`;
        if ((t.opener.keywords || []).length < 3) bad = `${t.id}: мало keywords`;
        if (!t.defaultLength) bad = `${t.id}: нет defaultLength`;
    });
    check('Все темы интервью заполнены', !bad, bad || '');
    check('Реплики opener — на русском', ru.every((t) => /[а-яё]/i.test(t.opener.bot)));

    // Анализ ответа: кириллица НЕ ошибка для ru, правила en не применяются.
    const an = Conversation.analyzeAnswer('Проверю логи через journalctl и посмотрю ss -lntp', 'ru');
    check('ru-ответ: слова считаются', an.words >= 5, `${an.words}`);
    check('ru-ответ: кириллица не ошибка', an.cyrillicWords.length === 0, JSON.stringify(an.cyrillicWords));
    check('ru-ответ: английские грамматические правила не применяются', an.mistakes.length === 0, JSON.stringify(an.mistakes));
    const anEn = Conversation.analyzeAnswer('I am agree with much tasks', 'en');
    check('en-ответ правила по-прежнему работают', anEn.mistakes.length >= 2, `${anEn.mistakes.length}`);
    const fillers = Conversation.analyzeAnswer('ну как бы это вот не знаю', 'ru');
    check('ru-филлеры считаются', fillers.fillers >= 2, `${fillers.fillers}`);
}

console.log('');
console.log('=== Список тем с доступным ИИ: группа русского собеседования ===');
{
    // Отдельная песочница: подкладываем заглушку ИИ ДО загрузки движка, иначе
    // свободные темы (в том числе интервью) скрыты из списка.
    const els2 = {};
    const mk2 = (id) => ({
        id, innerHTML: '', textContent: '', value: '', style: {}, dataset: {}, className: '',
        classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
        appendChild() {}, addEventListener() {}, focus() {}, prepend() {},
        querySelectorAll: () => [], querySelector: () => null,
        closest: () => ({ classList: { toggle() {} } }),
    });
    const sb2 = {
        console,
        document: {
            getElementById: (id) => els2[id] || (els2[id] = mk2(id)),
            querySelectorAll: () => [], querySelector: () => null,
            createElement: () => mk2('created'), addEventListener: () => {},
            body: { classList: { toggle() {} }, dataset: {}, appendChild() {} },
        },
        localStorage: { _d: {}, getItem(k) { return this._d[k] || null; }, setItem(k, v) { this._d[k] = String(v); }, removeItem(k) { delete this._d[k]; } },
        window: { scrollTo() {}, speechSynthesis: null },
        setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
        // Заглушка моста: он «доступен», моделей не нужно.
        AI: { isReady: () => true, status: () => ({ ok: true, model: 'stub/model', models: [], tiers: [] }), check: () => Promise.resolve({ ok: true }) },
    };
    sb2.window.document = sb2.document;
    const ctx2 = vm.createContext(sb2);
    for (const f of ['js/speech.js', 'js/mic.js', 'js/conversation.js']) {
        vm.runInContext(fs.readFileSync(f, 'utf8'), ctx2, { filename: f });
    }
    const Conv2 = vm.runInContext('Conversation', ctx2);
    Conv2.renderList();
    const html = els2.convList.innerHTML;
    check('группа «Русское собеседование» отрисована', html.includes('Русское собеседование'), html.slice(0, 120));
    check('карточка интервью по Linux видна', html.includes('data-conv-open="interview-linux"'));
    check('карточка разбора инцидента видна', html.includes('data-conv-open="interview-incident"'));
    check('карточка Docker/CI видна', html.includes('data-conv-open="interview-devops"'));
    check('карточка HR-вопросов видна', html.includes('data-conv-open="interview-hr"'));
    check('подпись карточки говорит про интервью', html.includes('модель ведёт интервью'), '');
    check('английские темы тоже на месте', html.includes('data-conv-open="workday"'));
}

console.log('');
console.log('=== Озвучка по предложениям и очередь (первые байты) ===');
{
    const np = Conversation.nextPortion;
    check('nextPortion отдаёт текст после NEXT', np('NEXT: Hello there, my friend!') === 'Hello there, my friend!', JSON.stringify(np('NEXT: Hello there, my friend!')));
    check('nextPortion отсекает блок RU/FIX/SCORE', np('NEXT: Hi!\nRU: Привет\nFIX: -\nSCORE: 80') === 'Hi!', JSON.stringify(np('NEXT: Hi!\nRU: Привет')));
    check('nextPortion понимает жирные метки', np('**NEXT**: Well done!\n**RU**: Молодец') === 'Well done!');
    check('без метки NEXT — пусто', np('Просто текст') === '');

    const sp = Conversation.splitSpeakable;
    const two = sp('Nice to meet you! What do you do?', false);
    check('два предложения — два куска', two.parts.length === 2, JSON.stringify(two.parts));
    check('хвост предложения остаётся в буфере', sp('Hello there, my good', false).parts.length === 0);
    const flush = sp('Hello there, my good', true);
    check('при flush незакрытый хвост отдаётся', flush.parts.length === 1 && flush.rest === '', JSON.stringify(flush));
    const longTail = sp('слово '.repeat(30), false);
    check('очень длинный хвост без точки не ждёт вечно', longTail.parts.length === 1, `${longTail.parts.length}`);
    check('короткий обрубок не озвучивается', sp('да.', false).parts.length === 0, JSON.stringify(sp('да.', false).parts));

    const silent = sp('First sentence here. Second one follows.', false);
    check('склеиваем по знаку конца, регистр/юникод не важны', silent.parts.length === 2 && /First sentence here\./.test(silent.parts[0]));
}

console.log('');
console.log('=== Умное окно тишины (распознавание пауз) ===');
{
    const sw = Conversation.silenceWindow;
    const short = sw('hey', 3);
    const closed = sw('I usually drink coffee in the morning.', 3);
    const hanging = sw('Yesterday I went to the office and', 3);
    const slow = sw('I think I should check the logs again', 1.0);
    const fast = sw('I think I should check the logs again', 4.0);
    const long = sw('word '.repeat(20), 2.5);
    check('короткая фраза — ждём дольше', short >= 1600, `${short}`);
    check('закрытая фраза (точка) — отвечаем быстрее', closed <= 1000, `${closed}`);
    check('висячий союз — пауза ещё не конец', hanging >= 2000, `${hanging}`);
    check('медленная речь удлиняет окно', slow > fast, `${slow} vs ${fast}`);
    check('длинная тирада — не тянем', long <= 1200, `${long}`);
    check('окно всегда в разумных границах', [short, closed, hanging, slow, fast, long].every((v) => v >= 650 && v <= 3300));
    check('пустой текст — базовое окно', sw('', 2) === 1400, `${sw('', 2)}`);
}

console.log('');
console.log('=== Переключатель субтитров ===');
{
    const clickConv2 = (sel) => Conversation.handleClick({ target: { closest: (s) => (s === sel ? {} : null) } });
    // Живой режим выключаем: иначе после старта идёт обратный отсчёт и разметка хода
    // ещё не отрисована — проверяем именно разметку реплики.
    Conversation.start('travel');
    Conversation.setHandsFree(false);   // после start(): состояние уже создано
    check('по умолчанию субтитры включены', Conversation.getState().captions === true);
    clickConv2('#convBeginBtn');
    check('ход отрисован (проверяем субтитры на реплике)', Conversation.getState().phase === 'turn', Conversation.getState().phase);
    const withCc = els.convBody.innerHTML;
    clickConv2('#hfCaptionsBtn');
    const withoutCc = els.convBody.innerHTML;
    check('кнопка CC выключает субтитры', Conversation.getState().captions === false);
    check('без субтитров реплика собеседника скрыта', withoutCc.includes('dlg-line-muted'), '');
    check('без субтитров чужие субтитры не рисуются', !withoutCc.includes('hf-live-text'));
    check('с включёнными субтитрами текст был на месте', withCc.includes('Собеседник'));
    clickConv2('#hfCaptionsBtn');
    check('CC возвращает субтитры', Conversation.getState().captions === true);
    Conversation.setCaptions(true);
    Conversation.setHandsFree(true);
    Conversation.close();
}

console.log(`\nИТОГО: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
