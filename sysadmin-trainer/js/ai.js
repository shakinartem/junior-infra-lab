// ИИ-собеседник для курсов: настоящая модель через локальный мост.
//
// Архитектура: страница статическая и не имеет права держать API-ключ. Поэтому
// рядом с тренажёром запускается локальный мост `ai_server.py` (127.0.0.1:8891),
// который сам ходит в локальный шлюз моделей (127.0.0.1:8082, тот же, что у пула
// ZCode). Модуль умеет:
//   • проверить доступность моста (`check()`),
//   • спросить модель (`chat(messages)`) — с таймаутом и честной ошибкой,
//   • разобрать ответ собеседника в строгом формате NEXT/RU/FIX/SCORE,
//   • собрать системные промпты для партнёра по разговору и для разбора ошибок.
//
// Формат ответа модели (её просят строго следовать меткам):
//   NEXT: <реплика собеседника на изучаемом языке>
//   RU:   <перевод на русский>
//   FIX:  <короткое исправление ошибок пользователя по-русски, или ->
//   SCORE: <0-100>
// Если модель сломала формат — парсер аккуратно достаёт то, что может.

const AI = (() => {
    const BASE = 'http://127.0.0.1:8891';
    const HEALTH_TIMEOUT = 8000;
    const CHAT_TIMEOUT = 170000; // веб-аккаунты шлюза иногда думают долго

    let state = { checked: false, ok: false, model: null, models: [], tiers: [], default: null, total: 0, error: null };
    let pendingCheck = null;

    function fetchWithTimeout(url, opts, timeout) {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), timeout);
        return fetch(url, { ...(opts || {}), signal: ctrl.signal }).finally(() => clearTimeout(timer));
    }

    // Проверить доступность моста (результат кэшируется; force — перепроверить).
    function check(force) {
        if (state.checked && !force) return Promise.resolve(state);
        if (pendingCheck && !force) return pendingCheck;
        pendingCheck = fetchWithTimeout(BASE + '/api/health', {}, HEALTH_TIMEOUT)
            .then((r) => r.json())
            .then((d) => {
                state = {
                    checked: true,
                    ok: !!d.ok,
                    model: d.model || null,
                    fallbacks: d.fallbacks || [],
                    channel: d.channel || null, // состояние собственного API-канала
                    models: [],
                    error: d.ok ? null : (d.error || 'мост ответил, но шлюз недоступен'),
                };
                if (state.ok) {
                    return fetchWithTimeout(BASE + '/api/models', {}, HEALTH_TIMEOUT)
                        .then((r) => r.json())
                        .then((m) => {
                            state.models = m.models || [];
                            state.tiers = m.tiers || [];
                            state.default = m.default || null;
                            state.total = m.total || state.models.length;
                            return state;
                        })
                        .catch(() => state);
                }
                return state;
            })
            .catch((e) => {
                state = {
                    checked: true,
                    ok: false,
                    model: null,
                    models: [],
                    error: 'мост не запущен (' + (e && e.name === 'AbortError' ? 'таймаут' : 'нет соединения') + ')',
                };
                return state;
            })
            .finally(() => { pendingCheck = null; });
        return pendingCheck;
    }

    function status() { return state; }

    // Спросить модель. messages — как в OpenAI: [{role: 'system'|'user'|'assistant', content}].
    // Возвращает { ok, text, error, model, elapsed }.
    function chat(messages, opts) {
        opts = opts || {};
        const body = { messages, model: opts.model || state.model || undefined, max_tokens: opts.maxTokens || 700 };
        return fetchWithTimeout(BASE + '/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        }, opts.timeout || CHAT_TIMEOUT)
            .then((r) => r.json())
            .then((d) => (d.ok
                ? { ok: true, text: d.text || '', model: d.model, elapsed: d.elapsed_ms }
                : { ok: false, error: d.error || 'ошибка модели', attempts: d.attempts }))
            .catch((e) => ({ ok: false, error: (e && e.name === 'AbortError') ? 'модель не ответила за 170 секунд' : 'мост недоступен' }));
    }

    // Разбор потока моста: он отдаёт СКЛЕЕННЫЕ JSON-объекты без переводов строк
    // ({"d":"..."}{"d":"..."}{"done":true,...}). Раньше парсер читал поток по строкам
    // и не находил ни одного объекта — стриминг «не работал», и каждый ход разговора
    // делал ДВА запроса к модели (поток + обычный), удваивая задержку.
    // Здесь — честный инкрементальный сканер: дочитываем объект по балансу скобок.
    function scanJsonObjects(buf) {
        const objects = [];
        let start = 0;
        const n = buf.length;
        while (start < n) {
            const ch = buf[start];
            if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') { start++; continue; }
            if (ch === ':') { // SSE-heartbeat вида ": ping" — до конца строки
                const nl = buf.indexOf('\n', start);
                if (nl < 0) break;
                start = nl + 1;
                continue;
            }
            if (buf.substr(start, 5) === 'data:') { start += 5; continue; }
            if (buf.startsWith('[DONE]', start)) { objects.push({ done: true }); start = n; break; }
            if (ch !== '{') { // мусор — пропускаем до конца строки
                const nl = buf.indexOf('\n', start);
                if (nl < 0) break;
                start = nl + 1;
                continue;
            }
            let depth = 0;
            let inStr = false;
            let esc = false;
            let end = -1;
            for (let i = start; i < n; i++) {
                const c = buf[i];
                if (inStr) {
                    if (esc) esc = false;
                    else if (c === '\\') esc = true;
                    else if (c === '"') inStr = false;
                    continue;
                }
                if (c === '"') inStr = true;
                else if (c === '{') depth++;
                else if (c === '}') { depth--; if (depth === 0) { end = i; break; } }
            }
            if (end < 0) break; // объект ещё не дочитан — ждём следующие байты
            try { objects.push(JSON.parse(buf.slice(start, end + 1))); } catch { /* битый объект — мимо */ }
            start = end + 1;
        }
        return { objects, rest: buf.slice(start) };
    }

    // Стриминг: текст приходит кусками, onDelta(textSoFar, chunk) вызывается по мере генерации.
    // Так собеседник «печатает» на глазах, а не молчит минуту. При любой проблеме
    // возвращаем ok:false — вызывающий код откатится на обычный chat().
    function chatStream(messages, opts) {
        opts = opts || {};
        const body = { messages, model: opts.model || state.model || undefined, max_tokens: opts.maxTokens || 500 };
        return fetch(BASE + '/api/chat/stream', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        })
            .then(async (r) => {
                if (!r.ok) {
                    const d = await r.json().catch(() => ({}));
                    return { ok: false, error: d.error || ('HTTP ' + r.status) };
                }
                if (!r.body || typeof r.body.getReader !== 'function') {
                    return { ok: false, error: 'поток недоступен в этом браузере' };
                }
                const reader = r.body.getReader();
                const decoder = new TextDecoder();
                let buf = '';
                let text = '';
                let meta = null;
                const drain = (isFinal) => {
                    const scanned = scanJsonObjects(buf);
                    buf = scanned.rest;
                    scanned.objects.forEach((obj) => {
                        if (!obj || typeof obj !== 'object') return;
                        if (typeof obj.d === 'string' && obj.d) {
                            text += obj.d;
                            if (opts.onDelta) opts.onDelta(text, obj.d);
                        } else if (obj.done) {
                            meta = obj;
                        } else if (obj.error && !isFinal) {
                            meta = obj;
                        }
                    });
                };
                for (;;) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    buf += decoder.decode(value, { stream: true });
                    drain(false);
                }
                buf += decoder.decode();
                drain(true);
                if (meta && meta.error && !text) return { ok: false, error: String(meta.error) };
                if (!text) return { ok: false, error: 'модель вернула пустой ответ' };
                return { ok: true, text, model: (meta && meta.model) || null, requested: meta && meta.requested, elapsed: meta && meta.elapsed_ms };
            })
            .catch(() => ({ ok: false, error: 'мост недоступен' }));
    }

    // ---------- Разбор ответа модели (чистые функции) ----------

    // Достать строку метки: ищем "LABEL:" в любой позиции (модель иногда добавляет
    // markdown-обёртки или меняет порядок строк).
    function pickLabel(text, label) {
        const re = new RegExp('(?:^|\\n)\\s*(?:\\*\\*)?' + label + '\\s*:(?:\\*\\*)?\\s*([\\s\\S]*?)(?=\\n\\s*(?:\\*\\*)?(?:NEXT|RU|FIX|SCORE)\\s*:|$)', 'i');
        const m = String(text || '').match(re);
        return m ? m[1].trim().replace(/^\*+|\*+$/g, '').trim() : null;
    }

    // Разобрать ответ партнёра. Всегда возвращает строку next (fallback — весь текст).
    function parsePartner(text) {
        const raw = String(text || '').trim();
        const next = pickLabel(raw, 'NEXT') || raw.replace(/^\s*(?:NEXT|RU|FIX|SCORE)\s*:.*$/gmi, '').trim() || raw;
        const ru = pickLabel(raw, 'RU') || '';
        const fixRaw = pickLabel(raw, 'FIX') || '';
        const fix = /^(-|—|–|нет|none|да\s*-\s*)$/i.test(fixRaw.trim()) ? '' : fixRaw.trim();
        const scoreRaw = pickLabel(raw, 'SCORE') || '';
        const scoreNum = parseInt(scoreRaw.replace(/[^\d]/g, ''), 10);
        const score = Number.isFinite(scoreNum) ? Math.max(0, Math.min(100, scoreNum)) : null;
        return { next, ru, fix, score, raw };
    }

    // Разбор от ИИ в конце разговора: вернуть текст «как есть» (он по-русски, со
    // списками). Нормализуем только markdown-звёздочки в маркеры списка.
    function parseAnalysis(text) {
        return String(text || '')
            .replace(/\*\*(.+?)\*\*/g, '$1')
            .replace(/^\s*[-*]\s+/gm, '• ')
            .trim();
    }

    // ---------- Системные промпты (чистые функции) ----------

    // Партнёр по разговору на тему. Уровень влияет на длину и сложность речи.
    function buildPartnerSystem(topic, lang, level) {
        const langName = lang === 'eo' ? 'Esperanto' : (lang === 'ru' ? 'Russian' : 'English');
        // Русское собеседование: это не урок языка, а тренировка ответа на интервью.
        if (lang === 'ru') {
            const role = topic && topic.role
                ? topic.role
                : 'Ты — тимлид команды эксплуатации, проводишь собеседование на Junior Linux/SysAdmin (потом DevOps).';
            return [
                role,
                'Ведёшь собеседование на РУССКОМ языке. Кандидат — студент ИБ из Саратова, уровень junior.',
                topic && topic.goal ? 'Цель кандидата: ' + topic.goal : '',
                'Правила:',
                '- Задавай ОДИН вопрос за раз, коротко (1–2 предложения), и жди ответа. Не перескакивай на следующий, пока не получил ответ.',
                '- Начинай с простого, потом усложняй: симптом → гипотезы → команды → первопричина → исправление → верификация → профилактика.',
                '- Держи realistic-тон живого интервью: уточняй («а почему именно так?», «что бы проверил первым?»), иногда мягко сомневайся, требуй конкретики (команды, файлы, метрики), а не общих слов.',
                '- Не подсказывай ответ и не оценивай по-учительски в самой реплике; разбор — только в FIX.',
                '- Не выдумывай имя кандидата. Не упоминай, что ты ИИ.',
                '- Отвечай ТОЛЬКО на русском, без markdown.',
                'Формат ответа — ровно четыре строки:',
                'NEXT: <твоя реплика: реакция на ответ кандидата + один уточняющий или следующий вопрос>',
                'RU: -',
                'FIX: <по-русски: что в ответе кандидата слабо как на собеседовании — нет конкретики/команд, неверная причина, пропущен шаг проверки, слишком общо; если ответил хорошо — просто ->',
                'SCORE: <целое 0-100: насколько силен ответ с точки зрения junior-интервью (конкретика, последовательность, понимание)>',
                'Если это первое сообщение — поздоровайся, назови формат (техническое интервью, ~10 минут) и задай первый вопрос; FIX поставь -, SCORE поставь -.',
            ].filter(Boolean).join('\n');
        }
        const topicLine = topic && topic.__free
            ? 'You lead a free conversation and can choose any everyday topic yourself.'
            : `The conversation topic is: "${topic ? topic.title : 'free talk'}". ${topic && topic.goal ? 'The learner wants to practise: ' + topic.goal : ''}`;
        const vocab = topic && topic.vocab && topic.vocab.length
            ? 'These words belong to the topic. Use each of them naturally in YOUR OWN replies during the conversation, and gently invite the student to use them too: '
              + topic.vocab.map((v) => v.en).join(', ') + '.'
            : '';
        return [
            `You are a friendly native ${langName} speaker chatting with a Russian IT student, like two people talking over coffee.`,
            `The student's level is ${level || 'A2'}. Keep ${langName} simple but SPOKEN, not textbook: everyday words, contractions (I'm, it's, gonna, wanna, kinda), short reactions (oh nice, right, hmm, got it).`,
            'Sound like a real casual human: natural rhythm, small interjections, no academic or formal wording (avoid: "furthermore", "regarding", "it is necessary to", "one should consider").',
            topicLine,
            vocab,
            'Rules:',
            '- Always stay in character as a conversation partner; never mention that you are an AI language model.',
            '- Do not invent a name for the student. If the name is unknown, greet without any name.',
            `- Reply ONLY in ${langName}, one or two short sentences (this reply is read aloud by TTS), and always end with exactly one question to keep the conversation going.`,
            '- Be warm and curious; react to what the student said before asking.',
            '- Correct the student only in the FIX field, never inside NEXT.',
            '- FIX is only for real mistakes: wrong word, wrong/missing verb, broken meaning, or grammar that a native speaker would notice. Casual spoken forms, contractions, fillers (um, well, like), short answers, informal word order and simple vocabulary are NORMAL in spoken language — do NOT report them. If the phrase only sounds informal, set FIX to -.', 
            'Respond in this exact format, on four lines, no markdown:',
            'NEXT: <your reply in ' + langName + ', 1-2 sentences, ending with one question>',
            'RU: <точный перевод строки NEXT на русский>',
            'FIX: <краткий разбор по-русски: только реальные ошибки — что неверно и как правильно; разговорные/неформальные формы ошибкой не считай; если всё ок — просто ->',
            'SCORE: <целое 0-100: насколько понятно студент выразил мысль на ' + langName + '; живая разговорная речь — это плюс, не снижай балл за неформальность>',
            'If this is the very first message, greet the student, introduce the topic with one short line and ask your first question; set FIX to - and SCORE to -.',
        ].join('\n');
    }

    // Разбор всего разговора после завершения. topic нужен, чтобы проверить,
    // использовал ли студент лексику темы.
    function buildAnalysisSystem(lang, level, topic) {
        const langName = lang === 'eo' ? 'Esperanto' : (lang === 'ru' ? 'русский' : 'English');
        if (lang === 'ru') {
            return [
                'Ты — опытный тимлид эксплуатации, проводишь мок-собеседование на Junior Linux/SysAdmin → DevOps.',
                'Ниже — транскрипт интервью кандидата. Разбор — на русском, по-взрослому, как если бы он реально ходил на это собеседование.',
                'Структура ответа (ровно эти разделы, кратко, без вступлений):',
                'ГЛАВНОЕ: 2–3 предложения — как прошло интервью, где кандидат силён.',
                'ОШИБКИ: 3–6 пунктов «сказал → стоило сказать» — почему это минус на интервью (одна строка на пункт). Только по сути: неверная первопричина, нет команд/метрик, пропущен шаг верификации, вода вместо конкретики.',
                'ФРАЗЫ: 3–5 формулировок, которые звучат сильно на junior-интервью (готовые обороты с командами и шагами).',
                'СОВЕТ: один конкретный совет к следующему собеседованию.',
                'ВЕРДИКТ: одна строка — «прошёл бы / на доработке / не прошёл» и почему.',
                'Не выдумывай ошибок, которых не было. Не придирайся к разговорному стилю — важна суть и последовательность.',
            ].join('\n');
        }
        const vocab = topic && topic.vocab && topic.vocab.length
            ? 'ЛЕКСИКА ТЕМЫ (отметь в разборе, какие слова студент НЕ использовал и предложи, как их вписать): '
              + topic.vocab.map((v) => v.en).join(', ') + '.\n'
            : '';
        return [
            'Ты — опытный преподаватель ' + langName + ' для русскоязычного студента IT-специальности (уровень ' + (level || 'A2') + ').',
            'Ниже — транскрипт разговора студента с собеседником. Сделай разбор на РУССКОМ языке.',
            vocab,
            'Стиль разговора — живой и неформальный. Разговорные допущения (сокращения, сленг, фразы вроде gonna / wanna / yeah, вставные словечки, короткие ответы) — это НОРМА, а не ошибки.',
            'Структура ответа (ровно эти разделы, кратко, по делу, без вступлений):',
            'ГЛАВНОЕ: 2-3 предложения — как прошёл разговор, что получается хорошо.',
            'ОШИБКИ: список из 3-6 пунктов. Каждый пункт в формате: «как сказал» → «как правильно» — почему (одна строка). Только реальные ошибки: неверное слово, пропущенный глагол, сломанный смысл, грубая грамматика. Если форма лишь разговорная — помечай её «(разг., необязательно)» и пиши только если так будет понятнее. Если ошибок меньше — перечисли реальные.',             `ФРАЗЫ: 3 полезные фразы на ${langName} по теме разговора, которые стоит запомнить (фраза = перевод).`,
            'СОВЕТ: один конкретный совет на следующий разговор.',
            'Не выдумывай ошибки, которых не было: если студент сказал верно — так и напиши.',
            'Не придирайся к разговорной речи: цель — чтобы студент свободно говорил, а не писал сочинение.',
        ].filter(Boolean).join('\n');
    }

    return {
        check, status, chat, chatStream, scanJsonObjects,
        parsePartner, parseAnalysis, buildPartnerSystem, buildAnalysisSystem,
        BASE,
        isReady: () => state.ok,
        tiers: () => state.tiers || [],
    };
})();
