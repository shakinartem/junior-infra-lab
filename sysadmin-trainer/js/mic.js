// Модуль микрофона: распознавание речи (Web Speech API) и оценка произношения.
// Используется для тренировки говорения: пользователь повторяет фразу вслух,
// модуль сравнивает распознанный текст с эталоном и выставляет балл.
//
// Важно: распознавание речи в Chrome/Edge требует интернета (звук обрабатывается
// сервисом браузера). Web Speech API для распознавания — единственный бесплатный
// способ проверки произношения из браузера без своих серверов.

const Mic = (() => {
    let recognition = null;
    let listening = false;
    let onResultCb = null;
    let onEndCb = null;
    let onErrorCb = null;

    function getRecognitionClass() {
        return window.SpeechRecognition || window.webkitSpeechRecognition || null;
    }

    function isSupported() {
        return !!getRecognitionClass();
    }

    // Нормализация текста: нижний регистр, без пунктуации, схлопнутые пробелы.
    function normalize(text) {
        return String(text || '')
            .toLowerCase()
            .replace(/[^a-z0-9а-яё\s]/gi, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    // Расстояние Левенштейна — для «похожести» распознанного текста на эталон.
    function levenshtein(a, b) {
        const m = a.length;
        const n = b.length;
        if (!m) return n;
        if (!n) return m;
        const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
        for (let i = 0; i <= m; i++) dp[i][0] = i;
        for (let j = 0; j <= n; j++) dp[0][j] = j;
        for (let i = 1; i <= m; i++) {
            for (let j = 1; j <= n; j++) {
                const cost = a[i - 1] === b[j - 1] ? 0 : 1;
                dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
            }
        }
        return dp[m][n];
    }

    // Оценка произношения: 0–100 по схожести нормализованных строк.
    function scorePronunciation(expected, recognized) {
        const a = normalize(expected);
        const b = normalize(recognized);
        if (!b) return 0;
        const dist = levenshtein(a, b);
        const ratio = 1 - dist / Math.max(a.length, b.length);
        return Math.max(0, Math.min(100, Math.round(ratio * 100)));
    }

    // Оценка ответа по ключевым словам (для собеседования).
    // keywords: массив слов; каждое найденное даёт долю от общих баллов.
    // Возвращает { score, found: [], missed: [] }.
    function scoreKeywords(keywords, recognized) {
        const b = normalize(recognized);
        const words = b.split(' ').filter(Boolean);
        const found = [];
        const missed = [];
        for (const kw of keywords) {
            const k = normalize(kw);
            // Совпадение по вхождению подстроки (морфология) или по расстоянию ≤ 2.
            const hit = b.includes(k) || words.some((w) => levenshtein(w, k) <= 2 && k.length > 3)
                || words.some((w) => w.startsWith(k.slice(0, Math.max(4, k.length - 3))) && k.length >= 5);
            if (hit) found.push(kw);
            else missed.push(kw);
        }
        const score = keywords.length ? Math.round((found.length / keywords.length) * 100) : 100;
        return { score, found, missed };
    }

    // Список вопросов для устного экзамена — соберём из фраз и сценариев.
    // Каждый вопрос: тема, вопрос на английском, ожидаемые ключевые слова, эталонный ответ.
    const EXAM_QUESTIONS = [
        {
            topic: 'Troubleshooting',
            question: 'A service is not running. How do you start investigating?',
            keywords: ['logs', 'status', 'systemctl', 'journalctl', 'service'],
            answer: 'I check the service status with systemctl, then read the logs with journalctl to find the root cause.'
        },
        {
            topic: 'Docker',
            question: 'A container keeps restarting. What do you check first?',
            keywords: ['logs', 'restart', 'exit', 'inspect', 'docker'],
            answer: 'I check the container logs and inspect the exit code to understand why it restarts.'
        },
        {
            topic: 'Disk',
            question: 'The disk is almost full. How do you find what is using the space?',
            keywords: ['df', 'du', 'disk', 'space', 'logs'],
            answer: 'I use df to see the filesystem usage and du to find which directory takes the most space.'
        },
        {
            topic: 'Network',
            question: 'A user cannot reach the website. How do you localize the problem?',
            keywords: ['curl', 'dns', 'ping', 'route', 'port'],
            answer: 'I check DNS resolution, network reachability, and the open ports to localize the failing layer.'
        },
        {
            topic: 'Backup',
            question: 'How do you make sure a backup is actually usable?',
            keywords: ['restore', 'test', 'backup', 'verify', 'recovery'],
            answer: 'I regularly test the restore procedure and verify the recovered data on a separate machine.'
        },
        {
            topic: 'Incident response',
            question: 'What is the first thing you do during a production incident?',
            keywords: ['impact', 'users', 'scope', 'logs', 'mitigate'],
            answer: 'I assess the impact and the scope first, then mitigate and collect logs for the postmortem.'
        },
        {
            topic: 'Security',
            question: 'How do you handle secrets in a DevOps pipeline?',
            keywords: ['secrets', 'vault', 'rotate', 'environment', 'manage'],
            answer: 'I store secrets in a vault or secret manager, inject them at runtime, and rotate them regularly.'
        },
        {
            topic: 'Monitoring',
            question: 'What metrics do you watch to keep a service healthy?',
            keywords: ['latency', 'errors', 'rate', 'saturation', 'metrics'],
            answer: 'I watch the RED metrics — rate, errors, duration — and the saturation of critical resources.'
        }
    ];

    // Запустить распознавание. opts: { lang, onInterim, onResult, onEnd, onError }.
    function start(opts) {
        opts = opts || {};
        const RecClass = getRecognitionClass();
        if (!RecClass) {
            if (opts.onError) opts.onError('unsupported');
            return false;
        }
        stop(); // сбросить предыдущую сессию
        try {
            recognition = new RecClass();
        } catch {
            if (opts.onError) opts.onError('init-failed');
            return false;
        }
        recognition.lang = opts.lang || 'en-US';
        recognition.interimResults = true;
        // Непрерывный режим нужен «живому разговору»: слушаем, пока пользователь не закончит.
        recognition.continuous = !!opts.continuous;
        recognition.maxAlternatives = 1;

        let finalText = '';
        onResultCb = opts.onResult || null;
        onEndCb = opts.onEnd || null;
        onErrorCb = opts.onError || null;

        recognition.onresult = (event) => {
            let interim = '';
            for (let i = event.resultIndex; i < event.results.length; i++) {
                const res = event.results[i];
                if (res.isFinal) {
                    finalText += res[0].transcript + ' ';
                    if (opts.onFinal) opts.onFinal(res[0].transcript.trim());
                } else interim += res[0].transcript;
            }
            const full = (finalText + interim).trim();
            if (opts.onInterim) opts.onInterim(full);
            // Живой режим: каждый новый кусок текста = «пользователь ещё говорит».
            if (opts.onActivity) opts.onActivity(full);
        };
        recognition.onerror = (event) => {
            listening = false;
            // not-allowed — отказ в доступе, no-speech — тишина, network — нет интернета
            if (onErrorCb) onErrorCb(event.error || 'unknown');
        };
        recognition.onend = () => {
            listening = false;
            if (onEndCb) onEndCb(finalText.trim());
        };

        try {
            recognition.start();
            listening = true;
            return true;
        } catch (e) {
            if (opts.onError) opts.onError('start-failed');
            return false;
        }
    }

    function stop() {
        if (recognition) {
            try { recognition.stop(); } catch { /* ignore */ }
        }
        listening = false;
    }

    function isListening() { return listening; }

    return {
        isSupported, start, stop, isListening,
        normalize, levenshtein, scorePronunciation, scoreKeywords,
        EXAM_QUESTIONS,
    };
})();
