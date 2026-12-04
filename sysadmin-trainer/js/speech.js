// Модуль озвучки: TTS через Web Speech API (браузерная, без интернета и ключей).
// Используется для аудирования на английском и прослушивания теории на русском.
//
// Ключевые проблемы, которые решает этот модуль:
// 1. Голоса в браузере появляются асинхронно — ждём событие voiceschanged.
// 2. Если английского голоса в системе нет (частая ситуация на Windows с русской
//    локалью), фраза молча не воспроизводится. Тогда используем русский голос,
//    читающий английский текст — с акцентом, но слышно и понятно для тренировки.
// 3. Chrome/Edge иногда «зависают» после stop() — даём синтезу очнуться и повторяем.

const Speech = (() => {
    let synth = null;
    let rate = 0.95;
    let voicesReady = false;
    let voicesWaiters = [];
    let enVoice = null;
    let ruVoice = null;
    let usingFallbackEn = false;
    let speaking = false;
    // Статус последней попытки озвучки: стартовала ли реально, чем закончилась.
    // Нужен UI-подсказке «озвучка не началась — нажми ▶ или выбери другой голос».
    let lastStatus = { at: 0, started: false, ended: false, error: null, text: '' };

    function init() {
        try {
            synth = window.speechSynthesis || null;
        } catch { synth = null; }
        if (!synth) return;
        pickVoices();
        // Голоса грузятся асинхронно: слушаем событие и дополнительно проверяем таймером.
        try { synth.addEventListener('voiceschanged', pickVoices); } catch { /* старые браузеры */ }
        let tries = 0;
        const timer = setInterval(() => {
            tries++;
            pickVoices();
            if (voicesReady || tries > 20) clearInterval(timer);
        }, 250);
    }

    // Нейронные голоса Microsoft «Online (Natural)» — самые живые: доступны в Microsoft Edge
    // (и в новых Chrome при включённом online-TTS). Приоритет всегда у них.
    const NATURAL_RE = /(online|natural|neural)/i;
    const EN_BEST = /aria|jenny|guy|ana|christopher|eric|michelle|roger|steffan|emma|brian|ava|andrew|libby|sonia/i;
    const RU_BEST = /svetlana|dmitry|dariya|irina|natural/i;

    function pickVoices() {
        if (!synth) return;
        const voices = synth.getVoices();
        if (!voices.length) return;

        // Английский: сначала нейронный Microsoft (Online Natural), затем лучшие локальные
        // (Google/Aria/Zira/Samantha/Siri), затем любой en-US → en-GB → любой en.
        const preferEn = voices.find((v) => /^en/i.test(v.lang) && NATURAL_RE.test(v.name) && EN_BEST.test(v.name))
            || voices.find((v) => /^en/i.test(v.lang) && NATURAL_RE.test(v.name))
            || voices.find((v) => /^en[-_]US/i.test(v.lang) && /google|aria|jenny|zira|samantha|siri|guy/i.test(v.name))
            || voices.find((v) => /^en[-_]US/i.test(v.lang))
            || voices.find((v) => /^en[-_]GB/i.test(v.lang))
            || voices.find((v) => /^en/i.test(v.lang));

        // Русский: тот же принцип — нейронные Microsoft (Svetlana/Dmitry Online), потом локальные.
        const preferRu = voices.find((v) => /^ru/i.test(v.lang) && NATURAL_RE.test(v.name) && RU_BEST.test(v.name))
            || voices.find((v) => /^ru/i.test(v.lang) && NATURAL_RE.test(v.name))
            || voices.find((v) => /^ru[-_]RU/i.test(v.lang) && /dariya|svetlana|irina|natural|google/i.test(v.name))
            || voices.find((v) => /^ru[-_]RU/i.test(v.lang))
            || voices.find((v) => /^ru/i.test(v.lang));

        enVoice = preferEn || null;
        ruVoice = preferRu || null;
        usingFallbackEn = !preferEn && !!preferRu; // английского нет — читаем русским голосом

        voicesReady = true;
        voicesWaiters.forEach((cb) => cb());
        voicesWaiters = [];
    }

    // Тип голоса: 'natural' (нейронный Microsoft Online/Neural), 'local' (локальный SAPI),
    // 'none' — голоса нет.
    function voiceKindOf(voice) {
        if (!voice) return 'none';
        return NATURAL_RE.test(voice.name) ? 'natural' : 'local';
    }

    // Сводка качества голосов для интерфейса: подсказывает, что в Edge звук живее.
    function voiceQuality() {
        const en = voiceKindOf(enVoice);
        const ru = voiceKindOf(ruVoice);
        return {
            en, ru,
            enName: enVoice ? enVoice.name : null,
            ruName: ruVoice ? ruVoice.name : null,
            // Нет нейронного голоса → стоит предложить Edge (там голоса «Online (Natural)»).
            suggestEdge: (en === 'local' || (en === 'none' && ru === 'local')),
        };
    }

    // ---------- Подготовка текста к озвучке ----------

    // Символы и сокращения, которые синтез читает невнятно или пропускает.
    const SPEECH_SUBSTITUTIONS = [
        [/→/g, ', затем '],
        [/->/g, ', затем '],
        [/≠/g, ', не равно, '],
        [/≤/g, ', меньше или равно, '],
        [/≥/g, ', больше или равно, '],
        [/×/g, ' на '],
        [/↑/g, ' вверх '],
        [/↓/g, ' вниз '],
        [/•/g, ', '],
        [/·/g, ', '],
        [/…/g, '... '],
        [/~/g, ' тильда '],
        [/≈/g, ', примерно, '],
        [/\bт\.е\./gi, 'то есть'],
        [/\bт\.д\./gi, 'так далее'],
        [/\bт\.п\./gi, 'тому подобное'],
        [/%/g, ' процентов '],
        [/\be\.g\./gi, 'например'],
        [/\bi\.e\./gi, 'то есть'],
    ];

    // Подготовить HTML теории к чтению: убрать теги, заменить символы.
    // readCommands=false — вырезать содержимое <code> (команды), чтобы не слушать «systemctl дефис дефис»
    function prepareTheory(html, readCommands) {
        let text = String(html || '');
        // Блоки <code>...</code>:
        // - readCommands=true  → читаем всё как есть;
        // - readCommands=false → односложные вставки (pwd, /var/log, student) читаем
        //   как есть — иначе речь теряет смысл; длинные команды с флагами вырезаем,
        //   чтобы не слушать «дефис дефис» и не собирать «командой команда».
        text = text.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, (_, inner) => {
            const clean = String(inner).trim();
            if (readCommands) return ' ' + clean + ' ';
            const singleWord = !/\s/.test(clean) && clean.length <= 24;
            return singleWord ? ' ' + clean + ' ' : ' ';
        });
        // Прочие теги → пауза.
        text = text.replace(/<\/p>/gi, '. ').replace(/<br\s*\/?>/gi, '. ');
        text = text.replace(/<[^>]+>/g, ' ');
        // HTML-сущности.
        text = text.replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&amp;/g, '&')
            .replace(/&lt;/g, ' меньше ').replace(/&gt;/g, ' больше ').replace(/&#[0-9]+;/g, ' ');
        // Замены символов и сокращений.
        SPEECH_SUBSTITUTIONS.forEach(([re, to]) => { text = text.replace(re, to); });
        // Многоточие из точек-подряд и лишние пробелы.
        text = text.replace(/\.{2,}/g, '. ');
        text = text.replace(/\s{2,}/g, ' ').trim();
        return text;
    }

    // Разбить длинный текст на фрагменты по границам предложений.
    // Chrome обрезает длинные utterances (примерно после 15 секунд речи) —
    // поэтому читаем по предложениям, а не одной простыней.
    function splitForSpeech(text, maxLen) {
        const limit = maxLen || 160;
        const sentences = text
            .split(/(?<=[.!?])\s+/)
            .map((s) => s.trim())
            .filter(Boolean);
        const chunks = [];
        let cur = '';
        for (const s of sentences) {
            if ((cur + ' ' + s).trim().length <= limit) {
                cur = (cur + ' ' + s).trim();
            } else {
                if (cur) chunks.push(cur);
                // Очень длинное предложение режем по запятым, затем жёстко.
                if (s.length > limit) {
                    const parts = s.split(/,\s*/);
                    let acc = '';
                    for (const p of parts) {
                        if ((acc + ', ' + p).length <= limit) acc = (acc ? acc + ', ' : '') + p;
                        else {
                            if (acc) chunks.push(acc);
                            if (p.length > limit) {
                                for (let i = 0; i < p.length; i += limit) chunks.push(p.slice(i, i + limit));
                                acc = '';
                            } else acc = p;
                        }
                    }
                    if (acc) chunks.push(acc);
                } else {
                    cur = s;
                }
            }
        }
        if (cur) chunks.push(cur);
        return chunks.length ? chunks : [text];
    }

    // Голосовое состояние для UI.
    function voiceInfo() {
        return {
            en: enVoice ? enVoice.name : null,
            ru: ruVoice ? ruVoice.name : null,
            fallback: usingFallbackEn,
        };
    }

    // Сохранить/прочитать выбранную скорость.
    function saveRate(r) {
        rate = r;
        try { localStorage.setItem('sysadmin-trainer-rate', String(r)); } catch { /* ignore */ }
    }

    function loadRate() {
        try {
            const saved = parseFloat(localStorage.getItem('sysadmin-trainer-rate'));
            if (!isNaN(saved) && saved >= 0.5 && saved <= 1.5) rate = saved;
        } catch { /* ignore */ }
        return rate;
    }

    // Системный голос отсутствует, но текст можно озвучить кодом: укажем UI.
    function hasAnyVoice() {
        return !!(enVoice || ruVoice);
    }

    // Выполнить callback, когда голоса загрузились (или сразу, если уже).
    function onVoicesReady(cb) {
        if (voicesReady) { cb(); return; }
        voicesWaiters.push(cb);
        // Страховка: если событие так и не пришло, через секунду всё равно вызываем.
        setTimeout(() => {
            if (!voicesReady) {
                pickVoices();
                if (!voicesReady) {
                    voicesReady = true;
                    const waiters = voicesWaiters;
                    voicesWaiters = [];
                    waiters.forEach((w) => w());
                }
            }
        }, 1000);
    }

    function isSupported() {
        return !!synth;
    }

    // Есть ли настоящий английский голос (а не русский запасной вариант).
    function hasEnglishVoice() {
        return !!enVoice;
    }

    function isFallback() {
        return usingFallbackEn;
    }

    // Список голосов нужного языка — для выпадающего списка в UI.
    function listVoices(langPrefix) {
        if (!synth) return [];
        return synth.getVoices().filter((v) => new RegExp('^' + langPrefix, 'i').test(v.lang));
    }

    // Пользователь может вручную выбрать голос (сохранён в localStorage).
    function setVoiceByName(name, lang) {
        const pool = synth ? synth.getVoices() : [];
        const found = pool.find((v) => v.name === name);
        if (!found) return;
        if (lang === 'en') enVoice = found;
        else ruVoice = found;
        try { localStorage.setItem('sysadmin-trainer-voice-' + lang, name); } catch { /* ignore */ }
    }

    function restoreSavedVoices() {
        if (!synth) return;
        try {
            const savedEn = localStorage.getItem('sysadmin-trainer-voice-en');
            const savedRu = localStorage.getItem('sysadmin-trainer-voice-ru');
            const pool = synth.getVoices();
            if (savedEn) { const v = pool.find((x) => x.name === savedEn); if (v) enVoice = v; }
            if (savedRu) { const v = pool.find((x) => x.name === savedRu); if (v) ruVoice = v; }
        } catch { /* ignore */ }
    }

    // Озвучить текст. lang: 'en' | 'ru'.
    // opts.rate — скорость этого вызова; opts.chunk=true — разбивать длинный текст
    // на предложения и читать последовательно (иначе Chrome обрезает длинные фразы).
    function speak(text, lang, opts) {
        if (!synth) {
            if (opts && typeof opts.onDone === 'function') { try { opts.onDone(); } catch (e) { /* ignore */ } }
            return false;
        }
        const isEn = lang === 'en';
        const useRate = (opts && opts.rate) ? opts.rate : rate;
        const doneCb = opts && opts.onDone;

        const doSpeak = () => {
            stop();
            const queue = (opts && opts.chunk) ? splitForSpeech(text) : [text];
            // Известная проблема Chrome: speak() сразу после cancel() может молча не сработать.
            // Небольшая пауза и resume() перед стартом делают воспроизведение стабильным.
            setTimeout(() => {
                speaking = true;
                try { synth.resume(); } catch { /* ignore */ }

                const finishAll = () => {
                    speaking = false;
                    if (typeof doneCb === 'function') { try { doneCb(); } catch (e) { /* ignore */ } }
                };
                const speakOne = (i) => {
                    if (i >= queue.length) { finishAll(); return; }
                    const u = new SpeechSynthesisUtterance(queue[i]);
                    u.lang = isEn ? 'en-US' : 'ru-RU';
                    u.rate = useRate;
                    u.pitch = 1;

                    if (isEn) {
                        if (enVoice) u.voice = enVoice;
                        else if (ruVoice) u.voice = ruVoice; // запасной вариант: русский голос прочитает английский
                    } else if (ruVoice) {
                        u.voice = ruVoice;
                    }

                    if (i === 0) lastStatus = { at: Date.now(), started: false, ended: false, error: null, text: String(text || '').slice(0, 80) };
                    u.onstart = () => { if (i === 0) lastStatus.started = true; };
                    u.onend = () => { if (i === 0) lastStatus.ended = true; speakOne(i + 1); };
                    u.onerror = (ev) => {
                        if (i === 0) lastStatus.error = String((ev && (ev.error || ev.type)) || 'error');
                        finishAll();
                    };
                    synth.speak(u);
                };
                speakOne(0);
            }, 60);
        };

        // Ждём голоса: без этого первый клик часто уходит в тишину.
        onVoicesReady(() => {
            pickVoices();
            restoreSavedVoices();
            doSpeak();
        });
        return true;
    }

    function stop() {
        if (synth) {
            try { synth.cancel(); } catch { /* ignore */ }
            speaking = false;
        }
    }

    function setRate(r) {
        rate = r;
        try { localStorage.setItem('sysadmin-trainer-rate', String(r)); } catch { /* ignore */ }
    }

    function getRate() {
        try {
            const saved = parseFloat(localStorage.getItem('sysadmin-trainer-rate'));
            if (!isNaN(saved) && saved >= 0.5 && saved <= 1.5) rate = saved;
        } catch { /* ignore */ }
        return rate;
    }

    function isSpeaking() { return speaking; }

    // Диагностика для UI: что за голоса найдены и работает ли вообще.
    function diagnose() {
        if (!synth) {
            return { ok: false, message: 'Браузер не поддерживает синтез речи (Web Speech API).' };
        }
        const voices = synth.getVoices();
        if (!voices.length) {
            return { ok: false, message: 'Голоса ещё загружаются — попробуй ещё раз через секунду.' };
        }
        const ru = ruVoice ? ruVoice.name : 'нет';
        const en = enVoice ? enVoice.name : 'нет';
        const q = voiceQuality();
        const edgeHint = q.suggestEdge
            ? ' Чтобы голос звучал живее — как диктор, а не робот — открой тренажёр в Microsoft Edge: там доступны нейронные голоса «Microsoft … Online (Natural)», и тренажёр выберет их автоматически.'
            : '';
        return {
            ok: true,
            hasEnglish: !!enVoice,
            hasRussian: !!ruVoice,
            fallback: usingFallbackEn,
            quality: q,
            message: (enVoice
                ? `EN: ${en} (${q.en === 'natural' ? 'нейронный' : 'локальный'}) · RU: ${ru} (${q.ru === 'natural' ? 'нейронный' : 'локальный'})`
                : `Английского голоса в системе нет. Английские фразы будет читать русский голос (${ru}) — с акцентом. Чтобы получить настоящий английский голос: Параметры Windows → Время и язык → Речь → Добавить голоса → English (United States), затем перезапусти браузер.`) + edgeHint
        };
    }

    return {
        init, isSupported, speak, stop,
        getLastStatus: () => lastStatus,
        setRate, getRate,
        listVoices, setVoiceByName, restoreSavedVoices,
        hasEnglishVoice, isFallback, hasAnyVoice, voiceInfo,
        diagnose, isSpeaking, onVoicesReady,
        prepareTheory, splitForSpeech,
        voiceQuality, voiceKindOf,
    };
})();
