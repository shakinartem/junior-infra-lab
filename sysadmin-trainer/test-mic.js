// Тест модуля микрофона: нормализация, расстояние Левенштейна, оценка произношения,
// оценка ответов по ключевым словам, работа без поддержки распознавания.
// Запуск: node test-mic.js
const fs = require('fs');
const vm = require('vm');

let pass = 0, fail = 0;
function check(name, cond) {
    if (cond) { pass++; console.log('OK  ' + name); }
    else { fail++; console.log('FAIL ' + name); }
}

// Песочница без SpeechRecognition (как Firefox/старый Edge).
function makeSandbox(recognition) {
    const listeners = {};
    class FakeRec {
        constructor() { this.lang = ''; this.interimResults = false; this.continuous = false; }
        start() { if (this.onstart) this.onstart(); listeners.start = true; }
        stop() { if (this.onend) this.onend(); }
    }
    const sandbox = {
        console,
        window: {},
        setTimeout: (fn) => { try { fn(); } catch { /* ignore */ } return 0; },
    };
    if (recognition === 'native') sandbox.window.SpeechRecognition = FakeRec;
    else if (recognition === 'webkit') sandbox.window.webkitSpeechRecognition = FakeRec;
    const ctx = vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync('js/mic.js', 'utf8'), ctx, { filename: 'mic.js' });
    const Mic = vm.runInContext('Mic', ctx);
    return { Mic, sandbox };
}

console.log('=== Поддержка распознавания ===');
{
    const { Mic } = makeSandbox(null);
    check('без SpeechRecognition: isSupported = false', Mic.isSupported() === false);
    let err = null;
    const started = Mic.start({ onError: (e) => { err = e; } });
    check('start возвращает false', started === false);
    check('onError сообщает unsupported', err === 'unsupported');
}
{
    const { Mic } = makeSandbox('native');
    check('SpeechRecognition: isSupported = true', Mic.isSupported() === true);
}
{
    const { Mic } = makeSandbox('webkit');
    check('webkitSpeechRecognition: isSupported = true', Mic.isSupported() === true);
}

console.log('\n=== Нормализация текста ===');
{
    const { Mic } = makeSandbox(null);
    check('нижний регистр и пунктуация', Mic.normalize('The service is DOWN!') === 'the service is down');
    check('схлопывание пробелов', Mic.normalize('  check   the   logs ') === 'check the logs');
    check('русская пунктуация', Mic.normalize('Сервис не запущен, проверь!') === 'сервис не запущен проверь');
    check('пустая строка', Mic.normalize(null) === '');
}

console.log('\n=== Расстояние Левенштейна ===');
{
    const { Mic } = makeSandbox(null);
    check('идентичные строки = 0', Mic.levenshtein('logs', 'logs') === 0);
    check('одна замена = 1', Mic.levenshtein('logs', 'lags') === 1);
    check('вставка = 1', Mic.levenshtein('log', 'logs') === 1);
    check('пустая строка', Mic.levenshtein('', 'logs') === 4);
    check('классика kitten/sitting = 3', Mic.levenshtein('kitten', 'sitting') === 3);
}

console.log('\n=== Оценка произношения ===');
{
    const { Mic } = makeSandbox(null);
    const target = 'The service is running, but the health check is failing.';
    check('точный текст = 100%', Mic.scorePronunciation(target, target) === 100);
    check('полная тишина = 0%', Mic.scorePronunciation(target, '') === 0);
    const almost = Mic.scorePronunciation(target, 'The service is running but the health check is fail');
    check('небольшие ошибки ≥ 80%', almost >= 80, );
    const half = Mic.scorePronunciation(target, 'The service is running');
    check('половина фразы 40–75%', half >= 40 && half <= 75);
    const wrong = Mic.scorePronunciation(target, 'I like pizza and coffee');
    check('не та фраза < 50%', wrong < 50);
    // Предлоги/артикли не должны сильно портить оценку.
    const noArticles = Mic.scorePronunciation('Check the logs and restart the service', 'check logs restart service');
    check('без артиклей ≥ 60%', noArticles >= 60);
}

console.log('\n=== Оценка ответа по ключевым словам ===');
{
    const { Mic } = makeSandbox(null);
    const kws = ['logs', 'status', 'systemctl'];
    const full = Mic.scoreKeywords(kws, 'I check the service status with systemctl and read the logs');
    check('все ключевые слова = 100%', full.score === 100 && full.found.length === 3);
    const partial = Mic.scoreKeywords(kws, 'I look at the logs first');
    check('частичное совпадение', partial.score === 33 && partial.found.includes('logs'));
    const none = Mic.scoreKeywords(kws, 'I go for a walk');
    check('нет совпадений = 0%', none.score === 0 && none.missed.length === 3);
    check('пустой список ключей = 100%', Mic.scoreKeywords([], 'anything').score === 100);
    // Морфология: service/services, restart/restarted.
    const morph = Mic.scoreKeywords(['service', 'restart'], 'I restarted the services yesterday');
    check('учитывает словоформы', morph.score === 100);
    // Опечатки распознавания: не более 2 правок.
    const typo = Mic.scoreKeywords(['nginx'], 'check enjinx status');
    check('терпит опечатки распознавания', typo.score === 100);
}

console.log('\n=== Запуск распознавания (мок) ===');
{
    // Мок-recognition, который возвращает заданный текст.
    const results = [];
    let handlers = {};
    class MockRec {
        constructor() { handlers = {}; }
        start() {}
        stop() {}
    }
    // В песочнице подменим класс своим, чтобы проверить проброс коллбеков.
    const sandbox = { console, window: {}, setTimeout: () => 0 };
    sandbox.window.SpeechRecognition = MockRec;
    const ctx = vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync('js/mic.js', 'utf8'), ctx, { filename: 'mic.js' });
    const Mic = vm.runInContext('Mic', ctx);
    let interim = null;
    let ended = null;
    const ok = Mic.start({
        lang: 'en-US',
        onInterim: (t) => { interim = t; },
        onEnd: (t) => { ended = t; },
    });
    check('start на моке прошёл', ok === true);
    // Эмулируем результат: прямой вызов обработчиков не выйдет — они приватные.
    // Проверяем, что объект создан и listening переключился.
    check('isListening = true после start', Mic.isListening() === true);
    Mic.stop();
    check('isListening = false после stop', Mic.isListening() === false);
}

console.log('\n=== Вопросы экзамена ===');
{
    const { Mic } = makeSandbox(null);
    const qs = Mic.EXAM_QUESTIONS;
    check('вопросов ≥ 6', qs.length >= 6);
    check('у каждого есть тема, вопрос, ключи и эталон', qs.every((q) => q.topic && q.question && q.keywords.length >= 3 && q.answer));
    check('вопросы на английском', qs.every((q) => /^[A-Za-z]/.test(q.question)));
    check('ключевые слова не пустые', qs.every((q) => q.keywords.every((k) => k.trim().length > 0)));
}

console.log('');
console.log('=== Живой разговор: непрерывный режим и колбэки ===');
{
    let inst = null;
    class LiveRec {
        constructor() { inst = this; this.continuous = false; }
        start() { this.started = true; }
        stop() {}
    }
    const sandbox = { console, window: {}, setTimeout: () => 0 };
    sandbox.window.SpeechRecognition = LiveRec;
    const ctx = vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync('js/mic.js', 'utf8'), ctx, { filename: 'mic.js' });
    const Mic = vm.runInContext('Mic', ctx);

    const got = { interim: [], final: [], activity: 0, ended: null };
    const ok = Mic.start({
        lang: 'en-US',
        continuous: true,
        onInterim: (t) => got.interim.push(t),
        onFinal: (t) => got.final.push(t),
        onActivity: (t) => { got.activity += 1; },
        onEnd: (t) => { got.ended = t; },
    });
    check('start с continuous прошёл', ok === true && !!inst);
    check('recognition.continuous = true', inst.continuous === true);

    // Промежуточный результат: слышим речь, но фраза ещё не закончена.
    inst.onresult({ resultIndex: 0, results: [{ isFinal: false, 0: { transcript: 'I was busy with' } }] });
    check('промежуточный текст отдан', got.interim[got.interim.length - 1] === 'I was busy with');
    check('активность речи замечена', got.activity === 1 && got.final.length === 0);

    // Финальный результат: фраза распознана целиком.
    inst.onresult({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: 'I was busy with the servers' } }] });
    check('финальный текст отдан в onFinal', got.final.length === 1 && got.final[0] === 'I was busy with the servers');
    check('полный текст передан целиком', got.interim[got.interim.length - 1] === 'I was busy with the servers');
    check('активность обновлена ещё раз', got.activity === 2);

    inst.onend();
    check('onEnd отдаёт накопленный текст', got.ended === 'I was busy with the servers');
    check('после onend isListening = false', Mic.isListening() === false);
}

console.log(`\nИТОГО: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
