// Движок упражнений для нетехнических курсов (языки, программирование, теория).
// Умеет: выбор варианта, ввод текста, аудирование (прослушать и ответить),
// говорение в микрофон, порядок слов, сопоставление, перевод.
//
// Каждое упражнение описывается объектом:
//   { type, prompt, ... , check(answer) => { ok, feedback, detail } }
// Движок рисует UI, собирает ответ и вызывает check. Чистые проверки живут
// в отдельном объекте ExerciseChecks — их можно тестировать без DOM.

const ExerciseChecks = {
    norm(text) {
        return String(text || '')
            .toLowerCase()
            .replace(/[^a-z0-9а-яё\s'-]/gi, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    },

    // Выбор одного варианта.
    choice(ex, answer) {
        const ok = Number(answer) === ex.answer;
        return {
            ok,
            feedback: ok ? 'Верно!' : `Неверно. Правильный ответ: ${ex.options[ex.answer]}`,
            detail: ex.explain || '',
        };
    },

    // Ввод текста с альтернативами.
    input(ex, answer) {
        const got = this.norm(answer);
        const accepted = (ex.accept || [ex.answer]).map((a) => this.norm(a));
        const ok = accepted.includes(got);
        return {
            ok,
            feedback: ok ? 'Верно!' : `Не совпадает. Ожидалось: ${ex.answer}`,
            detail: ex.explain || '',
        };
    },

    // Перевод: засчитываем по ключевым словам (морфология терпима).
    translate(ex, answer) {
        const got = this.norm(answer);
        const keys = (ex.keywords || [ex.answer]).map((k) => this.norm(k));
        const found = keys.filter((k) => got.includes(k));
        const ok = keys.length ? found.length / keys.length >= (ex.threshold || 0.6) : false;
        return {
            ok,
            feedback: ok ? 'Смысл передан!' : `Не хватает смысла. Эталон: ${ex.answer}`,
            detail: ex.missing ? `Ключевые слова: ${keys.join(', ')}` : '',
        };
    },

    // Порядок слов: сравнение последовательности.
    order(ex, answer) {
        const got = Array.isArray(answer) ? answer.join(' ') : String(answer || '');
        const ok = this.norm(got) === this.norm(ex.answer);
        return {
            ok,
            feedback: ok ? 'Верно!' : `Порядок неверный. Правильно: ${ex.answer}`,
            detail: ex.explain || '',
        };
    },

    // Аудирование: ответ по прослушанному.
    listening(ex, answer) {
        if (ex.options) return this.choice(ex, answer);
        return this.input(ex, answer);
    },

    // Говорение: оценивается в браузере через Mic.scorePronunciation.
    speaking(ex, score) {
        const min = ex.minScore || 60;
        const value = Number(score) || 0;
        const ok = value >= min;
        return {
            ok,
            feedback: ok ? `Отлично, ${value}% совпадения!` : `Только ${value}%. Нужно минимум ${min}% — попробуй ещё раз.`,
            detail: ex.answer ? `Эталон: ${ex.answer}` : '',
        };
    },

    // Письменный ответ (runbook, разбор инцидента, план, bash-скрипт).
    // Проверяется по рубрике: ex.criteria — список групп { name, any: [токены…] },
    // группа засчитана, если в ответе встретился ЛЮБОЙ её токен (морфология и регистр
    // терпимы). Проходной балл — доля засчитанных групп (ex.threshold, по умолчанию 0.75)
    // и минимальная длина (ex.minWords). ex.forbid — анти-паттерны, которые снимают балл.
    // Это офлайн-проверка: работает без ИИ. Критерии подобраны так, чтобы принять
    // любой разумный порядок слов, но потребовать конкретики (команды, файлы, шаги).
    written(ex, answer) {
        const raw = String(answer || '');
        const got = raw.toLowerCase().replace(/[^a-z0-9а-яё\s'./_-]/gi, ' ').replace(/\s+/g, ' ').trim();
        const words = got ? got.split(' ').filter(Boolean) : [];
        const crits = ex.criteria || [];
        const met = [];
        const unmet = [];
        crits.forEach((c) => {
            const hit = (c.any || []).some((token) => got.includes(String(token).toLowerCase()));
            (hit ? met : unmet).push(c.name || (c.any || []).join(' / '));
        });
        const ratio = crits.length ? met.length / crits.length : 0;
        const minWords = ex.minWords || 20;
        const tooShort = words.length < minWords;
        const banned = (ex.forbid || []).filter((b) => got.includes(String(b).toLowerCase()));

        let score = ratio;
        if (banned.length) score = Math.max(0, score - 0.25 * banned.length);
        const need = ex.threshold === undefined ? 0.75 : ex.threshold;
        const ok = !tooShort && !banned.length && score >= need;

        const lines = [];
        if (crits.length) {
            lines.push('Критерии: ' + met.length + '/' + crits.length + ' (' + Math.round(score * 100) + '%)');
            if (unmet.length) lines.push('Не хватает: ' + unmet.join('; '));
            if (met.length) lines.push('Есть: ' + met.join('; '));
        }
        if (tooShort) lines.push('Слишком коротко: ' + words.length + ' слов, нужно не меньше ' + minWords + ' — распиши шаги.');
        if (banned.length) lines.push('Анти-паттерн: ' + banned.join('; ') + ' — так на интервью не отвечают.');
        return {
            ok,
            feedback: ok ? 'Зачтено: ' + Math.round(score * 100) + '% критериев'
                : 'Пока ' + Math.round(score * 100) + '% — ' + (unmet.length ? 'не хватает конкретики' : 'пройдись по всем пунктам задания'),
            detail: lines.join('\n'),
            score: Math.round(score * 100),
            met, unmet,
        };
    },

    // Сопоставление пар (слово ↔ перевод): ответ — массив индексов.
    match(ex, answer) {
        const got = Array.isArray(answer) ? answer : [];
        const ok = got.length === ex.pairs.length && got.every((v, i) => v === i);
        return {
            ok,
            feedback: ok ? 'Все пары верны!' : 'Некоторые пары перепутаны — проверь ещё раз.',
            detail: '',
        };
    },
};

const Exercise = (() => {
    // Отрисовать упражнение в контейнер. onDone(result) вызывается при проверке.
    // state — объект для сохранения промежуточного состояния (порядок слов, выбранные пары).
    function render(container, ex, onDone, opts) {
        opts = opts || {};
        container.innerHTML = '';
        const wrap = document.createElement('div');
        wrap.className = 'exercise';
        wrap.dataset.type = ex.type;

        const prompt = document.createElement('div');
        prompt.className = 'exercise-prompt';
        prompt.innerHTML = ex.prompt;
        wrap.appendChild(prompt);

        if (opts.showAnswerHint && ex.answer) {
            const hint = document.createElement('div');
            hint.className = 'exercise-hint';
            hint.textContent = 'Что нужно: ' + ex.answer;
            wrap.appendChild(hint);
        }

        const body = document.createElement('div');
        body.className = 'exercise-body';
        wrap.appendChild(body);

        const feedback = document.createElement('div');
        feedback.className = 'exercise-feedback';

        // Число попыток храним на элементе, чтобы показывать подсказку с 3-й.
        let attempts = 0;

        function finish(result) {
            attempts += 1;
            feedback.className = 'exercise-feedback ' + (result.ok ? 'ok' : 'bad');
            feedback.innerHTML = esc(result.feedback) + (result.detail ? `<div class="exercise-detail">${esc(result.detail)}</div>` : '');
            if (result.ok) {
                wrap.classList.add('solved');
                disableAll();
                onDone({ ok: true, attempts });
            } else {
                wrap.classList.add('failed-once');
                // В режиме экзамена попытка одна: ответ фиксируется сразу.
                if (opts.singleAttempt) {
                    disableAll();
                    onDone({ ok: false, attempts, final: true });
                } else {
                    onDone({ ok: false, attempts });
                }
            }
        }

        function disableAll() {
            wrap.querySelectorAll('button, input').forEach((el) => { el.disabled = true; });
        }

        // ------- Рендер по типам -------

        if (ex.type === 'choice' || (ex.type === 'listening' && ex.options)) {
            const list = document.createElement('div');
            list.className = 'options-list';
            ex.options.forEach((opt, idx) => {
                const b = document.createElement('button');
                b.className = 'option-btn';
                b.textContent = opt;
                b.addEventListener('click', () => {
                    list.querySelectorAll('.option-btn').forEach((x) => x.classList.remove('chosen'));
                    b.classList.add('chosen');
                    finish(ExerciseChecks.choice({ ...ex, answer: ex.answer }, idx));
                });
                list.appendChild(b);
            });
            body.appendChild(list);
        } else if (ex.type === 'input' || ex.type === 'translate' || (ex.type === 'listening' && !ex.options)) {
            const input = document.createElement('input');
            input.className = 'exercise-input';
            input.placeholder = ex.placeholder || 'Введи ответ…';
            input.autocomplete = 'off';
            const btn = document.createElement('button');
            btn.className = 'answer-btn';
            btn.textContent = 'Проверить';
            btn.addEventListener('click', () => {
                const fn = ex.type === 'translate' ? ExerciseChecks.translate : ExerciseChecks.input;
                finish(fn.call(ExerciseChecks, ex, input.value));
            });
            input.addEventListener('keydown', (e) => { if (e.key === 'Enter') btn.click(); });
            body.appendChild(input);
            body.appendChild(btn);
        } else if (ex.type === 'written') {
            renderWritten(body, ex, finish, wrap);
        } else if (ex.type === 'order') {
            renderOrder(body, ex, finish);
        } else if (ex.type === 'speaking') {
            renderSpeaking(body, ex, finish);
        } else if (ex.type === 'listening-audio') {
            renderListening(body, ex, finish);
        } else {
            // Неизвестный тип: показываем как ввод текста.
            const input = document.createElement('input');
            input.className = 'exercise-input';
            const btn = document.createElement('button');
            btn.className = 'answer-btn';
            btn.textContent = 'Проверить';
            btn.addEventListener('click', () => finish(ExerciseChecks.input.call(ExerciseChecks, ex, input.value)));
            body.appendChild(input);
            body.appendChild(btn);
        }

        wrap.appendChild(feedback);
        container.appendChild(wrap);
    }

    // Письменное задание: большое поле, рубрика «по критериям», офлайн-проверка
    // и (если мост поднят) кнопка «🤖 Разобрать от ИИ» — qualitative-разбор поверх.
    function renderWritten(body, ex, finish, wrap) {
        const area = document.createElement('textarea');
        area.className = 'written-input';
        area.rows = ex.rows || 7;
        area.placeholder = ex.placeholder || 'Опиши пошагово: команды, файлы, метрики, проверка…';
        area.spellcheck = false;
        body.appendChild(area);

        if (ex.criteria && ex.criteria.length) {
            const rub = document.createElement('div');
            rub.className = 'written-rubric';
            rub.innerHTML = '<span>Оценивается по критериям:</span><ul>'
                + ex.criteria.map((c) => `<li>${c.name}</li>`).join('')
                + '</ul>' + (ex.minWords ? `<span class="written-min">Минимум ${ex.minWords} слов</span>` : '');
            body.appendChild(rub);
        }

        const row = document.createElement('div');
        row.className = 'written-actions';
        const btn = document.createElement('button');
        btn.className = 'answer-btn';
        btn.textContent = '✅ Проверить по критериям';
        btn.addEventListener('click', () => {
            const res = ExerciseChecks.written.call(ExerciseChecks, ex, area.value);
            finish(res);
            // Счёт критериев показываем отдельно — это полезнее одной галочки.
            const meter = wrap.querySelector('.written-meter');
            if (!meter) {
                const m = document.createElement('div');
                m.className = 'written-meter ' + (res.ok ? 'ok' : 'bad');
                m.textContent = res.score + '% критериев · ' + (res.met || []).length + '/' + ((ex.criteria || []).length || res.score);
                wrap.insertBefore(m, wrap.querySelector('.exercise-feedback'));
            } else {
                meter.className = 'written-meter ' + (res.ok ? 'ok' : 'bad');
                meter.textContent = res.score + '% критериев';
            }
        });
        row.appendChild(btn);

        // ИИ-разбор (необязательный): качает только если мост поднят.
        if (typeof AI !== 'undefined' && AI.isReady && AI.isReady() && ex.aiReview !== false) {
            const aiBtn = document.createElement('button');
            aiBtn.className = 'answer-btn secondary';
            aiBtn.textContent = '🤖 Разобрать от ИИ';
            aiBtn.title = 'Модель оценит ответ как на собеседовании и подскажет, чего не хватает';
            const out = document.createElement('div');
            out.className = 'written-ai';
            aiBtn.addEventListener('click', () => {
                aiBtn.disabled = true;
                out.textContent = '⏳ ИИ читает…';
                const crits = (ex.criteria || []).map((c) => c.name).join('; ');
                const messages = [
                    { role: 'system', content: 'Ты — тимлид эксплуатации, оцениваешь письменный ответ кандидата на junior-задачу. '
                        + 'Отвечай по-русски, кратко (4-6 строк): 1) насколько ответ силён как на интервью; 2) чего конкретно не хватает; '
                        + '3) одна улучшенная формулировка. Не выдумывай ошибок, если ответ верный. Критерии задачи: ' + crits },
                    { role: 'user', content: 'Задание: ' + String(ex.prompt || '').replace(/<[^>]+>/g, '') + '\n\nОтвет кандидата:\n' + area.value },
                ];
                AI.chat(messages, { maxTokens: 420 }).then((r) => {
                    aiBtn.disabled = false;
                    out.textContent = r.ok ? ('🤖 ' + r.text) : ('🤖 ИИ не ответил: ' + (r.error || 'мост недоступен'));
                }).catch(() => { aiBtn.disabled = false; out.textContent = '🤖 Мост недоступен'; });
            });
            row.appendChild(aiBtn);
            body.appendChild(row);
            body.appendChild(out);
        } else {
            body.appendChild(row);
        }

        if (ex.answer) {
            const reveal = document.createElement('button');
            reveal.className = 'answer-btn ghost small';
            reveal.textContent = '👀 Показать эталон';
            reveal.addEventListener('click', () => {
                const pre = document.createElement('div');
                pre.className = 'written-sample';
                pre.textContent = ex.answer;
                body.appendChild(pre);
                reveal.remove();
            });
            body.appendChild(reveal);
        }
        area.addEventListener('keydown', (e) => {
            // Ctrl+Enter / Cmd+Enter — проверить (Enter оставляет перенос строки).
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); btn.click(); }
        });
    }

    // Порядок слов: клик по слову добавляет его в ответ, клик по ответу — убирает.
    function renderOrder(body, ex, finish) {
        const words = ex.words.slice();
        const chosen = [];
        const pool = document.createElement('div');
        pool.className = 'order-pool';
        const answerLine = document.createElement('div');
        answerLine.className = 'order-answer';

        function refresh() {
            pool.innerHTML = '';
            const used = new Set(chosen);
            words.forEach((w, i) => {
                if (used.has(i)) return;
                const b = document.createElement('button');
                b.className = 'word-chip';
                b.textContent = w;
                b.addEventListener('click', () => { chosen.push(i); refresh(); });
                pool.appendChild(b);
            });
            answerLine.innerHTML = '';
            chosen.forEach((wi, pos) => {
                const b = document.createElement('button');
                b.className = 'word-chip chosen';
                b.textContent = words[wi];
                b.addEventListener('click', () => { chosen.splice(pos, 1); refresh(); });
                answerLine.appendChild(b);
            });
        }
        refresh();

        const btn = document.createElement('button');
        btn.className = 'answer-btn';
        btn.textContent = 'Проверить';
        btn.addEventListener('click', () => {
            const text = chosen.map((wi) => words[wi]).join(' ');
            finish(ExerciseChecks.order.call(ExerciseChecks, ex, text));
        });

        body.appendChild(answerLine);
        body.appendChild(pool);
        body.appendChild(btn);
    }

    // Говорение: озвучить эталон, записать ответ в микрофон, оценить.
    function renderSpeaking(body, ex, finish) {
        const row = document.createElement('div');
        row.className = 'speaking-row';

        const listenBtn = document.createElement('button');
        listenBtn.className = 'answer-btn secondary';
        listenBtn.textContent = '▶ Прослушать эталон';
        listenBtn.addEventListener('click', () => Speech.speak(ex.answer, ex.lang || 'en'));

        const micBtn = document.createElement('button');
        micBtn.className = 'answer-btn mic';
        micBtn.textContent = '🎤 Сказать';
        const live = document.createElement('div');
        live.className = 'speaking-live';

        if (!Mic.isSupported()) {
            micBtn.disabled = true;
            live.textContent = 'Распознавание речи недоступно в этом браузере (нужен Chrome или Edge).';
        }

        micBtn.addEventListener('click', () => {
            micBtn.disabled = true;
            live.textContent = '… слушаю';
            Speech.stop();
            Mic.start({
                lang: ex.lang === 'eo' ? 'ru-RU' : 'en-US', // у эсперанто нет своего голоса: читает русский
                onInterim: (t) => { live.textContent = t || '…'; },
                onEnd: (text) => {
                    micBtn.disabled = false;
                    const score = Mic.scorePronunciation(ex.answer, text);
                    live.textContent = `«${text || '(тишина)'}» — ${score}%`;
                    finish(ExerciseChecks.speaking.call(ExerciseChecks, ex, score));
                },
                onError: (err) => {
                    micBtn.disabled = false;
                    const notes = {
                        'not-allowed': 'Доступ к микрофону запрещён — разреши его в браузере.',
                        'no-speech': 'Речь не распознана — говори громче и ближе к микрофону.',
                        'network': 'Распознавание требует интернет-соединения.',
                    };
                    live.textContent = '🎤 ' + (notes[err] || ('Ошибка: ' + err));
                },
            });
        });

        row.appendChild(listenBtn);
        row.appendChild(micBtn);
        body.appendChild(row);
        body.appendChild(live);
        if (ex.hint) {
            const h = document.createElement('div');
            h.className = 'exercise-hint';
            h.textContent = ex.hint;
            body.appendChild(h);
        }
    }

    // Аудирование с кнопкой воспроизведения: сначала слушаем, потом отвечаем.
    function renderListening(body, ex, finish) {
        const playBtn = document.createElement('button');
        playBtn.className = 'answer-btn secondary';
        playBtn.textContent = '🔊 Прослушать';
        playBtn.addEventListener('click', () => {
            Speech.speak(ex.audio, ex.lang || 'en', { chunk: true });
        });
        body.appendChild(playBtn);
        const slow = document.createElement('button');
        slow.className = 'answer-btn secondary';
        slow.textContent = '🐢 Медленно';
        slow.addEventListener('click', () => Speech.speak(ex.audio, ex.lang || 'en', { rate: 0.62 }));
        body.appendChild(slow);

        const optionsWrap = document.createElement('div');
        optionsWrap.className = 'options-list';
        ex.options.forEach((opt, idx) => {
            const b = document.createElement('button');
            b.className = 'option-btn';
            b.textContent = opt;
            b.addEventListener('click', () => {
                optionsWrap.querySelectorAll('.option-btn').forEach((x) => x.classList.remove('chosen'));
                b.classList.add('chosen');
                finish(ExerciseChecks.choice({ ...ex, answer: ex.answer }, idx));
            });
            optionsWrap.appendChild(b);
        });
        body.appendChild(optionsWrap);
    }

    function esc(t) {
        return String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    // Отрисовать список упражнений шага с прогрессом по ним.
    function renderList(container, exercises, onAllDone, onProgress) {
        const state = { idx: 0, results: [] };
        function draw() {
            if (state.idx >= exercises.length) {
                onAllDone(state.results);
                return;
            }
            const counter = document.createElement('div');
            counter.className = 'exercise-counter';
            counter.textContent = `Упражнение ${state.idx + 1} из ${exercises.length}`;
            container.innerHTML = '';
            container.appendChild(counter);
            const box = document.createElement('div');
            container.appendChild(box);
            render(box, exercises[state.idx], (res) => {
                state.results.push(res);
                if (onProgress) onProgress(state.idx + 1, exercises.length);
                if (res.ok) {
                    state.idx += 1;
                    setTimeout(draw, 500);
                }
            });
        }
        draw();
    }

    return { render, renderList };
})();
