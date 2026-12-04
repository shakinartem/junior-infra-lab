// Тест ИИ-модуля (js/ai.js) и ИИ-режима разговоров (js/conversation.js).
// Работает герметично: сеть подменяется фейковым fetch, который отвечает как
// локальный мост ai_server.py (health / models / chat).
// Запуск: node test-ai.js
const fs = require('fs');
const vm = require('vm');

let pass = 0, fail = 0;
function check(name, ok, detail) {
    if (ok) { pass++; console.log('OK  ' + name); }
    else { fail++; console.log('FAIL ' + name + (detail ? ' — ' + detail : '')); }
}

function mkEl(id) {
    return {
        id, innerHTML: '', textContent: '', value: '', checked: false, style: {}, dataset: {}, className: '',
        classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
        appendChild() {}, addEventListener() {}, focus() {}, prepend() {},
        querySelectorAll: () => [], querySelector: () => null,
        closest: () => ({ classList: { toggle() {} } }),
    };
}

// Фейковый мост: opts.mode 'ok' | 'down' | 'chat-error' | 'bad-format'
function makeSandbox(opts) {
    opts = opts || {};
    const els = {};
    const calls = [];
    const replies = opts.replies || [];
    let chatCount = 0;
    function respond(obj) { return Promise.resolve({ ok: true, json: () => Promise.resolve(obj) }); }
    function fakeFetch(url, init) {
        const u = String(url);
        const body = init && init.body ? JSON.parse(init.body) : null;
        calls.push({ url: u, body });
        if (opts.mode === 'down') return Promise.reject(new TypeError('fetch failed'));
        if (u.endsWith('/api/health')) {
            return respond({ ok: true, model: 'fake/model', upstream: 'http://127.0.0.1:8082', models_available: 2 });
        }
        if (u.endsWith('/api/models')) {
            return respond({ ok: true, models: ['fake/model', 'fake/other'] });
        }
        if (u.endsWith('/api/chat')) {
            chatCount++;
            if (opts.mode === 'chat-error') return respond({ ok: false, error: 'модель недоступна' });
            const text = replies.length ? replies[Math.min(chatCount - 1, replies.length - 1)] : 'NEXT: Fine. And you?\nRU: Хорошо. А ты?\nFIX: -\nSCORE: 80';
            return respond({ ok: true, text, model: 'fake/model', elapsed_ms: 1234 });
        }
        if (u.endsWith('/api/chat/stream')) {
            chatCount++;
            if (opts.mode === 'chat-error') {
                // Стриминг не удался — клиент откатится на обычный /api/chat.
                return respond({ ok: false, error: 'модель недоступна (stream)' });
            }
            const text = replies.length ? replies[Math.min(chatCount - 1, replies.length - 1)] : 'NEXT: Fine. And you?\nRU: Хорошо. А ты?\nFIX: -\nSCORE: 80';
            const parts = [];
            for (let i = 0; i < text.length; i += 18) parts.push(text.slice(i, i + 18));
            parts.push('');  // завершаем
            let idx = 0;
            const body = {
                getReader: () => ({
                    read: () => {
                        // ВАЖНО: реальный мост шлёт склеенные JSON-объекты БЕЗ переводов
                        // строк. Раньше фикстура добавляла '\n', из-за чего линейный
                        // парсер проходил тесты, но в браузере стриминг не работал вовсе.
                        if (idx < parts.length - 1) {
                            idx++;
                            return Promise.resolve({ done: false, value: new TextEncoder().encode(JSON.stringify({ d: parts[idx - 1] })) });
                        }
                        if (idx === parts.length - 1) {
                            idx++;
                            return Promise.resolve({ done: false, value: new TextEncoder().encode(JSON.stringify({ done: true, model: 'fake/model', elapsed_ms: 987 })) });
                        }
                        return Promise.resolve({ done: true, value: undefined });
                    },
                }),
            };
            return Promise.resolve({ ok: true, body });
        }
        return Promise.reject(new Error('unexpected url ' + u));
    }
    const sandbox = {
        console,
        document: {
            getElementById: (id) => els[id] || (els[id] = mkEl(id)),
            querySelectorAll: () => [], querySelector: () => null,
            createElement: () => mkEl('created'),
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
        setTimeout: (fn) => setTimeout(fn, 0), clearTimeout,
        setInterval: () => 0, clearInterval: () => {},
        fetch: fakeFetch,
        AbortController,
        TextEncoder, TextDecoder,
        Promise, JSON, Math, Object, Number, String, Array, RegExp, Set, Error, TypeError, setTimeout, clearInterval, setInterval,
    };
    sandbox.window.document = sandbox.document;
    sandbox.window.addEventListener = () => {};
    const ctx = vm.createContext(sandbox);
    for (const f of ['js/speech.js', 'js/mic.js', 'js/ai.js', 'js/conversation.js']) {
        vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
    }
    return { ctx, els, calls, sandbox };
}

const tick = (n) => new Promise((r) => setTimeout(r, 0)).then(() => (n > 1 ? tick(n - 1) : undefined));

// ---------- 1. Чистые функции парсинга ----------
console.log('=== Парсер ответа собеседника ===');
{
    const { ctx } = makeSandbox({});
    const AI = vm.runInContext('AI', ctx);
    const good = AI.parsePartner('NEXT: How was your day?\nRU: Как прошёл твой день?\nFIX: Правильно: I agree. Yesterday I went to the office.\nSCORE: 72');
    check('NEXT извлечён', good.next === 'How was your day?', good.next);
    check('RU извлечён', good.ru === 'Как прошёл твой день?');
    check('FIX извлечён', /I went to the office/.test(good.fix));
    check('SCORE — число 72', good.score === 72, String(good.score));

    const dashed = AI.parsePartner('NEXT: Hi there!\nRU: Привет!\nFIX: -\nSCORE: -');
    check('FIX «-» превращается в пустоту (ошибок нет)', dashed.fix === '');
    check('SCORE «-» → null (нет оценки)', dashed.score === null);

    const messy = AI.parsePartner('**NEXT:** Great!\n**RU:** Здорово!\n**FIX:** - \n**SCORE:** 100');
    check('markdown-звёздочки не мешают', messy.next === 'Great!' && messy.score === 100, `${messy.next} / ${messy.score}`);

    const garbage = AI.parsePartner('Просто текст без метки');
    check('текст без метки становится репликой', garbage.next === 'Просто текст без метки');
    check('без SCORE — score null', garbage.score === null);

    const noisy = AI.parsePartner('Here you go:\nNEXT: Nice weather today!\nRU: Хорошая погода!\nFIX: - \nSCORE: 150');
    check('score ограничен 100', noisy.score === 100, String(noisy.score));

    const analysis = AI.parseAnalysis('**ГЛАВНОЕ:** Хорошо говорил.\n- ошибка один\n* ошибка два');
    check('разбор ИИ: звёздочки убраны, списки нормализованы', !/\*\*/.test(analysis) && analysis.includes('• ошибка один'));
}

// ---------- 2. Промпты ----------
console.log('\n=== Системные промпты ===');
{
    const { ctx } = makeSandbox({});
    const AI = vm.runInContext('AI', ctx);
    const Conversation = vm.runInContext('Conversation', ctx);
    const topic = Conversation.TOPICS.find((t) => t.id === 'workday');
    const sys = AI.buildPartnerSystem(topic, 'en', 'A2');
    check('промпт партнёра требует формат NEXT/RU/FIX/SCORE',
        /NEXT:/.test(sys) && /RU:/.test(sys) && /FIX:/.test(sys) && /SCORE:/.test(sys));
    check('промпт партнёра знает тему', sys.includes(topic.title));
    check('промпт партнёра знает уровень', sys.includes('A2'));
    check('промпт партнёра просит заканчивать вопросом', /question/i.test(sys));
    const free = AI.buildPartnerSystem(Conversation.TOPICS.find((t) => t.__free), 'en', 'A2');
    check('промпт свободной беседы разрешает любую тему', /free conversation/i.test(free));
    const an = AI.buildAnalysisSystem('en', 'B1');
    check('промпт разбора: русский язык и разделы', /ОШИБКИ/.test(an) && /РУССКОМ/.test(an) && /ФРАЗЫ/.test(an));
}

// ---------- 3. check() и chat() с рабочим мостом ----------
(async () => {
    console.log('\n=== Мост: health и chat ===');
    {
        const { ctx, calls } = makeSandbox({ mode: 'ok' });
        const AI = vm.runInContext('AI', ctx);
        const st = await AI.check();
        check('check(): мост доступен', st.ok === true, JSON.stringify(st.error));
        check('check(): модель известна', st.model === 'fake/model');
        check('check(): список моделей получен', st.models.length === 2, JSON.stringify(st.models));
        check('status() кэширует результат', AI.isReady() === true);

        const res = await AI.chat([{ role: 'user', content: 'hi' }]);
        check('chat(): ответ получен', res.ok && /NEXT/.test(res.text));
        const chatCall = calls.filter((c) => c.url.endsWith('/api/chat')).pop();
        check('chat(): тело содержит messages', chatCall && Array.isArray(chatCall.body.messages));
        check('chat(): модель подставлена из health', chatCall.body.model === 'fake/model');
    }

    console.log('\n=== Мост недоступен ===');
    {
        const { ctx } = makeSandbox({ mode: 'down' });
        const AI = vm.runInContext('AI', ctx);
        const st = await AI.check();
        check('check(): честно сообщает об отсутствии моста', st.ok === false && /мост не запущен/.test(st.error), st.error);
        const res = await AI.chat([{ role: 'user', content: 'hi' }]);
        check('chat(): не падает и возвращает ошибку', res.ok === false && !!res.error);
    }

    console.log('\n=== Разговор в ИИ-режиме (мост работает) ===');
    {
        const replies = [
            'NEXT: Hi! How are you today?\nRU: Привет! Как ты сегодня?\nFIX: -\nSCORE: -',
            'NEXT: Nice! What did you do at work?\nRU: Здорово! Что ты делал на работе?\nFIX: Правильно: I agree with you. Yesterday I went to the office.\nSCORE: 70',
            'NEXT: Sounds productive. Do you like your job?\nRU: Звучит продуктивно. Тебе нравится твоя работа?\nFIX: -\nSCORE: 85',
            'ГЛАВНОЕ: Разговор получился живым.\nОШИБКИ:\n- I am agree -> I agree — agree это глагол.\nФРАЗЫ:\n- go to the office — ходить в офис\nСОВЕТ: В следующий раз добавь причину.',
        ];
        const { ctx, els, calls } = makeSandbox({ mode: 'ok', replies });
        const AI = vm.runInContext('AI', ctx);
        const Conversation = vm.runInContext('Conversation', ctx);
        await AI.check();

        const clickConv = (sel) => Conversation.handleClick({ target: { closest: (s) => (s === sel ? {} : null) } });

        Conversation.start('workday');
        check('ИИ доступен → режим включён по умолчанию', Conversation.getState().aiMode === true);
        check('Интро содержит переключатель ИИ', els.convBody.innerHTML.includes('convAiToggle'));
        check('Интро содержит выбор модели', els.convBody.innerHTML.includes('convAiModel') && els.convBody.innerHTML.includes('fake/model'));

        clickConv('#convBeginBtn');
        check('пока ИИ думает — фаза turn и заглушка', Conversation.getState().aiBusy === true);
        check('во время генерации показан живой блок стрима', els.convBody.innerHTML.includes('convStream'));
        await tick(12);
        const st1 = Conversation.getState();
        check('первая реплика пришла от модели (стримингом)', st1.currentQ.bot === 'Hi! How are you today?', st1.currentQ.bot);
        check('перевод к реплике показан в данных', st1.currentQ.ru === 'Привет! Как ты сегодня?');
        check('метаданные ответа сохранены (модель и время)', !!st1.currentQ.meta && st1.currentQ.meta.elapsed === 987, JSON.stringify(st1.currentQ.meta));
        check('история диалога началась', st1.aiHistory.length >= 2);
        check('системный промпт ушёл первым сообщением', /NEXT:/.test(st1.aiHistory[0].content));

        els.convAnswer = mkEl('convAnswer');
        els.convAnswer.value = 'I am agree with you. Yesterday I go to the office.';
        clickConv('#convSubmitBtn');
        check('ответ отправлен — ИИ разбирает', Conversation.getState().last.aiBusy === true);
        await tick(12);
        const st2 = Conversation.getState();
        check('балл от ИИ подставлен (70)', st2.last.score === 70, String(st2.last.score));
        check('замечание ИИ показано', /I agree/.test(st2.last.aiFix), st2.last.aiFix);
        check('следующая реплика ждёт кнопки «Дальше»', st2.nextLine && /Do you like|What did you do/.test(st2.nextLine.bot));
        check('автопроверка тоже нашла ошибки', st2.last.mistakes.length >= 2, String(st2.last.mistakes.length));

        clickConv('#convNextBtn');
        check('после «Дальше» показана реплика ИИ', /What did you do at work/.test(Conversation.getState().currentQ.bot));

        els.convAnswer.value = 'I had meetings and tasks.';
        clickConv('#convSubmitBtn');
        await tick(12);
        check('вторая реплика: балл от ИИ (85)', Conversation.getState().last.score === 85);

        // Досрочно завершаем → должен прийти письменный разбор от ИИ.
        clickConv('#convFinishBtn');
        check('завершение: разбор ИИ готовится', Conversation.getState().aiAnalysisBusy === true);
        await tick(16);
        const st3 = Conversation.getState();
        check('разбор ИИ получен и разобран', st3.aiAnalysis && /ГЛАВНОЕ/.test(st3.aiAnalysis), String(st3.aiAnalysis).slice(0, 60));
        check('разбор отрисован в отчёте', els.convBody.innerHTML.includes('Разбор от ИИ') && els.convBody.innerHTML.includes('ai-analysis'));
        check('локальный разбор тоже на месте', els.convBody.innerHTML.includes('Разбор ошибок'));
        // Последний запрос — разбор; он тоже уходит стримингом (/api/chat/stream).
        const analysisCall = calls.filter((c) => c.url.includes('/api/chat')).pop();
        check('в запрос разбора ушёл транскрипт', analysisCall && /Студент:/.test(analysisCall.body.messages[1].content));
        check('результат разговора сохранён', !!Conversation.loadResults()['workday']);
    }

    console.log('\n=== ИИ падает посреди разговора → откат к сценарию ===');
    {
        const { ctx, els } = makeSandbox({ mode: 'chat-error' });
        const AI = vm.runInContext('AI', ctx);
        const Conversation = vm.runInContext('Conversation', ctx);
        await AI.check();
        const clickConv = (sel) => Conversation.handleClick({ target: { closest: (s) => (s === sel ? {} : null) } });
        Conversation.start('hobbies');
        clickConv('#convBeginBtn');
        await tick(12);
        const st = Conversation.getState();
        check('откат: режим ИИ выключен', st.aiMode === false);
        check('откат: показана честная ошибка', !!st.aiError && /модель недоступна/.test(st.aiError), st.aiError);
        // Откат продолжает беседу сценарным вопросом из пула темы (не opener-ом).
        const hobbies = Conversation.TOPICS.find((t) => t.id === 'hobbies');
        check('откат: продолжает сценарный вопрос из темы',
            !!st.currentQ && hobbies.questions.some((q) => q.bot === st.currentQ.bot), st.currentQ && st.currentQ.bot);
        els.convAnswer = mkEl('convAnswer');
        els.convAnswer.value = 'In my free time I walk with my dog and study Linux.';
        clickConv('#convSubmitBtn');
        check('сценарный режим считает балл по ключевым словам', Conversation.getState().last.score > 0);
    }

    console.log('\n=== Свободная тема без ИИ не показывается ===');
    {
        const { ctx } = makeSandbox({ mode: 'down' });
        const AI = vm.runInContext('AI', ctx);
        const Conversation = vm.runInContext('Conversation', ctx);
        await AI.check();
        const els2 = {};
        // renderList пишет в #convList — проверим содержимое через доступ к DOM-заглушке.
        vm.runInContext('Conversation.renderList()', ctx);
        const listHtml = vm.runInContext('document.getElementById("convList").innerHTML', ctx);
        check('без ИИ свободной темы в списке нет', !/data-conv-open="ai-free"/.test(listHtml));
        check('без ИИ видно подсказку, как включить', /ai_server\.py/.test(listHtml));
    }

    console.log('');
console.log('=== Потоковый сканер (склеенный JSON без переводов строк) ===');
{
    const { ctx: ctxScan } = makeSandbox({});
    const AIscan = vm.runInContext('AI', ctxScan);
    const scan = AIscan.scanJsonObjects;
    const r1 = scan('{"d":"Pri"}{"d":"vet"}{"done":true,"model":"m1","elapsed_ms":42}');
    check('три объекта из одного буфера', r1.objects.length === 3, JSON.stringify(r1.objects));
    check('текст собирается по кускам', r1.objects[0].d === 'Pri' && r1.objects[1].d === 'vet');
    check('финальный объект done с моделью', r1.objects[2].done === true && r1.objects[2].model === 'm1');
    check('буфер пуст после полного разбора', r1.rest === '', JSON.stringify(r1.rest));

    const partial = scan('{"d":"ab"}{"d":"gc');
    check('недописанный объект остаётся в буфере', partial.objects.length === 1 && partial.rest === '{"d":"gc', JSON.stringify(partial));

    const braces = scan('{"d":"a {b} c"}{"done":true}');
    check('скобки внутри строки не ломают разбор', braces.objects[0].d === 'a {b} c' && braces.objects.length === 2, JSON.stringify(braces.objects));

    const quotes = scan('{"d":"say \\"hi\\""}{"done":true}');
    check('экранированные кавычки не сбивают сканер', quotes.objects[0].d === 'say "hi"', JSON.stringify(quotes.objects[0]));

    const sse = scan(': ping\ndata:{"d":"x"}\n{"done":true}');
    check('SSE-служeбные строки и heartbeat пропускаются', sse.objects.some((o) => o.d === 'x') && sse.objects.some((o) => o.done), JSON.stringify(sse.objects));

    const ru = scan('{"d":"Привет, как дела?"}{"done":true,"model":"pool-ai"}');
    check('юникод и кириллица разбираются', ru.objects[0].d === 'Привет, как дела?', JSON.stringify(ru.objects[0]));
}

console.log('');
console.log('=== Русское собеседование: промпты ===');
{
    const { ctx: ctxRu, AI: AIRu } = (function () {
        const { ctx } = makeSandbox({});
        return { ctx, AI: vm.runInContext('AI', ctx) };
    })();
    const sys = AIRu.buildPartnerSystem({ role: 'Ты — SRE', goal: 'тренировать кейсы' }, 'ru', 'junior');
    check('промпт интервью на русском', sys.includes('собеседование') && sys.includes('NEXT:'), sys.slice(0, 120));
    check('требуется конкретика (команды, шаги)', /команд|конкретик|метрики/i.test(sys));
    check('формат из четырёх меток', sys.includes('RU:') && sys.includes('FIX:') && sys.includes('SCORE:'));
    const ana = AIRu.buildAnalysisSystem('ru', 'junior', {});
    check('разбор интервью содержит ВЕРДИКТ', ana.includes('ВЕРДИКТ') && ana.includes('ОШИБКИ'));
    check('разбор запрещает выдумывать ошибки', /не выдумывай/i.test(ana));
    // Английский промпт не поехал.
    const en = AIRu.buildPartnerSystem({ title: 'food' }, 'en', 'B1');
    check('английский партнёр остался английским', en.includes('native English speaker') && !en.includes('тимлид'));
}

console.log('');
console.log('=== Стриминг клиента: склеенный поток без переводов строк ===');
(async () => {
    const { ctx: ctxS } = makeSandbox({});
    const AIs = vm.runInContext('AI', ctxS);
    // Один чанк = сразу несколько объектов (как у живого моста).
    const deltas = [];
    const res = await AIs.chatStream([{ role: 'user', content: 'hi' }], {
        onDelta: (soFar, chunk) => deltas.push(chunk),
    });
    check('стриминг вернул ok', res.ok === true, res.error || '');
    check('текст собран из склеенных объектов', /NEXT:/.test(res.text) && res.text.length > 20, res.text.slice(0, 60));
    check('onDelta вызывался по мере генерации', deltas.length >= 2, `${deltas.length}`);
    check('накопленный текст совпал с финальным', deltas.join('') === res.text, `${deltas.join('').length} vs ${res.text.length}`);
    check('модель из финального объекта', res.model === 'fake/model', String(res.model));

    // Разбор собранного текста работает как обычно.
    const p = AIs.parsePartner(res.text);
    check('собранный текст разбирается в NEXT/RU/FIX/SCORE', !!p.next && p.score !== undefined, JSON.stringify(p).slice(0, 80));

    console.log(`\nИТОГО: ${pass} passed, ${fail} failed`);
    process.exit(fail ? 1 : 0);
})();

})();
