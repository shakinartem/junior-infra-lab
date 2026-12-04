// Движок экзаменов: секции (аудирование, чтение, грамматика, лексика, говорение),
// вопросы по одному, одна попытка на вопрос, итоговая таблица по секциям.
// Экзамен старается вести себя как настоящий: без подсказок, с общим баллом и порогом.

const Exam = (() => {
    let state = null; // { courseId, def, sectionIdx, qIdx, results: [], started }

    // Запустить экзамен. def: { title, intro, passScore, sections: [{id,title,instructions,questions:[...]}] }
    function start(courseId, def) {
        state = {
            courseId,
            def,
            phase: 'intro', // intro | question | section-end | done
            sectionIdx: 0,
            qIdx: 0,
            results: [],
            currentResult: null,
        };
        render();
    }

    function storeKey(courseId) {
        return 'sysadmin-trainer-exam-' + courseId;
    }

    function saveResult(result) {
        try { localStorage.setItem(storeKey(result.courseId), JSON.stringify(result)); } catch { /* ignore */ }
    }

    function loadResult(courseId) {
        try { return JSON.parse(localStorage.getItem(storeKey(courseId))); } catch { return null; }
    }

    function currentSection() {
        return state.def.sections[state.sectionIdx];
    }

    function currentQuestion() {
        const sec = currentSection();
        return sec ? sec.questions[state.qIdx] : null;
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
        const total = def.sections.reduce((a, s) => a + s.questions.length, 0);
        const rows = def.sections.map((s) => `
            <tr>
                <td>${s.title}</td>
                <td>${s.questions.length} вопр.</td>
                <td>${s.instructions || ''}</td>
            </tr>`).join('');
        body.innerHTML = `
            <div class="exam-intro">
                <h3>${def.title}</h3>
                <p class="exam-sub">${def.intro || ''}</p>
                <table class="exam-table">
                    <tr><th>Секция</th><th>Объём</th><th>Что делать</th></tr>
                    ${rows}
                    <tr><td colspan="2"><strong>Всего вопросов</strong></td><td><strong>${total}</strong></td></tr>
                </table>
                <p class="exam-sub">Правила: одна попытка на вопрос, подсказок нет, порог сдачи — ${def.passScore || 60}%.
                Порядок секций фиксирован.</p>
                <button class="exam-start-btn" id="examBeginBtn">Начать экзамен</button>
            </div>`;
    }

    function renderQuestion(body) {
        const sec = currentSection();
        const q = currentQuestion();
        const questionsTotal = sec.questions.length;
        const wrap = document.createElement('div');
        wrap.className = 'exam-question-wrap';
        wrap.innerHTML = `
            <div class="exam-section-head">
                <span class="exam-section-name">${sec.title}</span>
                <span class="exam-section-pos">вопрос ${state.qIdx + 1} / ${questionsTotal}</span>
            </div>
            ${sec.instructions && state.qIdx === 0 ? `<div class="exam-instructions">${sec.instructions}</div>` : ''}
            <div class="exercise-holder" id="examExerciseHolder"></div>
            <div class="exam-next-holder" id="examNextHolder"></div>`;
        body.appendChild(wrap);

        const holder = document.getElementById('examExerciseHolder');
        const nextHolder = document.getElementById('examNextHolder');

        // Вопрос проигрывается как учебное упражнение, но с одной попыткой.
        Exercise.render(holder, q, (res) => {
            state.currentResult = { section: sec.id, ok: res.ok };
            nextHolder.innerHTML = '';
            const btn = document.createElement('button');
            btn.className = 'exam-start-btn';
            btn.id = 'examNextBtn';
            const isLast = state.qIdx + 1 >= questionsTotal;
            btn.textContent = isLast ? 'Завершить секцию →' : 'Следующий вопрос →';
            nextHolder.appendChild(btn);
        }, { singleAttempt: true });
    }

    // Ответ зафиксирован: двигаемся к следующему вопросу или секции.
    function advance() {
        const sec = currentSection();
        if (state.currentResult) {
            state.results.push(state.currentResult);
            state.currentResult = null;
        }
        state.qIdx += 1;
        if (state.qIdx >= sec.questions.length) {
            state.sectionIdx += 1;
            state.qIdx = 0;
            if (state.sectionIdx >= state.def.sections.length) {
                state.phase = 'done';
                const result = computeResult();
                saveResult(result);
                render();
                return;
            }
        }
        state.phase = 'question';
        render();
    }

    // ---------- Подсчёт результата ----------

    function computeResult() {
        const sections = [];
        let totalOk = 0;
        let totalQ = 0;
        for (const sec of state.def.sections) {
            const secResults = state.results.filter((r) => r.section === sec.id);
            const ok = secResults.filter((r) => r.ok).length;
            const pct = sec.questions.length ? Math.round((ok / sec.questions.length) * 100) : 100;
            sections.push({ id: sec.id, title: sec.title, ok, totalQ: sec.questions.length, score: pct });
            totalOk += ok;
            totalQ += sec.questions.length;
        }
        const score = totalQ ? Math.round((totalOk / totalQ) * 100) : 0;
        const pass = state.def.passScore || 60;
        return {
            courseId: state.courseId,
            title: state.def.title,
            date: new Date().toISOString().slice(0, 10),
            score,
            passed: score >= pass,
            passScore: pass,
            sections,
        };
    }

    function renderDone(body) {
        const result = computeResult();
        const verdict = result.score >= 90 ? '🏆 Отличный результат — уровень, близкий к уверенному'
            : result.score >= 75 ? '👍 Хорошо — ты уверенно понимаешь материал'
            : result.score >= result.passScore ? '✅ Порог пройден — есть что подтянуть'
            : '🔄 Экзамен не сдан — вернись к урокам и попробуй снова';
        body.innerHTML = `
            <div class="exam-result">
                <div class="exam-avg">${result.score}%</div>
                <div class="exam-verdict">${verdict}</div>
                <table class="exam-table">
                    <tr><th>Секция</th><th>Верно</th><th>Балл</th></tr>
                    ${result.sections.map((s) => `<tr><td>${s.title}</td><td>${s.ok}/${s.totalQ}</td><td>${s.score}%</td></tr>`).join('')}
                    <tr><td><strong>Итого</strong></td><td colspan="2"><strong>${result.score}% (порог ${result.passScore}%)</strong></td></tr>
                </table>
                ${result.sections.filter((s) => s.score < 60).length ? `
                    <div class="voice-warn">🎯 Слабые секции: ${result.sections.filter((s) => s.score < 60).map((s) => s.title).join(', ')} — пройди соответствующие уроки и повтори экзамен.</div>` : ''}
                <button class="exam-start-btn" id="examAgainBtn">Пройти заново</button>
            </div>`;
    }

    function reset() {
        state = null;
    }

    return {
        start, advance, render, reset, loadResult,
        isActive: () => !!state,
        getState: () => state,
    };
})();
