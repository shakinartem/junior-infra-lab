// Тест модуля озвучки: голоса, запасной вариант (RU-голос для EN-текста), диагностика.
// Запуск: node test-speech.js
const fs = require('fs');
const vm = require('vm');

let pass = 0, fail = 0;
function check(name, cond) {
    if (cond) { pass++; console.log('OK  ' + name); }
    else { fail++; console.log('FAIL ' + name); }
}

// Мок Web Speech API: можно настроить набор голосов и поведение.
function makeSandbox(voices, opts) {
    opts = opts || {};
    const spoken = [];
    let getVoicesCalls = 0;
    class FakeUtterance {
        constructor(text) {
            this.text = text;
            this.lang = '';
            this.rate = 1;
            this.pitch = 1;
            this.voice = null;
        }
    }
    const synth = {
        _listeners: [],
        // При voicesLoadAsync первый вызов возвращает пусто (как реальный браузер до voiceschanged).
        getVoices: () => {
            getVoicesCalls++;
            if (opts.voicesLoadAsync && getVoicesCalls <= 1) return [];
            return voices;
        },
        speak: (u) => { spoken.push({ text: u.text, lang: u.lang, voice: u.voice ? u.voice.name : null, rate: u.rate }); if (u.onend) u.onend(); },
        cancel: () => {},
        resume: () => {},
        addEventListener: (ev, fn) => { synth._listeners.push(fn); },
    };
    const storage = opts.storage || {
        _d: {},
        getItem(k) { return this._d[k] || null; },
        setItem(k, v) { this._d[k] = String(v); },
    };
    const sandbox = {
        console,
        window: { speechSynthesis: synth },
        SpeechSynthesisUtterance: FakeUtterance,
        localStorage: storage,
        setInterval: (fn, ms) => { if (!opts.noTimer) { try { fn(); } catch { /* ignore */ } } return 0; },
        clearInterval: () => {},
        setTimeout: (fn) => { try { fn(); } catch { /* ignore */ } return 0; },
    };
    sandbox.globalThis = sandbox;
    const ctx = vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync('js/speech.js', 'utf8'), ctx, { filename: 'speech.js' });
    const Speech = vm.runInContext('Speech', ctx);
    return { Speech, spoken, synth };
}

const EN_VOICE = { name: 'Microsoft Zira Desktop', lang: 'en-US' };
const EN_VOICE_2 = { name: 'Google US English', lang: 'en-US' };
const RU_VOICE = { name: 'Microsoft Irina Desktop', lang: 'ru-RU' };
const DE_VOICE = { name: 'Microsoft Hedda Desktop', lang: 'de-DE' };
// Локальные (не нейронные) голоса для проверки совета про Edge.
const LOCAL_EN = { name: 'Microsoft David Desktop', lang: 'en-US' };
const LOCAL_RU = { name: 'Microsoft Pavel Desktop', lang: 'ru-RU' };

console.log('=== Сценарий 1: английский голос есть ===');
{
    const { Speech, spoken } = makeSandbox([RU_VOICE, EN_VOICE]);
    Speech.init();
    check('поддержка есть', Speech.isSupported());
    check('английский голос найден', Speech.hasEnglishVoice());
    check('без fallback', !Speech.isFallback());
    Speech.speak('The service is down.', 'en');
    check('фраза озвучена', spoken.length === 1);
    check('voice = английский', spoken[0].voice === EN_VOICE.name);
    check('lang = en-US', spoken[0].lang === 'en-US');
    Speech.speak('Теория урока.', 'ru');
    check('русская фраза озвучена', spoken.length === 2);
    check('voice = русский', spoken[1].voice === RU_VOICE.name);
    const diag = Speech.diagnose();
    check('диагностика ок', diag.ok && diag.hasEnglish && !diag.fallback);
}

console.log('\n=== Сценарий 2: английского голоса НЕТ (случай пользователя) ===');
{
    const { Speech, spoken } = makeSandbox([RU_VOICE]);
    Speech.init();
    check('поддержка есть', Speech.isSupported());
    check('английского голоса нет (честно)', !Speech.hasEnglishVoice());
    check('fallback активен', Speech.isFallback());
    Speech.speak('Restart the container.', 'en');
    check('фраза всё равно озвучена', spoken.length === 1);
    check('использован русский голос', spoken[0].voice === RU_VOICE.name);
    check('lang всё ещё en-US', spoken[0].lang === 'en-US');
    const diag = Speech.diagnose();
    check('диагностика сообщает fallback', diag.fallback === true);
    check('диагностика содержит инструкцию', /Параметры Windows/.test(diag.message));
}

console.log('\n=== Сценарий 3: только немецкий (ни en, ни ru) ===');
{
    const { Speech, spoken } = makeSandbox([DE_VOICE]);
    Speech.init();
    check('en голоса нет', !Speech.hasEnglishVoice());
    check('fallback отключён (ru тоже нет)', !Speech.isFallback());
    Speech.speak('Hello.', 'en');
    check('фраза уходит в очередь (озвучит системный движок)', spoken.length === 1 && spoken[0].voice === null);
    const diag = Speech.diagnose();
    check('диагностика ок, но hasEnglish=false', diag.ok && diag.hasEnglish === false);
}

console.log('\n=== Сценарий 4: голоса загружаются асинхронно ===');
{
    const { Speech, spoken } = makeSandbox([RU_VOICE, EN_VOICE], { voicesLoadAsync: true });
    Speech.init();
    // Первый клик до загрузки голосов: модуль должен дождаться и всё равно озвучить.
    Speech.speak('Async voices test.', 'en');
    check('фраза не потерялась', spoken.length === 1);
    check('голос подставился после загрузки', spoken[0].voice === EN_VOICE.name);
}

console.log('\n=== Сценарий 5: выбор голоса пользователем ===');
{
    const { Speech, spoken } = makeSandbox([RU_VOICE, EN_VOICE, EN_VOICE_2]);
    Speech.init();
    check('по умолчанию выбран приоритетный', Speech.hasEnglishVoice());
    Speech.setVoiceByName('Google US English', 'en');
    Speech.speak('Chosen voice.', 'en');
    check('использован выбранный голос', spoken[spoken.length - 1].voice === 'Google US English');
}

console.log('\n=== Сценарий 6: браузер без синтеза речи ===');
{
    const sandbox = {
        console,
        window: { speechSynthesis: null },
        SpeechSynthesisUtterance: class {},
        localStorage: { getItem: () => null, setItem: () => {} },
        setInterval: () => 0, clearInterval: () => {}, setTimeout: () => 0,
    };
    const ctx = vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync('js/speech.js', 'utf8'), ctx, { filename: 'speech.js' });
    const Speech = vm.runInContext('Speech', ctx);
    Speech.init();
    check('поддержка = false', !Speech.isSupported());
    check('speak не бросает', Speech.speak('test', 'en') === false);
    const diag = Speech.diagnose();
    check('диагностика сообщает отсутствие API', !diag.ok);
}


console.log('\n=== Сценарий 7: подготовка теории к чтению ===');
{
    const { Speech } = makeSandbox([RU_VOICE, EN_VOICE]);
    Speech.init();

    // Длинные команды с флагами вырезаются, если «не проговаривать команды» включено.
    const html = '<p>Проверь <code>systemctl status nginx</code> и сравни с <code>ss -lntp</code>.</p>';
    const noCmds = Speech.prepareTheory(html, false);
    check('длинные команды вырезаны', !/systemctl/.test(noCmds) && !/ss -lntp/.test(noCmds));
    const withCmds = Speech.prepareTheory(html, true);
    check('команды сохранены при включённой опции', /systemctl status nginx/.test(withCmds));

    // Односложные вставки (пути, имена команд) читаются даже без «проговаривать команды».
    const single = Speech.prepareTheory('<p>Текущий каталог показывается командой <code>pwd</code>, он находится в <code>/home/student</code>.</p>', false);
    check('слово pwd читается', /командой pwd/.test(single));
    check('путь читается', /\/home\/student/.test(single));
    check('нет словарного мусора «командой команда»', !/командой\s+команда/.test(single));

    // Символы читаются словами.
    const sym = Speech.prepareTheory('<p>load average → очередь задач, %iowait ≠ поломка диска</p>', false);
    check('стрелка заменена', /, затем /.test(sym));
    check('не равно заменено', /не равно/.test(sym));
    check('проценты словом', /процентов/.test(sym));

    // HTML-сущности и теги.
    const ent = Speech.prepareTheory('<p>A &amp; B &lt; C</p>', false);
    check('сущности развёрнуты', !/&amp;|&lt;/.test(ent));
    check('теги убраны', !/</.test(ent));
}

console.log('\n=== Сценарий 8: разбиение длинного текста ===');
{
    const { Speech } = makeSandbox([RU_VOICE]);
    Speech.init();
    const long = 'Первое предложение. Второе предложение про systemd. Третье предложение с запятыми, ' +
        'которые идут подряд, чтобы проверить деление по запятым внутри одного длинного предложения. ' +
        'Четвёртое короткое.';
    const chunks = Speech.splitForSpeech(long, 60);
    check('текст разбит на части', chunks.length >= 3);
    check('каждая часть не длиннее лимита + запас', chunks.every((c) => c.length <= 90));
    check('ничего не потеряно', chunks.join(' ').includes('Четвёртое короткое'));
    const single = Speech.splitForSpeech('Короткая фраза.', 100);
    check('короткий текст = один фрагмент', single.length === 1);
}

console.log('\n=== Сценарий 9: чанкованная озвучка (длинная теория) ===');
{
    const { Speech, spoken } = makeSandbox([RU_VOICE]);
    Speech.init();
    const long = 'Логи — основной источник фактов при разборе инцидента. ' +
        'Сначала смотри хвост файла, там самые свежие события. ' +
        'Для фильтрации используй grep, а для подсчёта строк — wc. ' +
        'Если в логе появились ошибки соединения, проверь доступность сервиса. ' +
        'Не забывай сверять время событий с временем инцидента. ' +
        'После починки убедись, что новые ошибки не появляются.';
    Speech.speak(long, 'ru', { chunk: true });
    check('озвучено несколько фрагментов', spoken.length >= 3);
    check('все фрагменты по-русски', spoken.every((s) => s.lang === 'ru-RU'));
}

console.log('\n=== Сценарий 10: скорость чтения сохраняется ===');
{
    const shared = {
        _d: {},
        getItem(k) { return this._d[k] || null; },
        setItem(k, v) { this._d[k] = String(v); },
    };
    const { Speech } = makeSandbox([RU_VOICE], { storage: shared });
    Speech.init();
    check('скорость по умолчанию', Speech.getRate() === 0.95);
    Speech.setRate(1.2);
    check('новая скорость применена', Speech.getRate() === 1.2);
    // Новая «сессия» того же пользователя — тот же localStorage.
    const { Speech: Speech2, spoken: spoken2 } = makeSandbox([RU_VOICE], { storage: shared });
    Speech2.init();
    check('скорость восстановлена из localStorage', Speech2.getRate() === 1.2);
    Speech2.speak('Проверка.', 'ru');
    check('озвучка идёт с сохранённой скоростью', spoken2[0].rate === 1.2);
}

console.log('\n=== Сценарий 11: нейронные голоса Microsoft «Online (Natural)» ===');
{
    const EN_NATURAL = { name: 'Microsoft Aria Online (Natural) - English (United States)', lang: 'en-US' };
    const RU_NATURAL = { name: 'Microsoft Svetlana Online (Natural) - Russian (Russia)', lang: 'ru-RU' };
    // Нейронные идут впереди локальных, даже если локальные перечислены первыми.
    const { Speech, spoken } = makeSandbox([EN_VOICE, EN_VOICE_2, RU_VOICE, EN_NATURAL, RU_NATURAL]);
    Speech.init();
    Speech.speak('The deployment is complete.', 'en');
    check('выбран нейронный английский (Aria Online), а не локальный', spoken[0].voice === EN_NATURAL.name);
    Speech.speak('Голос стал живее.', 'ru');
    check('выбран нейронный русский (Svetlana Online)', spoken[1].voice === RU_NATURAL.name);
    const q = Speech.voiceQuality();
    check('quality: en = natural', q.en === 'natural');
    check('quality: ru = natural', q.ru === 'natural');
    check('quality: подсказка про Edge не нужна', q.suggestEdge === false);
    const diag = Speech.diagnose();
    check('диагностика показывает «нейронный»', /нейронный/.test(diag.message));

    // Если есть только нейронные голоса без «best»-имени (например, Microsoft Guy Online) — тоже берём.
    const EN_NATURAL_2 = { name: 'Microsoft Guy Online (Natural) - English (United States)', lang: 'en-US' };
    const s2 = makeSandbox([EN_VOICE, EN_NATURAL_2]);
    s2.Speech.init();
    s2.Speech.speak('Second natural test.', 'en');
    check('нейронный без «best»-имени тоже приоритетен', s2.spoken[0].voice === EN_NATURAL_2.name);
}

console.log('\n=== Сценарий 12: только локальные голоса → совет про Edge ===');
{
    const { Speech } = makeSandbox([LOCAL_EN, LOCAL_RU]);
    Speech.init();
    const q = Speech.voiceQuality();
    check('quality: en = local', q.en === 'local');
    check('quality: совет про Edge выставлен', q.suggestEdge === true);
    const diag = Speech.diagnose();
    check('диагностика содержит совет про Microsoft Edge', /Microsoft Edge/.test(diag.message));
}

console.log('');
console.log('=== Сценарий 10: колбэк окончания озвучки (для живого разговора) ===');
{
    const { Speech, spoken } = makeSandbox([RU_VOICE, EN_VOICE]);
    Speech.init();
    let done = 0;
    // Длинный текст режется на чанки — onDone должен прийти один раз, после последнего.
    Speech.speak('Hello there. How are you today? I am fine.', 'en', { chunk: true, onDone: () => { done += 1; } });
    check('onDone вызван один раз', done === 1, 'done=' + done);
    check('текст озвучен целиком', spoken.length >= 1 && spoken.map((x) => x.text).join(' ').includes('Hello there'), 'spoken=' + spoken.length);

    done = 0;
    Speech.speak('Short line.', 'en', { chunk: true, onDone: () => { done += 1; } });
    check('onDone и для короткой фразы', done === 1);

    done = 0;
    Speech.speak('No callback here.', 'en', { chunk: true });
    check('без onDone озвучка не падает', done === 0 && spoken.length >= 3);
    check('статус озвучки доступен', typeof Speech.getLastStatus().started === 'boolean');
}

console.log('');
console.log('=== Сценарий 11: без синтеза речи разговор всё равно продолжается ===');
{
    const sandbox = {
        console,
        window: { speechSynthesis: null },
        SpeechSynthesisUtterance: class {},
        localStorage: { getItem: () => null, setItem: () => {} },
        setInterval: () => 0, clearInterval: () => {}, setTimeout: (fn) => { fn(); return 0; },
    };
    const ctx = vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync('js/speech.js', 'utf8'), ctx, { filename: 'speech.js' });
    const Speech = vm.runInContext('Speech', ctx);
    Speech.init();
    let done = 0;
    const res = Speech.speak('Any text', 'en', { chunk: true, onDone: () => { done += 1; } });
    check('speak вернул false', res === false);
    check('onDone всё равно вызван — собеседник не зависает', done === 1, 'done=' + done);
}

console.log(`\nИТОГО: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
