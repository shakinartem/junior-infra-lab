// Словарь ошибок студента: собирает ошибки из разговоров (правила + исправления ИИ)
// и позволяет их отрабатывать по принципу интервального повторения (упрощённый Leitner).
//
// Источники записей:
//   • офлайн-правила (js/conversation.js, MISTAKE_RULES): wrong = что сказал студент,
//     right = как правильно, why = объяснение правила;
//   • исправления от ИИ: из поля FIX реплики — пары «как сказал» → «как правильно»
//     вычленяет parseFix() (терпим к формату: кавычки, стрелки, «правильно»).
//
// Хранение: localStorage 'sysadmin-trainer-mistakes':
//   { [id]: { id, wrong, right, why, count, box, last, source, lang } }
// box 0..5 — «ящик» повторения: верный ответ повышает, ошибка сбрасывает в 0.
// Отработанной считается карточка с box >= 3.

const Mistakes = (() => {
    const KEY = 'sysadmin-trainer-mistakes';
    const LEARNED_BOX = 3;

    function storeAll() {
        try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
    }

    function saveAll(all) {
        try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* ignore */ }
    }

    function norm(text) {
        return String(text || '').toLowerCase().replace(/[^a-zа-яё0-9\s'-]/gi, ' ').replace(/\s+/g, ' ').trim();
    }

    function makeId(wrong, right) {
        return norm(wrong).slice(0, 60) + '|' + norm(right).slice(0, 60);
    }

    // ---------- Извлечение пар из текста исправления ИИ (FIX) ----------

    // Понимает форматы, которые реально выдаёт модель:
    //   "I am agree" → "I agree";   «I go» — правильно «I went» (пояснение);
    //   «I am agree» — неверно, правильно «I agree». 2) «I very like» — так не говорят...
    //   I go -> I went   (без кавычек, со стрелкой)
    // Подход: делим текст на сегменты (по ; / нумерации / переносам) и берём
    // первые две кавычки сегмента как пару «как было → как правильно».
    function parseFix(fix) {
        const text = String(fix || '').replace(/\*\*/g, ' ').replace(/[«»]/g, '"');
        const out = [];
        const segments = text
            .split(/(?:;|\n|(?<=\))\s+)+/)
            .map((s) => s.trim())
            .filter(Boolean);
        for (const seg of segments) {
            const quotes = [];
            let m;
            const re = /"([^"\n]{2,90})"/g;
            while ((m = re.exec(seg)) !== null) quotes.push(m[1].trim());
            if (quotes.length >= 2
                && /[a-z]/i.test(quotes[0]) && /[a-z]/i.test(quotes[1])
                && quotes[0].toLowerCase() !== quotes[1].toLowerCase()) {
                out.push({ wrong: quotes[0], right: quotes[1] });
            }
        }
        if (!out.length) {
            // Формат без кавычек: "I go -> I went"
            const reArrow = /\b([A-Za-z][A-Za-z'\- ,.]{2,70}?)\s*(?:→|->|=>)\s*([A-Za-z][A-Za-z'\- ,.]{2,70})/g;
            let m;
            while ((m = reArrow.exec(text)) !== null) {
                out.push({ wrong: m[1].trim(), right: m[2].trim() });
            }
        }
        return out.filter((r) => (
            r.wrong && r.right
            && r.wrong.toLowerCase() !== r.right.toLowerCase()
            && /[a-z]/i.test(r.wrong) && /[a-z]/i.test(r.right)
        ));
    }

    // ---------- Добавление и разбор реплик ----------

    function add(entry) {
        if (!entry || !entry.wrong || !entry.right) return null;
        if (norm(entry.wrong) === norm(entry.right)) return null;
        const id = makeId(entry.wrong, entry.right);
        const all = storeAll();
        const prev = all[id];
        all[id] = {
            id,
            wrong: entry.wrong,
            right: entry.right,
            why: entry.why || '',
            source: entry.source || 'rule',
            lang: entry.lang || 'en',
            count: (prev ? prev.count : 0) + 1,
            box: prev ? prev.box : 0,
            last: new Date().toISOString().slice(0, 10),
        };
        saveAll(all);
        return all[id];
    }

    // Забрать ошибки из разобранных реплик разговора: офлайн-правила + FIX от ИИ.
    function recordFromConversation(turns, lang) {
        let added = 0;
        (turns || []).forEach((t) => {
            (t.mistakes || []).forEach((m) => {
                const res = add({ wrong: m.found, right: m.fix, why: m.why || '', source: 'rule', lang: lang || 'en' });
                if (res) added++;
            });
            const fix = t.aiFix || (t.last && t.last.aiFix) || '';
            if (fix) {
                parseFix(fix).forEach((pair) => {
                    const res = add({
                        wrong: pair.wrong,
                        right: pair.right,
                        why: 'Исправление от ИИ в разговоре',
                        source: 'ai',
                        lang: lang || 'en',
                    });
                    if (res) added++;
                });
            }
        });
        return added;
    }

    // ---------- Повторение ----------

    function markRight(id) {
        const all = storeAll();
        if (!all[id]) return null;
        all[id].box = Math.min(5, (all[id].box || 0) + 1);
        all[id].last = new Date().toISOString().slice(0, 10);
        saveAll(all);
        return all[id];
    }

    function markWrong(id) {
        const all = storeAll();
        if (!all[id]) return null;
        all[id].box = 0;
        all[id].count = (all[id].count || 0) + 1;
        all[id].last = new Date().toISOString().slice(0, 10);
        saveAll(all);
        return all[id];
    }

    function remove(id) {
        const all = storeAll();
        delete all[id];
        saveAll(all);
    }

    function count() {
        return Object.keys(storeAll()).length;
    }

    function learnedCount() {
        const all = storeAll();
        return Object.keys(all).filter((id) => (all[id].box || 0) >= LEARNED_BOX).length;
    }

    function drillsCount() {
        try { return JSON.parse(localStorage.getItem('sysadmin-trainer-drills')) || 0; } catch { return 0; }
    }

    function bumpDrills() {
        try { localStorage.setItem('sysadmin-trainer-drills', String(drillsCount() + 1)); } catch { /* ignore */ }
    }

    // Список для повторения: сначала «слабые» ящики, потом частые ошибки.
    function forPractice(limit) {
        const all = storeAll();
        const list = Object.values(all).filter((e) => (e.box || 0) < LEARNED_BOX);
        list.sort((a, b) => (a.box - b.box) || (b.count - a.count));
        return limit ? list.slice(0, limit) : list;
    }

    // ---------- Рендер вкладки «Мои ошибки» ----------

    let practice = null; // { queue: [entry], idx, ok, fail }

    function esc(t) {
        return String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function boxDots(box) {
        let out = '';
        for (let i = 0; i < 5; i++) out += `<span class="mist-dot ${i < box ? 'on' : ''}"></span>`;
        return out;
    }

    function render() {
        const body = document.getElementById('mistakesBody');
        if (!body) return;
        const all = storeAll();
        const entries = Object.values(all).sort((a, b) => (a.box - b.box) || (b.count - a.count));
        const learned = entries.filter((e) => (e.box || 0) >= LEARNED_BOX).length;
        const toPractice = entries.filter((e) => (e.box || 0) < LEARNED_BOX).length;

        if (practice) return renderPractice(body);

        body.innerHTML = `
            <div class="exam-intro">
                <h3>📖 Мои ошибки</h3>
                <p class="exam-sub">Сюда попадают ошибки из разговоров: офлайн-правила и исправления от ИИ.
                Отрабатывай их по принципу интервального повторения: верный ответ продвигает карточку,
                ошибка возвращает её в начало.</p>
                <div class="conv-metrics">
                    <div class="conv-metric"><div class="conv-metric-value">${entries.length}</div><div class="conv-metric-label">всего записей</div></div>
                    <div class="conv-metric"><div class="conv-metric-value">${learned}</div><div class="conv-metric-label">отработано</div></div>
                    <div class="conv-metric"><div class="conv-metric-value">${toPractice}</div><div class="conv-metric-label">к повторению</div></div>
                </div>
                <div class="placement-actions">
                    <button class="exam-start-btn" id="mistPracticeBtn" ${toPractice ? '' : 'disabled'}>🎯 Отработать (${toPractice})</button>
                    ${entries.length ? '<button class="audio-btn ghost" id="mistClearLearnedBtn">🧹 Убрать отработанные</button>' : ''}
                </div>
            </div>
            ${entries.length ? `
            <div class="mist-list">
                ${entries.map((e) => `
                <div class="mist-card ${e.source === 'ai' ? 'ai' : ''}">
                    <div class="mist-line"><span class="mist-wrong">✗ ${esc(e.wrong)}</span> → <span class="mist-right">✓ ${esc(e.right)}</span></div>
                    ${e.why ? `<div class="mist-why">${esc(e.why)}</div>` : ''}
                    <div class="mist-meta">
                        <span class="mist-source">${e.source === 'ai' ? '🤖 ИИ' : '⚙️ правило'}</span>
                        <span>×${e.count}</span>
                        <span class="mist-box">${boxDots(e.box || 0)}</span>
                        <span>${e.last}</span>
                        <button class="audio-btn ghost mist-del" data-mist-del="${e.id}" title="Удалить запись">🗑</button>
                    </div>
                </div>`).join('')}
            </div>` : `
            <div class="voice-warn">Пока пусто. Пройди разговор в «🗣 Свободном разговоре» — ошибки появятся здесь автоматически.</div>`}`;
    }

    function renderPractice(body) {
        const entry = practice.queue[practice.idx];
        if (!entry) {
            const total = practice.ok + practice.fail;
            const summary = `
                <div class="exam-result">
                    <div class="exam-avg">${practice.ok}</div>
                    <div class="exam-verdict">Отработка завершена: правильно ${practice.ok} из ${total}.</div>
                    <div class="dlg-actions">
                        <button class="exam-start-btn" id="mistListBtn">К списку ошибок</button>
                    </div>
                </div>`;
            practice = null;
            body.innerHTML = summary;
            return;
        }
        body.innerHTML = `
            <div class="exam-intro">
                <div class="dlg-head">
                    <button class="audio-btn ghost" id="mistListBtn">← Выйти</button>
                    <span class="dlg-progress-label">Карточка ${practice.idx + 1} из ${practice.queue.length} · верно ${practice.ok} / ошибок ${practice.fail}</span>
                </div>
                <div class="dlg-progress-bar"><div style="width:${(practice.idx / practice.queue.length) * 100}%"></div></div>
                <div class="mist-practice-prompt">Как сказать правильно?</div>
                <div class="mist-card"><div class="mist-line"><span class="mist-wrong">✗ ${esc(entry.wrong)}</span></div>
                ${entry.why ? `<div class="mist-why">${esc(entry.why)}</div>` : ''}</div>
                <div class="conv-answer-block">
                    <div class="conv-input-row">
                        <textarea id="mistAnswer" class="conv-input" rows="2" placeholder="Напиши правильную фразу…"></textarea>
                    </div>
                    <div class="dlg-actions">
                        <button class="answer-btn" id="mistCheckBtn">✅ Проверить</button>
                        <button class="audio-btn ghost" id="mistShowBtn">Показать ответ</button>
                    </div>
                    <div id="mistFeedback" class="exercise-feedback"></div>
                </div>
            </div>`;
    }

    // ---------- Роутер кликов ----------

    function checkAnswer() {
        if (!practice) return;
        const entry = practice.queue[practice.idx];
        const input = document.getElementById('mistAnswer');
        const fb = document.getElementById('mistFeedback');
        if (!fb) return;
        const given = norm(input ? input.value : '');
        const expected = norm(entry.right);
        const ok = !!given && given === expected;
        if (ok) {
            markRight(entry.id);
            bumpDrills();
            practice.ok += 1;
            fb.className = 'exercise-feedback ok';
            fb.textContent = 'Верно! Карточка продвинулась дальше.';
        } else {
            markWrong(entry.id);
            fb.className = 'exercise-feedback bad';
            fb.innerHTML = `Не совпадает. Правильно: <strong>${esc(entry.right)}</strong>`;
        }
        const holder = fb.parentElement || document.getElementById('mistakesBody');
        if (!document.getElementById('mistNextBtn')) {
            const next = document.createElement('button');
            next.className = 'exam-start-btn';
            next.id = 'mistNextBtn';
            next.textContent = 'Следующая карточка →';
            holder.appendChild(next);
        }
        const check = document.getElementById('mistCheckBtn');
        if (check) check.disabled = true;
    }

    function nextCard() {
        if (!practice) return;
        practice.idx += 1;
        render();
    }

    function handleClick(e) {
        if (e.target.closest('#mistPracticeBtn')) {
            const queue = forPractice(20);
            if (!queue.length) return true;
            practice = { queue: queue.map((x) => ({ ...x })), idx: 0, ok: 0, fail: 0 };
            render();
            return true;
        }
        if (!practice) {
            const del = e.target.closest('[data-mist-del]');
            if (del) { remove(del.dataset.mistDel); render(); return true; }
            if (e.target.closest('#mistClearLearnedBtn')) {
                const all = storeAll();
                Object.keys(all).forEach((id) => { if ((all[id].box || 0) >= LEARNED_BOX) delete all[id]; });
                saveAll(all);
                render();
                return true;
            }
            return false;
        }
        if (e.target.closest('#mistListBtn')) { practice = null; render(); return true; }
        if (e.target.closest('#mistCheckBtn')) { checkAnswer(); return true; }
        if (e.target.closest('#mistShowBtn')) {
            const entry = practice.queue[practice.idx];
            const fb = document.getElementById('mistFeedback');
            if (fb && entry) {
                fb.className = 'exercise-feedback';
                fb.innerHTML = `Правильный ответ: <strong>${esc(entry.right)}</strong> (карточка вернётся в начало — жми «Проверить», чтобы продолжить)`;
            }
            return true;
        }
        if (e.target.closest('#mistNextBtn')) { nextCard(); return true; }
        return false;
    }

    return {
        KEY, LEARNED_BOX,
        add, parseFix, recordFromConversation,
        markRight, markWrong, remove,
        count, learnedCount, drillsCount, bumpDrills, forPractice,
        norm, render, handleClick,
        isActive: () => !!practice,
    };
})();
