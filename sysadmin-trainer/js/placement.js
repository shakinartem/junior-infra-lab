// Входное тестирование (placement): определяет уровень до начала курса
// и рекомендует, с какого урока стартовать. Работает в той же панели, что и
// экзамен (#examBody), использует движок упражнений Exercise, но с одной
// попыткой на вопрос и без порога «сдал/не сдал» — вместо него карта уровней.
//
// Определение курса (def):
//   {
//     title: '...', intro: '...',
//     levels: [{ min: 0, name: 'A0 — Beginner', startLesson: 1, comment: '...' }, ...],
//     questions: [ ...упражнения Exercise... ],
//   }
// Уровень выбирается по проценту верных ответов: берётся последний уровень,
// у которого score >= min. Уровень хранит рекомендуемый стартовый урок.

const Placement = (() => {
    let state = null; // { courseId, def, phase: 'intro'|'question'|'done', qIdx, results: [], currentResult: null }

    const SUMMARY_KEY = 'sysadmin-trainer-placements';

    function start(courseId, def) {
        state = {
            courseId,
            def,
            phase: 'intro',
            qIdx: 0,
            results: [],
            currentResult: null,
        };
        render();
    }

    function storeKey(courseId) {
        return 'sysadmin-trainer-placement-' + courseId;
    }

    function saveResult(result) {
        try { localStorage.setItem(storeKey(result.courseId), JSON.stringify(result)); } catch { /* ignore */ }
        // Сводка по всем курсам — для значков в панели курсов и статистики.
        try {
            const all = JSON.parse(localStorage.getItem(SUMMARY_KEY)) || {};
            all[result.courseId] = {
                score: result.score,
                level: result.levelName,
                startLesson: result.startLesson,
                skipped: !!result.skipped,
                date: result.date,
            };
            localStorage.setItem(SUMMARY_KEY, JSON.stringify(all));
        } catch { /* ignore */ }
    }

    function loadResult(courseId) {
        try { return JSON.parse(localStorage.getItem(storeKey(courseId))); } catch { return null; }
    }

    function loadSummary() {
        try { return JSON.parse(localStorage.getItem(SUMMARY_KEY)) || {}; } catch { return {}; }
    }

    // Уровень по проценту: уровни сортируются по min по убыванию.
    // Возвращает { level, idx } — idx это позиция в исходном массиве (для подсветки).
    function levelFor(def, score) {
        const levels = def.levels || [];
        let best = 0;
        for (let i = 0; i < levels.length; i++) {
            if (score >= levels[i].min && levels[i].min >= (levels[best] ? levels[best].min : -1)) best = i;
        }
        return { level: levels[best], idx: best };
    }

    function total() {
        return state.def.questions.length;
    }

    // ---------- Рендер ----------

    function render() {
        const body = document.getElementById('examBody');
        if (!body || !state) return;
        body.innerHTML = '';

        if (state.phase === 'intro') return renderIntro(body);
        if (state.phase === 'question') return renderQuestion(body);
        if (state.phase === 'done') return renderDone(body);
    }

    function renderIntro(body) {
        const def = state.def;
        const prev = loadResult(state.courseId);
        const levelsRows = (def.levels || []).map((l) => `
            <tr><td>${l.min}%+</td><td><strong>${l.name}</strong></td><td>старт с урока ${l.startLesson}</td></tr>`).join('');

        const prevBlock = prev ? (prev.skipped
            ? `<div class="voice-warn">Ты пропускал этот тест раньше. Можно пройти сейчас — займёт ${total()} вопросов, ~7 минут.</div>`
            : `<div class="placement-prev">Прошлый результат: <strong>${prev.score}%</strong> · уровень <strong>${prev.levelName}</strong> · рекомендация: урок ${prev.startLesson} (${prev.date}).</div>`) : '';

        body.innerHTML = `
            <div class="exam-intro">
                <h3>${def.title}</h3>
                <p class="exam-sub">${def.intro || ''}</p>
                <table class="exam-table">
                    <tr><th>Результат</th><th>Уровень</th><th>С чего начать</th></tr>
                    ${levelsRows}
                </table>
                <p class="exam-sub">Правила: <strong>один ответ на вопрос, без подсказок</strong>.
                Не уверен — жми «Не знаю», это честнее для диагностики. Тест ничего не блокирует:
                это только рекомендация по стартовому уроку.</p>
                ${prevBlock}
                <div class="placement-actions">
                    <button class="exam-start-btn" id="placementBeginBtn">${prev && !prev.skipped ? 'Пройти заново' : 'Начать тест'} (${total()} вопросов)</button>
                    <button class="audio-btn ghost" id="placementSkipTestBtn">Пропустить — начну с первого урока</button>
                </div>
            </div>`;
    }

    function renderQuestion(body) {
        const q = state.def.questions[state.qIdx];
        const wrap = document.createElement('div');
        wrap.className = 'exam-question-wrap';
        wrap.innerHTML = `
            <div class="exam-section-head">
                <span class="exam-section-name">Входное тестирование</span>
                <span class="exam-section-pos">вопрос ${state.qIdx + 1} / ${total()}</span>
            </div>
            <div class="placement-progress-bar"><div style="width:${(state.qIdx / total()) * 100}%"></div></div>
            <div class="exercise-holder" id="placementHolder"></div>
            <div class="placement-skip-holder" id="placementSkipHolder">
                <button class="audio-btn ghost" id="placementDontKnowBtn">Не знаю — дальше →</button>
            </div>
            <div class="exam-next-holder" id="placementNextHolder"></div>`;
        body.appendChild(wrap);

        const holder = document.getElementById('placementHolder');
        const nextHolder = document.getElementById('placementNextHolder');
        const skipHolder = document.getElementById('placementSkipHolder');

        Exercise.render(holder, q, (res) => {
            state.currentResult = { ok: res.ok, skipped: false };
            if (skipHolder) skipHolder.innerHTML = '';
            nextHolder.innerHTML = '';
            const btn = document.createElement('button');
            btn.className = 'exam-start-btn';
            btn.id = 'placementNextBtn';
            btn.textContent = state.qIdx + 1 >= total() ? 'Показать результат →' : 'Следующий вопрос →';
            nextHolder.appendChild(btn);
        }, { singleAttempt: true });
    }

    function advance() {
        if (state.currentResult) {
            state.results.push(state.currentResult);
            state.currentResult = null;
        }
        state.qIdx += 1;
        if (state.qIdx >= total()) return finish();
        state.phase = 'question';
        render();
    }

    // «Не знаю»: вопрос засчитывается как неверный, но без попытки угадать.
    function skipQuestion() {
        state.currentResult = { ok: false, skipped: true };
        advance();
    }

    // Пропустить тест целиком: запоминаем, чтобы не предлагать повторно.
    function skipTest() {
        const result = {
            courseId: state.courseId,
            title: state.def.title,
            date: new Date().toISOString().slice(0, 10),
            score: 0,
            levelIdx: 0,
            levelName: 'не определён',
            comment: 'Тест пропущен — старт с первого урока. Можно пройти в любой момент кнопкой «🎯 Уровень».',
            startLesson: (state.def.levels && state.def.levels[0] ? state.def.levels[0].startLesson : 1),
            skipped: true,
            results: [],
        };
        saveResult(result);
        state.phase = 'done';
        render();
    }

    // ---------- Итог ----------

    function finish() {
        const ok = state.results.filter((r) => r.ok).length;
        const score = Math.round((ok / total()) * 100);
        const { level, idx } = levelFor(state.def, score);
        const result = {
            courseId: state.courseId,
            title: state.def.title,
            date: new Date().toISOString().slice(0, 10),
            score,
            ok,
            total: total(),
            levelIdx: idx,
            levelName: level ? level.name : '—',
            comment: level ? level.comment : '',
            startLesson: level ? level.startLesson : 1,
            skipped: false,
            results: state.results.map((r, i) => ({ i, ok: r.ok, skipped: !!r.skipped })),
        };
        saveResult(result);
        state.phase = 'done';
        render();
    }

    function renderDone(body) {
        const prev = loadResult(state.courseId) || {};
        const skipped = !!prev.skipped;

        if (skipped) {
            body.innerHTML = `
                <div class="exam-result">
                    <div class="exam-verdict">Тест пропущен — старт с первого урока.</div>
                    <p class="exam-sub">Пройти его можно в любой момент: кнопка «🎯 Уровень» в шапке.</p>
                    <button class="exam-start-btn" id="placementBeginBtn">Пройти тест сейчас</button>
                </div>`;
            return;
        }

        const levels = state.def.levels || [];
        const rows = levels.map((l, i) => `
            <tr class="${i === prev.levelIdx ? 'placement-level-active' : ''}">
                <td>${l.min}%+</td>
                <td>${i === prev.levelIdx ? '◉ ' : ''}<strong>${l.name}</strong></td>
                <td>старт с урока ${l.startLesson}</td>
            </tr>`).join('');

        const verdict = prev.score >= 85 ? '🏆 Продвинутый уровень — можно смело пропустить начало'
            : prev.score >= 60 ? '👍 Хорошая база — часть уроков будет быстрым повторением'
            : prev.score >= 35 ? '📚 Базовый уровень — начнём чуть дальше начала программы'
            : '🌱 Начинаем с самых основ — так надёжнее';

        const qRows = state.results.map((r, i) => {
            const q = state.def.questions[i];
            return `<tr><td>${i + 1}</td><td>${shorten(q.prompt)}</td><td>${r.ok ? '✓' : r.skipped ? '—' : '✗'}</td></tr>`;
        }).join('');

        body.innerHTML = `
            <div class="exam-result">
                <div class="exam-avg">${prev.score}%</div>
                <div class="exam-verdict">${verdict}</div>
                <div class="placement-level-badge">Уровень: <strong>${prev.levelName}</strong></div>
                <p class="exam-sub">${prev.comment || ''}</p>
                <table class="exam-table">
                    <tr><th>Порог</th><th>Уровень</th><th>Рекомендация</th></tr>
                    ${rows}
                </table>
                <table class="exam-table">
                    <tr><th>№</th><th>Вопрос</th><th>Итог</th></tr>
                    ${qRows}
                </table>
                <div class="placement-actions">
                    <button class="exam-start-btn" id="placementGoBtn">▶ Начать с урока ${prev.startLesson}</button>
                    ${prev.startLesson > 1 ? `<button class="audio-btn ghost" id="placementSkipLessonsBtn">⏭ Уроки 1–${prev.startLesson - 1} считать пройденными</button>` : ''}
                    <button class="audio-btn ghost" id="placementAgainBtn">Пройти заново</button>
                </div>
            </div>`;
    }

    function shorten(text) {
        const t = String(text || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        return t.length > 64 ? t.slice(0, 61) + '…' : t;
    }

    function reset() {
        state = null;
    }

    return {
        start, advance, skipQuestion, skipTest, render, reset,
        loadResult, loadSummary, levelFor,
        isActive: () => !!state,
        getState: () => state,
    };
})();
