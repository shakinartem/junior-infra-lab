// UI платформы: курсы, уроки, терминал (для SysAdmin), упражнения, экзамены, XP.

const App = (() => {
    const XP_KEY = 'sysadmin-trainer-xp';
    const SOUND_KEY = 'sysadmin-trainer-sound';
    const LISTENED_KEY = 'sysadmin-trainer-listened';
    const COURSE_KEY = 'sysadmin-trainer-course';

    let session = Shell.createSession();
    let mode = 'lessons'; // 'lessons' | 'sandbox' (только для курса с терминалом)
    let currentCourseId = 'sysadmin';
    let currentDay = 1;
    let currentStep = 0;
    let historyIndex = -1;
    let savedInput = '';

    const els = {};

    function q(id) { return document.getElementById(id); }

    // ---------- Курсы ----------

    function courseList() {
        return (typeof COURSES !== 'undefined' && COURSES.length) ? COURSES
            : [{ id: 'sysadmin', icon: '⚙️', title: 'Linux / SysAdmin', type: 'terminal',
                 lessons: (typeof LESSONS !== 'undefined' ? LESSONS : []).concat(typeof LESSONS_ADVANCED !== 'undefined' ? LESSONS_ADVANCED : []) }];
    }

    function currentCourse() {
        return courseList().find((c) => c.id === currentCourseId) || courseList()[0];
    }

    function courseLessons() {
        return currentCourse().lessons || [];
    }

    function isTerminalCourse() {
        return currentCourse().type === 'terminal';
    }

    // У курса с терминалом сохраняем старый ключ прогресса (совместимость),
    // у остальных курсов — собственный ключ.
    function progressKey() {
        return currentCourseId === 'sysadmin' ? 'sysadmin-trainer-progress' : 'sysadmin-trainer-progress-' + currentCourseId;
    }

    function switchCourse(courseId) {
        if (!courseList().some((c) => c.id === courseId)) return;
        currentCourseId = courseId;
        try { localStorage.setItem(COURSE_KEY, courseId); } catch { /* ignore */ }
        // Открываем первый незавершённый шаг нового курса.
        currentDay = courseLessons().length ? courseLessons()[0].id : 1;
        currentStep = 0;
        const lesson = courseLessons().find((l) => l.id === currentDay);
        if (lesson) {
            for (let i = 0; i < lesson.steps.length; i++) {
                if (!isStepDone(currentDay, i)) { currentStep = i; break; }
            }
        }
        mode = 'lessons';
        document.body.classList.toggle('study-mode', !isTerminalCourse());
        updateCourseUI();
        updateModeUI();
        renderCoursePanel();
        // Входной контроль: если курс ещё не проверял уровень — предложить тест.
        maybeOpenPlacement();
    }

    function updateCourseUI() {
        const course = currentCourse();
        const badge = q('courseBadge');
        if (badge) {
            badge.textContent = `${course.icon} ${course.title}`;
            badge.title = course.subtitle || '';
        }
        const head = q('programHead');
        if (head) {
            head.textContent = isTerminalCourse()
                ? `Программа (${courseLessons().length} дней)`
                : `Программа (${courseLessons().length} уроков)`;
        }
        const label = isTerminalCourse() ? 'День' : 'Урок';
        document.body.dataset.dayLabel = label;
    }

    // Панель выбора курсов.
    function renderCoursePanel() {
        const grid = q('courseGrid');
        if (!grid) return;
        grid.innerHTML = courseList().map((c) => {
            const lessons = c.lessons || [];
            let done = 0;
            let total = 0;
            lessons.forEach((lesson) => {
                total += lesson.steps.length;
                lesson.steps.forEach((_, i) => {
                    if (isStepDoneFor(c.id, lesson.id, i)) done += 1;
                });
            });
            const pct = total ? Math.round((done / total) * 100) : 0;
            const active = c.id === currentCourseId;
            // Значок входного теста: уровень или приглашение пройти.
            let plBadge = '';
            if (c.placement && typeof Placement !== 'undefined') {
                const pres = Placement.loadResult(c.id);
                if (pres && !pres.skipped) {
                    plBadge = `<span class="course-placement-badge">🎯 ${pres.levelName}</span>`;
                } else if (!pres) {
                    plBadge = '<span class="course-placement-badge todo">🎯 входной тест</span>';
                }
            }
            return `
                <button class="course-card ${active ? 'active' : ''}" data-course="${c.id}" style="--course-accent:${c.accent || '#3b82f6'}">
                    <div class="course-card-head">
                        <span class="course-icon">${c.icon}</span>
                        <span class="course-title">${c.title}</span>
                        ${c.exam ? '<span class="course-exam-badge">🎓 экзамен</span>' : ''}
                        ${plBadge}
                    </div>
                    <div class="course-sub">${c.subtitle || ''}</div>
                    <div class="course-desc">${c.description || ''}</div>
                    <div class="course-progress">
                        <div class="course-progress-bar"><div style="width:${pct}%"></div></div>
                        <span>${done}/${total} · ${pct}%</span>
                    </div>
                </button>`;
        }).join('');
    }

    // Прогресс произвольного курса (для панели выбора).
    function isStepDoneFor(courseId, lessonId, stepIdx) {
        const key = courseId === 'sysadmin' ? 'sysadmin-trainer-progress' : 'sysadmin-trainer-progress-' + courseId;
        try {
            const p = JSON.parse(localStorage.getItem(key)) || {};
            return !!p[`d${lessonId}s${stepIdx}`];
        } catch { return false; }
    }

    // ---------- Прогресс ----------

    function loadProgress() {
        try {
            return JSON.parse(localStorage.getItem(progressKey())) || {};
        } catch { return {}; }
    }

    function saveProgress(p) {
        localStorage.setItem(progressKey(), JSON.stringify(p));
    }

    function stepKey(dayId, stepIdx) {
        return `d${dayId}s${stepIdx}`;
    }

    function isStepDone(dayId, stepIdx) {
        return !!loadProgress()[stepKey(dayId, stepIdx)];
    }

    function markStepDone(dayId, stepIdx) {
        const p = loadProgress();
        const key = stepKey(dayId, stepIdx);
        const wasDone = !!p[key];
        p[key] = true;
        saveProgress(p);

        // Шаг попадает в интервальное повторение (Review): успешное прохождение
        // двигает коробку вперёд. Подсказка/повторная попытка — «забыл», коробка в 0.
        if (!wasDone && typeof Review !== 'undefined') {
            const lesson = courseLessons().find((l) => l.id === dayId);
            const hardish = lesson && (stepIdx > 0 && (lesson.steps[stepIdx]._hintRevealed || lesson.steps[stepIdx]._hinted || lesson.steps[stepIdx]._hintRevealed));
            Review.touch(currentCourse().id, dayId, stepIdx, !hardish);
            updateReviewBadge();
            autosaveProgress();
        }

        // XP за шаг (+10) и за завершённый день (+50).
        if (!wasDone) {
            const lesson = courseLessons().find((l) => l.id === dayId);
            let bonus = 10;
            if (lesson && lesson.steps.every((_, i) => isStepDone(dayId, i) || i === stepIdx)) bonus += 50;
            addXp(bonus);
            playSuccessBeep();
            touchStreak();
            renderStatsPanel();
            renderCoursePanel();
        }
        renderLessonNav();
        updateXpChip();
    }

    // ---------- XP и достижения ----------

    function loadXp() {
        try {
            return JSON.parse(localStorage.getItem(XP_KEY)) || { xp: 0, listened: 0 };
        } catch { return { xp: 0, listened: 0 }; }
    }

    function saveXp(x) {
        localStorage.setItem(XP_KEY, JSON.stringify(x));
        updateXpChip();
    }

    function addXp(amount) {
        const x = loadXp();
        x.xp += amount;
        saveXp(x);
        updateXpChip();
    }

    function xpLevel(xp) {
        return Math.floor(xp / 100) + 1;
    }

    function updateXpChip() {
        if (!els.xpChip) return;
        const x = loadXp();
        els.xpChip.textContent = `${x.xp} XP · уровень ${xpLevel(x.xp)}`;
    }

    // Достижения вычисляются из прогресса, а не хранятся — их нельзя «сломать» импортом.
    const ACHIEVEMENTS = [
        { id: 'first-step', title: 'Первые шаги', icon: '🌱', check: (st) => st.done >= 1 },
        { id: 'files', title: 'Мастер файлов', icon: '📁', check: (st) => st.done >= 5 },
        { id: 'perms', title: 'Знаю права', icon: '🔐', check: (st) => st.done >= 10 },
        { id: 'processes', title: 'Охотник за процессами', icon: '⚙️', check: (st) => st.done >= 18 },
        { id: 'logs', title: 'Читатель логов', icon: '📜', check: (st) => st.done >= 26 },
        { id: 'services', title: 'Укротитель systemd', icon: '🛠️', check: (st) => st.done >= 32 },
        { id: 'network', title: 'Сетевик', icon: '🌐', check: (st) => st.done >= 39 },
        { id: 'docker', title: 'Контейнер-инженер', icon: '🐳', check: (st) => st.done >= 45 },
        { id: 'incident', title: 'Инспектор инцидентов', icon: '🚨', check: (st) => st.done >= 51 },
        { id: 'base-done', title: 'База закрыта', icon: '🎖️', check: (st) => st.done >= 56 },
        { id: 'scripts', title: 'Скриптер', icon: '✍️', check: (st) => st.done >= 61 },
        { id: 'text-tools', title: 'Текстовый хирург', icon: '🔎', check: (st) => st.done >= 67 },
        { id: 'users', title: 'Хозяин системы', icon: '👥', check: (st) => st.done >= 72 },
        { id: 'firewall', title: 'Страж периметра', icon: '🛡️', check: (st) => st.done >= 79 },
        { id: 'backups', title: 'Хранитель копий', icon: '💾', check: (st) => st.done >= 84 },
        { id: 'cron', title: 'Повелитель расписаний', icon: '⏰', check: (st) => st.done >= 89 },
        { id: 'trial', title: 'Испытание пройдено', icon: '🏆', check: (st) => st.done >= 96 },
        { id: 'all-done', title: 'Полный курс', icon: '👑', check: (st) => st.done >= 102 },
        { id: 'listener', title: 'Наушник-сисадмин', icon: '🎧', check: (st) => st.listened >= 10 },
        // Голосовые достижения.
        { id: 'voice-first', title: 'Первый голос', icon: '🎤', check: (st) => st.spoken >= 1 },
        { id: 'voice-ten', title: 'Говорю уверенно', icon: '🗣️', check: (st) => st.spoken >= 10 },
        { id: 'voice-clear', title: 'Чистая речь', icon: '💎', check: (st) => st.bestPron >= 90 },
        { id: 'interview', title: 'Собеседование сдано', icon: '🎓', check: (st) => st.examScore >= 50 },
        { id: 'interview-pro', title: 'Готов к интервью', icon: '🥇', check: (st) => st.examScore >= 80 },
        { id: 'streak-3', title: 'Три дня подряд', icon: '🔥', check: (st) => st.streak >= 3 },
        // Входные тесты, диалоги и широта охвата курсов.
        { id: 'placement', title: 'Уровень определён', icon: '🎯', check: (st) => st.placements >= 1 },
        { id: 'placement-five', title: 'Карта уровней', icon: '🧭', check: (st) => st.placements >= 5 },
        { id: 'dialogue-first', title: 'Первый диалог', icon: '💬', check: (st) => st.dialogues >= 1 },
        { id: 'dialogue-three', title: 'Собеседник', icon: '🗨️', check: (st) => st.dialogues >= 3 },
        { id: 'dialogue-pro', title: 'Свободная речь', icon: '🌟', check: (st) => st.bestDialogue >= 80 },
        { id: 'conv-first', title: 'Первая беседа', icon: '🗣️', check: (st) => st.conversations >= 1 },
        { id: 'conv-three', title: 'Три темы', icon: '🌍', check: (st) => st.conversations >= 3 },
        { id: 'conv-words', title: 'Сотни слов', icon: '📚', check: (st) => st.convWords >= 500 },
        { id: 'ai-talk', title: 'Разговор с нейросетью', icon: '🤖', check: (st) => st.aiTalked >= 1 },
        { id: 'mist-book', title: 'Словарь ошибок', icon: '📖', check: (st) => st.mistakeCount >= 10 },
        { id: 'mist-drills', title: 'Отработано', icon: '✅', check: (st) => st.mistakeLearned >= 5 },
        { id: 'explorer', title: 'Исследователь', icon: '🧭', check: (st) => st.coursesStarted >= 4 }
    ];

    function computeStats() {
        let done = 0;
        let daysComplete = 0;
        courseLessons().forEach((lesson) => {
            const { done: d, total } = dayProgress(lesson.id);
            done += d;
            if (d === total) daysComplete++;
        });
        const listened = (JSON.parse(localStorage.getItem(LISTENED_KEY)) || []).length;
        // Голосовая статистика.
        const pronScores = Object.values(loadPronScores());
        const spoken = pronScores.length;
        const bestPron = pronScores.length ? Math.max(...pronScores) : 0;
        const exam = loadExamResults();
        const examScore = exam ? exam.score : 0;
        // Входные тесты и диалоги (считаются по всем курсам).
        let placements = 0;
        if (typeof Placement !== 'undefined') {
            const summary = Placement.loadSummary();
            placements = Object.keys(summary).filter((id) => !summary[id].skipped).length;
        }
        let dialogues = 0;
        let bestDialogue = 0;
        if (typeof Dialogue !== 'undefined') {
            const dres = Dialogue.loadResults();
            const ids = Object.keys(dres);
            dialogues = ids.length;
            bestDialogue = ids.length ? Math.max(...ids.map((k) => dres[k].best || 0)) : 0;
        }
        // Свободные разговоры: темы, суммарные слова.
        let conversations = 0;
        let convWords = 0;
        if (typeof Conversation !== 'undefined') {
            const cres = Conversation.loadResults();
            const ids = Object.keys(cres);
            conversations = ids.length;
            convWords = ids.reduce((a, k) => a + (cres[k].words || 0), 0);
        }
        let aiTalked = 0;
        try { aiTalked = localStorage.getItem('sysadmin-trainer-ai-talked') === '1' ? 1 : 0; } catch { /* ignore */ }
        // Словарь ошибок: всего записей / отработано (box >= 3).
        let mistakeCount = 0;
        let mistakeLearned = 0;
        let mistakeDrills = 0;
        if (typeof Mistakes !== 'undefined') {
            mistakeCount = Mistakes.count();
            mistakeLearned = Mistakes.learnedCount();
            mistakeDrills = Mistakes.drillsCount();
        }
        // Сколько курсов вообще начато (есть хотя бы один пройденный шаг).
        let coursesStarted = 0;
        courseList().forEach((c) => {
            const started = (c.lessons || []).some((l) => l.steps.some((_, i) => isStepDoneFor(c.id, l.id, i)));
            if (started) coursesStarted += 1;
        });
        return {
            done, daysComplete, listened, spoken, bestPron, examScore,
            placements, dialogues, bestDialogue, coursesStarted, conversations, convWords, aiTalked,
            mistakeCount, mistakeLearned, mistakeDrills,
            streak: computeStreak(),
            totalSteps: courseLessons().reduce((a, l) => a + l.steps.length, 0),
        };
    }

    // Стрик: сколько дней подряд заходил и выполнял хотя бы один шаг.
    function computeStreak() {
        try {
            const data = JSON.parse(localStorage.getItem('sysadmin-trainer-streak')) || { days: [], count: 0 };
            return data.count || 0;
        } catch { return 0; }
    }

    function touchStreak() {
        try {
            const today = new Date().toISOString().slice(0, 10);
            const data = JSON.parse(localStorage.getItem('sysadmin-trainer-streak')) || { days: [], count: 0 };
            if (!data.days.includes(today)) {
                const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
                // Продолжаем серию, только если занимались вчера (или серия пустая).
                data.count = data.days.includes(yesterday) || data.days.length === 0 ? (data.count || 0) + 1 : 1;
                data.days.push(today);
                // Храним только последние 30 дней.
                data.days = data.days.slice(-30);
                localStorage.setItem('sysadmin-trainer-streak', JSON.stringify(data));
            }
        } catch { /* ignore */ }
    }

    // Top слабых тем: по записям повторения (где чаще «забыл») — рекомендация,
    // что стоит перечитать перед собеседованием.
    function renderWeakDiagnostics() {
        if (typeof Review === 'undefined') return '';
        const store = Review.load();
        const weak = Object.keys(store)
            .map((k) => ({ key: k, rec: store[k] }))
            .filter((e) => (e.rec.wrong || 0) > 0)
            .sort((a, b) => b.rec.wrong - a.rec.wrong)
            .slice(0, 3);
        if (!weak.length) return '';
        const rows = weak.map((e) => {
            const [courseId, rest] = e.key.split('|');
            const m = /d(\d+)s(\d+)/.exec(rest);
            const lesson = findLesson(courseId, m ? parseInt(m[1], 10) : 0);
            const step = lesson && m ? lesson.steps[parseInt(m[2], 10)] : null;
            const label = step ? step.title : rest;
            return `<div class="diag-row">↺ <b>${esc(label)}</b> — застреваешь (${e.rec.wrong}×)</div>`;
        }).join('');
        return `<div class="diag-block"><div class="diag-head">Стоит перечитать:</div>${rows}
            <button class="mini-btn" id="reviewBtnFromDiag">📖 Открыть повторение</button></div>`;
    }

    function renderStatsPanel() {
        if (!els.statsPanel) return;
        const x = loadXp();
        const st = computeStats();
        els.statsPanel.innerHTML = `
            <div class="xp-row"><strong>${x.xp} XP</strong><span>уровень ${xpLevel(x.xp)}</span></div>
            <div class="xp-row"><span>Шагов выполнено:</span><strong>${st.done}/${st.totalSteps}</strong></div>
            <div class="xp-row"><span>Дней завершено:</span><strong>${st.daysComplete}/${courseLessons().length}</strong></div>
            <div class="xp-row"><span>Фраз сказано:</span><strong>${st.spoken}${st.bestPron ? ' · лучший ' + st.bestPron + '%' : ''}</strong></div>
            <div class="xp-row"><span>Входных тестов:</span><strong>${st.placements}</strong></div>
            <div class="xp-row"><span>Диалогов пройдено:</span><strong>${st.dialogues}${st.bestDialogue ? ' · лучший ' + st.bestDialogue + '%' : ''}</strong></div>
            <div class="xp-row"><span>Разговоров на темы:</span><strong>${st.conversations} · слов ${st.convWords}</strong></div>
            <div class="xp-row"><span>Ошибок в словаре:</span><strong>${st.mistakeCount} · отработано ${st.mistakeLearned}</strong></div>
            <div class="xp-row"><span>Стрик:</span><strong>${st.streak} дн. 🔥</strong></div>
            ${renderWeakDiagnostics()}
            <div class="achievements-grid">
                ${ACHIEVEMENTS.map((a) => `
                    <div class="achievement ${a.check(st) ? 'unlocked' : ''}" title="${a.title}">
                        <span class="ach-icon">${a.icon}</span>
                    </div>
                `).join('')}
            </div>
        `;
    }

    // ---------- Повторение пройденного (SRS) ----------

    function updateReviewBadge() {
        const btn = document.getElementById('reviewBtn');
        if (!btn || typeof Review === 'undefined') return;
        const st = Review.stats();
        btn.textContent = st.due ? '📖 Повторение (' + st.due + ')' : '📖 Повторение';
    }

    function renderReviewPanel() {
        const body = document.getElementById('reviewBody');
        if (!body || typeof Review === 'undefined') return;
        const store = Review.load();
        const due = Review.dueEntries(store);
        if (!due.length) {
            body.innerHTML = '<div class="review-empty">Пока всё вспомнено 👍<br>Пройденные шаги вернутся сюда по расписанию, когда придёт время повторить.</div>';
            return;
        }
        // Разложить по курсам.
        const groups = {};
        due.forEach((k) => {
            const [courseId, rest] = k.split('|');
            if (!groups[courseId]) groups[courseId] = [];
            groups[courseId].push({ key: k, rec: store[k], rest });
        });
        const titles = { sysadmin: '⚙️ Linux / SysAdmin' };
        COURSES && COURSES.forEach((c) => { titles[c.id] = c.icon + ' ' + c.title; });

        const html = Object.keys(groups).map((courseId) => `
            <div class="review-group">
                <div class="review-group-head">${titles[courseId] || courseId}</div>
                ${groups[courseId].map(({ key, rec, rest }) => {
                    const m = /d(\d+)s(\d+)/.exec(rest);
                    const lessonId = m ? m[1] : '?';
                    const stepIdx = m ? m[2] : '?';
                    const lesson = findLesson(courseId, parseInt(lessonId, 10));
                    const title = lesson && lesson.steps[parseInt(stepIdx, 10)]
                        ? (courseId === 'sysadmin' ? 'День ' + lesson.id + ' · ' : 'Урок ' + lesson.id + ' · ') + lesson.steps[parseInt(stepIdx, 10)].title
                        : rest;
                    return `
                    <div class="review-item">
                        <span class="review-box">коробка ${rec.box || 0} · забывал ${rec.wrong || 0}×</span>
                        <div class="review-item-body">
                            <div class="review-item-title">${esc(title)}</div>
                            <div class="review-item-meta">показывать: ${new Date(rec.due).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</div>
                        </div>
                        <button class="mini-btn" data-review-open="${courseId}|${lessonId}|${stepIdx}">Открыть шаг</button>
                        <button class="mini-btn" data-review-forgot="${courseId}|${lessonId}|${stepIdx}">Забыл</button>
                    </div>`;
                }).join('')}
            </div>`).join('');
        body.innerHTML = html;

        // Открыть шаг курса (переключить курс, день/урок, шаг и показать задание).
        body.querySelectorAll('[data-review-open]').forEach((b) => {
            b.addEventListener('click', () => {
                const [courseId, lessonId, stepIdx] = b.dataset.reviewOpen.split('|');
                openStepForReview(courseId, parseInt(lessonId, 10), parseInt(stepIdx, 10), true);
            });
        });
        body.querySelectorAll('[data-review-forgot]').forEach((b) => {
            b.addEventListener('click', () => {
                const [courseId, lessonId, stepIdx] = b.dataset.reviewForgot.split('|');
                if (typeof Review !== 'undefined') {
                    Review.touch(courseId, parseInt(lessonId, 10), parseInt(stepIdx, 10), false);
                }
                renderReviewPanel();
                updateReviewBadge();
                termlessNotify('🔁 Записано как «забыл» — покажем снова завтра.');
            });
        });
    }

    function findLesson(courseId, lessonId) {
        const c = (COURSES || []).find((x) => x.id === courseId);
        return c && c.lessons ? c.lessons.find((l) => l.id === lessonId) : null;
    }

    function openStepForReview(courseId, lessonId, stepIdx, markRemembered) {
        // Переключиться на нужный курс и день/урок, открыть шаг.
        if (currentCourse().id !== courseId) {
            // switchCourse поднимает курс; для интервью/study курсов — тоже ок.
            try { switchCourse(courseId); } catch (e) { /* до открытия курсовой панели — просто смена id */ }
        }
        currentDay = lessonId;
        currentStep = stepIdx;
        mode = 'lessons';
        updateModeUI();
        renderLessonNav();
        renderSteps();
        showStepTask();
        if (markRemembered && typeof Review !== 'undefined') {
            Review.touch(courseId, lessonId, stepIdx, true);
            renderReviewPanel();
            updateReviewBadge();
        }
        const panel = q('reviewPanel');
        if (panel) panel.style.display = 'none';
        termlessNotify('📖 Повтори: ' + (findLesson(courseId, lessonId) ? findLesson(courseId, lessonId).title : 'шаг') + '. Как сформулируешь ответ?');
    }

    // ---------- Экспорт и импорт прогресса ----------

    // Экспорт/импорт ВСЕГО прогресса. Раньше файл содержал только три ключа
    // (уроки, XP, аудирование) — разговоры, экзамены, входные тесты, словарь ошибок,
    // стрик и голоса терялись при чистке браузера. Теперь снапшот снимаем по всему
    // префиксу: любые будущие ключи попадут в файл автоматически.
    const STORAGE_PREFIX = 'sysadmin-trainer-';

    function collectSnapshot() {
        const keys = {};
        try {
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && k.indexOf(STORAGE_PREFIX) === 0) keys[k] = localStorage.getItem(k);
            }
        } catch (e) { /* приватный режим — пустой снапшот */ }
        return keys;
    }

    // ---------- Автосохранение прогресса на диск (через локальный мост) ----------
    // Раз в несколько секунд после изменений отправляем снапшот на 127.0.0.1:8891,
    // мост кладёт его в trainer-progress.json рядом с проектом. Если браузер потом
    // очистят — прогресс можно вернуть кнопкой «♻ Восстановить» без ручного экспорта.

    let autosaveTimer = null;
    let lastAutosaveAt = 0;

    function bridgeBase() {
        return (typeof AI !== 'undefined' && AI.BASE) ? AI.BASE : 'http://127.0.0.1:8891';
    }

    function autosaveProgress(force) {
        const now = Date.now();
        if (!force && now - lastAutosaveAt < 5000) {
            // Не чаще раза в 5 секунд: следующий вызов отложим.
            if (!autosaveTimer) autosaveTimer = setTimeout(() => { autosaveTimer = null; autosaveProgress(true); }, 5000);
            return;
        }
        lastAutosaveAt = now;
        const snapshot = {
            app: 'sysadmin-trainer',
            version: 2,
            date: new Date().toISOString(),
            build: (document.querySelector('meta[name="trainer-build"]') || {}).content || '',
            keys: collectSnapshot(),
        };
        fetch(bridgeBase() + '/api/progress', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ snapshot }),
        }).catch(() => { /* мост не запущен — не мешаем работе */ });
    }

    // Кнопка восстановления показывается, если локально пусто, а на диске снапшот есть.
    function checkRestoreAvailable() {
        const btn = document.getElementById('restoreBtn');
        if (!btn) return;
        const localSteps = Object.keys(loadProgress()).length;
        if (localSteps > 0) { btn.style.display = 'none'; return; }
        fetch(bridgeBase() + '/api/progress')
            .then((r) => r.json())
            .then((d) => {
                if (d && d.ok && d.exists) {
                    btn.style.display = '';
                    btn.title = 'Найдено автосохранение от ' + (d.modified || '?') + ' — восстановить прогресс';
                }
            })
            .catch(() => { /* мост недоступен — кнопку не показываем */ });
    }

    function restoreFromDisk() {
        fetch(bridgeBase() + '/api/progress')
            .then((r) => r.json())
            .then((d) => {
                if (!d || !d.ok || !d.snapshot) { termLine('❌ Автосохранение не найдено.', 'term-err'); return; }
                const keys = (d.snapshot && d.snapshot.keys) || {};
                let restored = 0;
                Object.keys(keys).forEach((k) => {
                    if (k.indexOf('sysadmin-trainer-') !== 0) return;
                    try { if (typeof keys[k] === 'string') { localStorage.setItem(k, keys[k]); restored++; } } catch (e) { /* ignore */ }
                });
                if (!restored) { termLine('❌ В автосохранении нет данных тренажёра.', 'term-err'); return; }
                termLine('✅ Прогресс восстановлен из автосохранения (' + restored + ' ключей). Страница перезагрузится.', 'term-ok');
                setTimeout(() => location.reload(), 1200);
            })
            .catch(() => termLine('❌ Мост недоступен (127.0.0.1:8891) — автосохранение читается только локально.', 'term-err'));
    }

    function exportProgress() {
        const keys = collectSnapshot();
        const data = {
            app: 'sysadmin-trainer',
            version: 2,
            date: new Date().toISOString(),
            build: (document.querySelector('meta[name="trainer-build"]') || {}).content || '',
            // Совместимость со старыми файлами: те же поля в том же виде.
            progress: loadProgress(),
            xp: loadXp(),
            listened: JSON.parse(localStorage.getItem(LISTENED_KEY) || '[]'),
            keys,
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        const stamp = new Date().toISOString().slice(0, 10);
        a.download = 'sysadmin-trainer-progress-' + stamp + '.json';
        a.click();
        URL.revokeObjectURL(a.href);
        const count = Object.keys(keys).length;
        if (typeof termlessNotify === 'function') termlessNotify('📦 Экспортировано ключей: ' + count);
    }

    function importProgress(file) {
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const data = JSON.parse(reader.result);
                let restored = 0;
                if (data.keys && typeof data.keys === 'object') {
                    // Формат v2: все ключи по префиксу.
                    Object.keys(data.keys).forEach((k) => {
                        if (k.indexOf(STORAGE_PREFIX) !== 0) return; // чужие ключи не трогаем
                        const v = data.keys[k];
                        if (typeof v !== 'string') return;
                        try { localStorage.setItem(k, v); restored++; } catch (e) { /* ignore */ }
                    });
                } else {
                    // Формат v1 (старые файлы): только три поля.
                    if (data.progress) { localStorage.setItem(PROGRESS_KEY, JSON.stringify(data.progress)); restored++; }
                    if (data.xp) { localStorage.setItem(XP_KEY, JSON.stringify(data.xp)); restored++; }
                    if (data.listened) { localStorage.setItem(LISTENED_KEY, JSON.stringify(data.listened)); restored++; }
                }
                if (!restored) {
                    termLine('❌ В файле нет данных тренажёра (нужен экспорт из этой платформы).', 'term-err');
                    return;
                }
                bootTerminal('Прогресс импортирован: ключей — ' + restored + '.');
                updateModeUI();
                updateXpChip();
                renderStatsPanel();
                autosaveProgress(true);
                termLine('✅ Прогресс восстановлен из файла (' + restored + ' ключей). Страница перезагрузится, чтобы всё применить.', 'term-ok');
                setTimeout(() => location.reload(), 1200);
            } catch (e) {
                termLine('❌ Не удалось прочитать файл: ' + e.message, 'term-err');
            }
        };
        reader.readAsText(file);
    }

    // ---------- Звук ----------

    let audioCtx = null;
    function playSuccessBeep() {
        try {
            if (!isSoundOn()) return;
            if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.frequency.value = 880;
            osc.type = 'sine';
            gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.25);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.25);
        } catch { /* аудио может быть недоступно — это не мешает работе */ }
    }

    function isSoundOn() {
        try {
            const v = localStorage.getItem(SOUND_KEY);
            return v === null || v === 'on';
        } catch { return true; }
    }

    function toggleSound() {
        localStorage.setItem(SOUND_KEY, isSoundOn() ? 'off' : 'on');
        const btn = q('soundToggle');
        if (btn) btn.textContent = isSoundOn() ? '🔔' : '🔕';
    }

    // ---------- Экзамен курса ----------

    // ---------- Экзамен курса и входное тестирование ----------

    // Панель #examPanel используется двумя движками: экзаменом и входным тестом.
    function setExamHeaders(kind) {
        const title = q('examPanelTitle');
        const tip = q('examPanelTip');
        if (!title || !tip) return;
        if (kind === 'placement') {
            title.textContent = '🎯 Входное тестирование';
            tip.textContent = 'Определяет уровень и стартовый урок. Один ответ на вопрос, есть кнопка «Не знаю».';
        } else {
            title.textContent = '🎓 Экзамен';
            tip.textContent = 'Одна попытка на вопрос, без подсказок. Итог — по секциям.';
        }
    }

    function startCourseExam() {
        const course = currentCourse();
        if (!course.exam) return;
        const panel = q('examPanel');
        panel.style.display = 'block';
        setExamHeaders('exam');
        Exam.start(course.id, course.exam);
    }

    function openPlacementPanel() {
        const course = currentCourse();
        if (!course.placement || typeof Placement === 'undefined') return;
        const panel = q('examPanel');
        panel.style.display = 'block';
        setExamHeaders('placement');
        Placement.start(course.id, course.placement);
    }

    // Предложить входной тест, если курс его ещё не проходил (в том числе не пропускал).
    function maybeOpenPlacement() {
        const course = currentCourse();
        if (!course.placement || typeof Placement === 'undefined') return;
        if (Placement.loadResult(course.id)) return;
        openPlacementPanel();
    }

    // Отметить все уроки до startLessonId как пройденные (по результатам теста).
    function skipLessonsBefore(startLessonId) {
        const p = loadProgress();
        courseLessons().forEach((lesson) => {
            if (lesson.id < startLessonId) {
                lesson.steps.forEach((_, i) => { p[stepKey(lesson.id, i)] = true; });
            }
        });
        saveProgress(p);
        renderLessonNav();
        renderStatsPanel();
        renderCoursePanel();
    }

    // Перейти к рекомендованному уроку (skip = отметить предыдущие пройденными).
    function placementGo(skip) {
        const course = currentCourse();
        if (typeof Placement === 'undefined') return;
        const res = Placement.loadResult(course.id);
        if (!res) return;
        if (skip && res.startLesson > 1) skipLessonsBefore(res.startLesson);
        currentDay = res.startLesson;
        const lesson = courseLessons().find((l) => l.id === currentDay);
        if (lesson) {
            currentStep = 0;
            for (let i = 0; i < lesson.steps.length; i++) {
                if (!isStepDone(currentDay, i)) { currentStep = i; break; }
            }
        }
        mode = 'lessons';
        q('examPanel').style.display = 'none';
        Placement.reset();
        updateModeUI();
        termlessNotify(`✅ Старт: ${isTerminalCourse() ? 'день' : 'урок'} ${currentDay} — ${lesson ? lesson.title : ''}`);
    }

    // ---------- Диалоги и свободные разговоры ----------

    let talkTab = 'scenarios'; // 'scenarios' | 'topics' | 'mistakes'

    function switchTalkTab(kind) {
        talkTab = kind;
        const scenTab = q('tabScenarios');
        const topTab = q('tabTopics');
        const mistTab = q('tabMistakes');
        if (scenTab) scenTab.classList.toggle('active', kind === 'scenarios');
        if (topTab) topTab.classList.toggle('active', kind === 'topics');
        if (mistTab) mistTab.classList.toggle('active', kind === 'mistakes');
        const dList = q('dialogueList');
        const dBody = q('dialogueBody');
        const cList = q('convList');
        const cBody = q('convBody');
        const mBody = q('mistakesBody');
        if (dList) dList.style.display = kind === 'scenarios' ? '' : 'none';
        if (cList) cList.style.display = kind === 'topics' ? '' : 'none';
        if (mBody) mBody.style.display = kind === 'mistakes' ? '' : 'none';
        // Ошибки рендера показываем явно, а не пустотой.
        try {
            if (kind === 'topics') {
                if (dBody) dBody.innerHTML = '';
                if (typeof Conversation !== 'undefined') Conversation.renderList();
            } else {
                if (cBody) cBody.innerHTML = '';
            }
            if (kind === 'mistakes' && typeof Mistakes !== 'undefined') Mistakes.render();
            if (kind === 'scenarios' && typeof Dialogue !== 'undefined' && !Dialogue.isActive()) Dialogue.renderList();
        } catch (err) {
            const holder = kind === 'topics' ? cList : (kind === 'mistakes' ? mBody : dList);
            if (holder) {
                holder.innerHTML = '<div class="voice-warn">⚠️ Не удалось отрисовать список: ' + String(err && err.message || err) +
                    '<br><button class="audio-btn" id="talkReloadBtn">🔄 Обновить страницу</button></div>';
            }
        }
    }

    // Строка «Голос ИИ» в панели диалогов: выбор голоса, проверка, озвучка вкл/выкл.
    function renderTalkVoiceRow() {
        const sel = q('dlgVoiceSelect');
        if (!sel) return;
        const voices = (typeof Speech !== 'undefined') ? Speech.listVoices('en') : [];
        const saved = (typeof Speech !== 'undefined' && Speech.voiceInfo()) ? Speech.voiceInfo().en : null;
        if (!voices.length) {
            sel.innerHTML = '<option>голосов нет — установи их в Windows</option>';
            sel.disabled = true;
        } else {
            // Нейронные голоса Microsoft (Online/Natural) — первыми и с пометкой.
            const kindOf = (v) => (typeof Speech.voiceKindOf === 'function' ? Speech.voiceKindOf(v) : 'local');
            const sorted = voices.slice().sort((a, b) => {
                const ka = kindOf(a) === 'natural' ? 0 : 1;
                const kb = kindOf(b) === 'natural' ? 0 : 1;
                return ka - kb || a.name.localeCompare(b.name);
            });
            // Если выбран локальный, а нейронный есть — автоматически берём нейронный.
            const natural = sorted.find((v) => kindOf(v) === 'natural');
            if (natural && (!saved || !sorted.some((v) => v.name === saved && kindOf(v) === 'natural'))) {
                Speech.setVoiceByName(natural.name, 'en');
            }
            const current = (Speech.voiceInfo() && Speech.voiceInfo().en) || saved;
            sel.innerHTML = sorted.map((v) =>
                `<option value="${v.name}" ${v.name === current ? 'selected' : ''}>${v.name}${kindOf(v) === 'natural' ? ' — нейронный ✓' : ''}</option>`).join('');
            sel.disabled = false;
        }
        const toggle = q('dlgSpeakToggle');
        if (toggle) {
            let speakOn = true;
            try { speakOn = localStorage.getItem('sysadmin-trainer-dialogue-speak') !== 'off'; } catch { /* ignore */ }
            toggle.checked = speakOn;
        }
        const hint = q('dlgVoiceHint');
        if (hint && typeof Speech !== 'undefined' && Speech.voiceQuality) {
            const vq = Speech.voiceQuality();
            if (vq.en === 'natural') {
                hint.textContent = 'Выбран нейронный голос — звучит живо ✓';
                hint.className = 'ai-meta voice-ok-inline';
            } else if (vq.suggestEdge) {
                hint.textContent = 'Голоса локальные (звучат механически). Для «живого» голоса открой тренажёр в Microsoft Edge — там нейронные Online (Natural).';
                hint.className = 'ai-meta';
            } else {
                hint.textContent = '';
            }
        }
        const status = q('dlgBridgeStatus');
        if (status) {
            if (typeof AI !== 'undefined' && AI.status().ok) {
                status.textContent = '🤖 ИИ: подключён' + (AI.status().model ? ' (' + AI.status().model + ')' : '');
                status.className = 'ai-meta voice-ok-inline';
            } else {
                status.textContent = '🤖 ИИ-мост не запущен (python serve.py) — свободная беседа недоступна';
                status.className = 'ai-meta';
            }
        }
    }

    // Самопроверка разговора: голос, микрофон, мост и модель — чтобы не гадать,
    // почему «не разговаривает». Результат показывается прямо в панели.
    function renderDiag(lines) {
        return '<div class="voice-warn" style="border-color:rgba(34,211,238,.45)"><strong>🔍 Проверка связи</strong><br>' +
            lines.map((l) => String(l).replace(/&/g, '&amp;').replace(/</g, '&lt;')).join('<br>') + '</div>';
    }

    function runTalkSelfTest() {
        const box = q('talkDiag');
        if (!box) return;
        const lines = [];
        const stamp = (document.querySelector('meta[name="trainer-build"]') || {}).content || '?';
        const appSrc = (document.querySelector('script[src*="app.js"]') || {}).src || '';
        const ver = (appSrc.match(/\?v=(.+)$/) || [])[1] || '?';
        lines.push(`Сборка: ${stamp} · скрипт: ${ver}`);
        box.innerHTML = renderDiag(lines);

        const done = (fn) => { box.innerHTML = renderDiag(lines); if (fn) fn(); };

        // 1) Голоса
        const voices = (typeof Speech !== 'undefined') ? Speech.listVoices('en') : [];
        const info = (typeof Speech !== 'undefined' && Speech.voiceInfo) ? Speech.voiceInfo() : { en: null };
        lines.push(voices.length
            ? `✅ Английских голосов: ${voices.length}; сейчас выбран: ${info.en || '—'}`
            : '❌ Английских голосов нет — установи их в Windows (Параметры → Время и язык → Речь)');
        done();

        // 2) Озвучка (пробуем сказать и ждём факта старта)
        const speakTest = new Promise((resolve) => {
            if (typeof Speech === 'undefined' || !Speech.isSupported()) { resolve({ unsupported: true }); return; }
            Speech.speak('Talk trainer voice test one two three.', 'en');
            const t0 = Date.now();
            const iv = setInterval(() => {
                const st = (Speech.getLastStatus && Speech.getLastStatus()) || { started: false };
                if (st.started || st.error || Date.now() - t0 > 2500) { clearInterval(iv); resolve(st); }
            }, 150);
        });

        // 3) Микрофон (4 секунды на попытку)
        const micTest = new Promise((resolve) => {
            if (typeof Mic === 'undefined' || !Mic.isSupported()) { resolve({ unsupported: true }); return; }
            let finished = false;
            const finish = (v) => { if (!finished) { finished = true; resolve(v); } };
            try {
                Mic.start({
                    lang: 'en-US',
                    onEnd: (t) => finish({ text: t || '' }),
                    onError: (err) => finish({ error: err }),
                });
            } catch (e) { finish({ error: String(e && e.message || e) }); }
            setTimeout(() => { try { Mic.stop(); } catch (e) { /* ignore */ } finish({ timeout: true }); }, 4000);
        });

        // 4) Мост и модель
        const bridgeTest = (async () => {
            if (typeof AI === 'undefined') return { error: 'модуль ИИ не загружен' };
            const st = await AI.check(true);
            if (!st.ok) return { error: st.error || 'мост недоступен' };
            const t0 = Date.now();
            const r = await AI.chat([{ role: 'user', content: 'Say exactly: OK' }], { maxTokens: 8 });
            return r.ok
                ? { ok: true, model: st.model, sec: ((Date.now() - t0) / 1000).toFixed(1), text: (r.text || '').trim().slice(0, 40) }
                : { error: r.error };
        })();

        speakTest.then((st) => {
            if (st.unsupported) lines.push('❌ Браузер не поддерживает синтез речи');
            else if (st.started) lines.push('✅ Озвучка стартовала — звук должен идти');
            else if (st.error) lines.push(`❌ Озвучка: ошибка «${st.error}» — попробуй другой голос`);
            else lines.push('❌ Озвучка не стартовала: браузер требует клик по «▶ Прослушать» или голос не загрузился');
            done();
            return micTest;
        }).then((res) => {
            if (res.unsupported) lines.push('❌ Распознавание речи недоступно (нужен Chrome или Edge)');
            else if (res.text) lines.push(`✅ Микрофон: распознано «${res.text.slice(0, 60)}»`);
            else if (res.error) {
                const notes = {
                    'not-allowed': 'доступ к микрофону запрещён — разреши его для сайта',
                    'no-speech': 'речи не было — говори ближе к микрофону',
                    'network': 'распознавание требует интернета (звук обрабатывает сервис браузера)',
                    'audio-capture': 'микрофон не найден в системе',
                };
                lines.push(`❌ Микрофон: ${res.error}` + (notes[res.error] ? ` — ${notes[res.error]}` : ''));
            } else lines.push('❌ Микрофон: за 4 секунды ничего не распознано — проверь микрофон в системе');
            done();
            return bridgeTest;
        }).then((r) => {
            if (r.error) lines.push(`❌ Мост/модель: ${r.error}`);
            else lines.push(`✅ Мост: ${r.model}; модель ответила за ${r.sec} с: «${r.text}»`);
            done(() => termlessNotify('🔍 Проверка завершена — результат в панели разговоров'));
        });
    }

    function openDialoguePanel() {
        const panel = q('dialoguePanel');
        if (!panel) return;
        panel.style.display = 'block';
        renderTalkVoiceRow();
        // Для языковых курсов сразу открываем свободный разговор.
        const langCourse = ['english', 'esperanto'].includes(currentCourseId);
        switchTalkTab(langCourse ? 'topics' : talkTab);
    }

    // ---------- Награды от движков (UX: XP за тесты, диалоги, отработку) ----------

    function rewardPlacement() {
        addXp(20);
        renderStatsPanel();
        renderCoursePanel();
    }

    function rewardDialogue(avg) {
        addXp(avg >= 70 ? 40 : 20);
        renderStatsPanel();
    }

    function rewardDrill(score) {
        if (score >= 90) addXp(1);
        renderStatsPanel();
    }

    function rewardMistakeDrill(ok) {
        if (ok) addXp(2);
        renderStatsPanel();
    }

    function notifyMistakes(count) {
        renderStatsPanel();
        renderCoursePanel();
        if (typeof termlessNotify === 'function') {
            termlessNotify('📖 В словарь ошибок добавлено: ' + count + ' — вкладка «📖 Мои ошибки» в разговорах');
        }
    }

    // Разговор: XP за реплику и за завершённый разговор с разбором.
    function rewardConversationTurn(score) {
        addXp(score >= 60 ? 5 : 2);
    }

    function rewardConversation(avg, words, aiMode) {
        addXp(avg >= 70 ? 50 : 30);
        if (words >= 100) addXp(10);
        // Факт разговора с настоящей моделью — для достижения «🤖 Разговор с нейросетью».
        if (aiMode) {
            try { localStorage.setItem('sysadmin-trainer-ai-talked', '1'); } catch { /* ignore */ }
        }
        renderStatsPanel();
    }

    // ---------- Аудирование, микрофон и устный экзамен ----------

    const PRON_KEY = 'sysadmin-trainer-pronunciation';
    const EXAM_KEY = 'sysadmin-trainer-exam-results';

    let micTarget = null;   // { type: 'phrase', idx } | { type: 'exam', qIdx } | null
    let micLiveText = '';

    function loadPronScores() {
        try { return JSON.parse(localStorage.getItem(PRON_KEY)) || {}; } catch { return {}; }
    }

    function savePronScores(scores) {
        localStorage.setItem(PRON_KEY, JSON.stringify(scores));
    }

    function loadExamResults() {
        try { return JSON.parse(localStorage.getItem(EXAM_KEY)) || null; } catch { return null; }
    }

    // Панель аудирования: фразы с прослушиванием и микрофоном + устный экзамен.
    function renderAudioPanel() {
        if (!els.audioList) return;
        const listened = JSON.parse(localStorage.getItem(LISTENED_KEY)) || [];
        const phrases = (typeof AUDIO_PHRASES !== 'undefined' ? AUDIO_PHRASES : []);
        const pron = loadPronScores();
        const micOk = (typeof Mic !== 'undefined') && Mic.isSupported();

        const diag = Speech.diagnose();
        const enVoices = Speech.listVoices('en');
        const ruVoices = Speech.listVoices('ru');
        const rate = Speech.getRate();

        // Блок скорости и теста голоса.
        const rateBlock = `
            <div class="voice-row">
                <label for="rateSlider">Скорость чтения:</label>
                <input type="range" id="rateSlider" class="rate-slider" min="0.6" max="1.3" step="0.05" value="${rate}">
                <span class="rate-value" id="rateValue">${rate.toFixed(2)}×</span>
                <label class="read-commands-label">
                    <input type="checkbox" id="readCommands" ${readCommandsEnabled() ? 'checked' : ''}>
                    проговаривать команды в теории
                </label>
                <button class="audio-btn" id="voiceTestBtn" title="Проверить озвучку">🔊 Тест</button>
            </div>`;

        // Выбор голосов EN/RU.
        let voiceBlock = '';
        if (!diag.ok) {
            voiceBlock = `<div class="voice-warn">⚠️ ${diag.message}</div>`;
        } else {
            if (!diag.hasEnglish) {
                voiceBlock += `<div class="voice-warn">⚠️ ${diag.message}</div>`;
            }
            voiceBlock += rateBlock;
            if (enVoices.length) {
                const savedEn = getSavedVoice('en');
                voiceBlock += `
                    <div class="voice-row">
                        <label for="voiceSelectEn">Голос EN:</label>
                        <select id="voiceSelectEn" class="voice-select">
                            ${enVoices.map((v) => `<option value="${v.name}" ${v.name === savedEn ? 'selected' : ''}>${v.name} (${v.lang})</option>`).join('')}
                        </select>
                    </div>`;
            }
            if (ruVoices.length) {
                const savedRu = getSavedVoice('ru');
                voiceBlock += `
                    <div class="voice-row">
                        <label for="voiceSelectRu">Голос RU:</label>
                        <select id="voiceSelectRu" class="voice-select">
                            ${ruVoices.map((v) => `<option value="${v.name}" ${v.name === savedRu ? 'selected' : ''}>${v.name} (${v.lang})</option>`).join('')}
                        </select>
                    </div>`;
            }
        }

        // Качество голоса: нейронный Microsoft (Online Natural) или локальный.
        if (diag.ok && typeof Speech.voiceQuality === 'function') {
            const q = Speech.voiceQuality();
            if (q.en === 'natural' || q.ru === 'natural') {
                voiceBlock += `<div class="voice-ok">🔊 Нейронный голос: ${q.en === 'natural' ? q.enName : q.ruName} — звучит живо ✓</div>`;
            } else if (q.suggestEdge) {
                voiceBlock += `<div class="voice-warn">💡 Сейчас голоса локальные (звучат механически). В <strong>Microsoft Edge</strong> доступны нейронные голоса «Microsoft … Online (Natural)»: открой тренажёр в Edge — он выберет их сам, выбирать ничего не нужно.</div>`;
            }
        }

        // Предупреждение, если микрофон недоступен.
        if (!micOk) {
            voiceBlock += `<div class="voice-warn">🎤 Микрофон недоступен: браузер не поддерживает распознавание речи
                (нужен Chrome или Edge и интернет). Пока доступны только прослушивание и отметки.</div>`;
        }

        // Блок устного экзамена.
        const examResults = loadExamResults();
        const examBlock = `
            <div class="exam-block">
                <div class="exam-head">
                    <h3>🎓 Устный экзамен: собеседование на английском</h3>
                    <p class="exam-sub">Система задаёт вопрос голосом — ты отвечаешь в микрофон. Балл считается по ключевым словам ответа.
                    ${examResults ? `Прошлый результат: <strong>${examResults.score}%</strong> (${examResults.date}).` : 'Ещё не сдавал.'}</p>
                    <button class="exam-start-btn" id="examStartBtn" ${micOk ? '' : 'disabled'}>${examResults ? 'Пройти заново' : 'Начать экзамен'}</button>
                </div>
                <div id="examArea" class="exam-area"></div>
            </div>`;

        // Живая расшифровка и оценка текущей попытки.
        const micLiveBlock = micTarget ? `
            <div class="mic-live" id="micLive">
                <div class="mic-live-head">
                    <span class="mic-pulse"></span> Слушаю… говори в микрофон
                </div>
                <div class="mic-live-text" id="micLiveText">${micLiveText || '…'}</div>
                <button class="audio-btn" id="micStopBtn">Остановить</button>
            </div>` : '';

        const phrasesHtml = phrases.map((p, idx) => {
            const score = pron[idx];
            const scoreBadge = (score !== undefined)
                ? `<span class="pron-score ${score >= 80 ? 'good' : score >= 50 ? 'mid' : 'bad'}">${score}%</span>`
                : '';
            const isTarget = micTarget && micTarget.type === 'phrase' && micTarget.idx === idx;
            return `
            <div class="audio-phrase ${listened.includes(idx) ? 'listened' : ''} ${isTarget ? 'mic-active' : ''}">
                <div class="audio-texts">
                    <div class="audio-en">${p.en} ${scoreBadge}</div>
                    <div class="audio-ru">${p.ru}</div>
                </div>
                <div class="audio-actions">
                    <button class="audio-btn" data-speak-en="${idx}" title="Прослушать EN">▶ EN</button>
                    <button class="audio-btn slow" data-speak-en-slow="${idx}" title="Медленно">🐢</button>
                    <button class="audio-btn" data-speak-ru="${idx}" title="Прослушать RU">▶ RU</button>
                    ${micOk ? `<button class="audio-btn mic" data-mic="${idx}" title="Повтори в микрофон — проверка произношения">${isTarget ? '⏹' : '🎤'}</button>` : ''}
                    <button class="audio-btn mark" data-listen-mark="${idx}" title="Отметить отработанной">${listened.includes(idx) ? '✔' : '○'}</button>
                </div>
            </div>`;
        }).join('');

        els.audioList.innerHTML = voiceBlock + micLiveBlock + examBlock + phrasesHtml;

        const c = q('audioCount');
        if (c) {
            const scored = Object.keys(pron).length;
            c.textContent = `${listened.length}/${phrases.length} отработано · ${scored} с оценкой произношения`;
        }
    }

    // ---------- Микрофон: повторение фраз ----------

    function startPhraseMic(idx) {
        const phrases = (typeof AUDIO_PHRASES !== 'undefined' ? AUDIO_PHRASES : []);
        const phrase = phrases[idx];
        if (!phrase) return;

        // Повторное нажатие на активную фразу — стоп.
        if (micTarget && micTarget.type === 'phrase' && micTarget.idx === idx) {
            Mic.stop();
            micTarget = null;
            micLiveText = '';
            renderAudioPanel();
            return;
        }

        micTarget = { type: 'phrase', idx };
        micLiveText = '';
        renderAudioPanel();
        Speech.stop();

        Mic.start({
            lang: 'en-US',
            onInterim: (text) => {
                micLiveText = text;
                const el = q('micLiveText');
                if (el) el.textContent = text || '…';
            },
            onEnd: (finalText) => {
                micTarget = null;
                micLiveText = '';
                const score = Mic.scorePronunciation(phrase.en, finalText);
                const scores = loadPronScores();
                // Храним лучший результат по фразе.
                scores[idx] = Math.max(scores[idx] || 0, score);
                savePronScores(scores);
                addXp(score >= 80 ? 10 : score >= 50 ? 5 : 0);
                renderAudioPanel();
                // Показываем развёрнутый фидбек в первом фразовом блоке.
                const el = q('micResult');
                if (el) el.textContent = '';
            },
            onError: (err) => {
                micTarget = null;
                micLiveText = '';
                renderAudioPanel();
                showMicError(err);
            }
        });
    }

    function showMicError(err) {
        const area = q('examArea') || els.audioList;
        if (!area) return;
        const notes = {
            'not-allowed': 'Доступ к микрофону запрещён. Разреши микрофон для этой страницы в настройках браузера (иконка замка слева от адреса).',
            'no-speech': 'Речь не распознана — тишина. Говори ближе к микрофону и чуть громче.',
            'network': 'Распознавание речи требует интернет-соединения (звук обрабатывает сервис браузера).',
            'audio-capture': 'Микрофон не найден. Проверь, что он подключён и не занят другой программой.',
        };
        const msg = notes[err] || ('Ошибка распознавания: ' + err);
        const div = document.createElement('div');
        div.className = 'voice-warn';
        div.textContent = '🎤 ' + msg;
        els.audioList.prepend(div);
        setTimeout(() => div.remove(), 8000);
    }

    // ---------- Устный экзамен ----------

    let examState = null; // { qIdx, answers: [{q, transcript, score, found, missed}], startedAt }

    function startExam() {
        examState = { qIdx: 0, answers: [] };
        renderExamArea();
        askExamQuestion();
    }

    // Система задаёт вопрос голосом.
    function askExamQuestion() {
        if (!examState) return;
        const q = Mic.EXAM_QUESTIONS[examState.qIdx];
        if (!q) return;
        Speech.speak(q.question, 'en', { chunk: true });
        renderExamArea();
    }

    function answerExamQuestion() {
        if (!examState) return;
        const q = Mic.EXAM_QUESTIONS[examState.qIdx];
        if (!q) return;

        micTarget = { type: 'exam', qIdx: examState.qIdx };
        micLiveText = '';
        renderExamArea();
        Speech.stop();

        Mic.start({
            lang: 'en-US',
            onInterim: (text) => {
                micLiveText = text;
                const el = q('micLiveText');
                if (el) el.textContent = text || '…';
            },
            onEnd: (finalText) => {
                micTarget = null;
                micLiveText = '';
                const check = Mic.scoreKeywords(q.keywords, finalText);
                examState.answers.push({
                    topic: q.topic,
                    question: q.question,
                    transcript: finalText,
                    score: check.score,
                    found: check.found,
                    missed: check.missed,
                });
                examState.qIdx += 1;
                addXp(check.score >= 60 ? 15 : 5);
                renderExamArea();
            },
            onError: (err) => {
                micTarget = null;
                micLiveText = '';
                renderExamArea();
                showMicError(err);
            }
        });
    }

    function finishExam() {
        if (!examState) return;
        const answers = examState.answers;
        const avg = answers.length ? Math.round(answers.reduce((a, x) => a + x.score, 0) / answers.length) : 0;
        const result = {
            score: avg,
            date: new Date().toISOString().slice(0, 10),
            answers: answers.map((a) => ({ topic: a.topic, score: a.score })),
        };
        localStorage.setItem(EXAM_KEY, JSON.stringify(result));
        addXp(avg >= 70 ? 50 : 20);
        renderExamArea();
    }

    function renderExamArea() {
        const area = q('examArea');
        if (!area || !examState) { if (area) area.innerHTML = ''; return; }

        const questions = Mic.EXAM_QUESTIONS;
        const total = questions.length;
        const idx = examState.qIdx;

        // Экзамен завершён: показываем итоговую таблицу.
        if (idx >= total && examState.answers.length) {
            const answers = examState.answers;
            const avg = Math.round(answers.reduce((a, x) => a + x.score, 0) / answers.length);
            const verdict = avg >= 80 ? '🏆 Отличный результат — уровень уверенного общения'
                : avg >= 60 ? '👍 Хороший результат — ты можешь объясниться'
                : avg >= 40 ? '📚 Средний уровень — повтори фразы и попробуй снова'
                : '🔄 Начальный уровень — пройди аудирование и повтори экзамен';
            area.innerHTML = `
                <div class="exam-result">
                    <div class="exam-avg">${avg}%</div>
                    <div class="exam-verdict">${verdict}</div>
                    <table class="exam-table">
                        <tr><th>Тема</th><th>Балл</th></tr>
                        ${answers.map((a) => `<tr><td>${a.topic}</td><td>${a.score}%</td></tr>`).join('')}
                    </table>
                    <button class="exam-start-btn" id="examRetryBtn">Пройти заново</button>
                </div>`;
            // Пояснение по слабым темам.
            const weak = answers.filter((a) => a.score < 50).map((a) => a.topic);
            if (weak.length) {
                const tip = document.createElement('div');
                tip.className = 'voice-warn';
                tip.textContent = '🎯 Подтяни темы: ' + weak.join(', ') + ' — вернись к фразам и повтори их вслух.';
                area.appendChild(tip);
            }
            return;
        }

        const q = questions[idx];
        const last = examState.answers[examState.answers.length - 1];
        const isRecording = micTarget && micTarget.type === 'exam';

        area.innerHTML = `
            <div class="exam-progress">
                Вопрос ${idx + 1} из ${total}
                <div class="exam-progress-bar"><div style="width:${(idx / total) * 100}%"></div></div>
            </div>
            <div class="exam-question">
                <div class="exam-question-text">${q.question}</div>
                <div class="exam-topic">Тема: ${q.topic}</div>
            </div>
            ${last && last.transcript !== undefined && !isRecording ? `
                <div class="exam-last-answer">
                    <div class="exam-answer-score ${last.score >= 60 ? 'good' : 'bad'}">${last.score}%</div>
                    <div class="exam-answer-detail">
                        <div class="exam-answer-text">«${last.transcript || '(тишина)'}»</div>
                        ${last.found.length ? `<div class="exam-found">✓ ${last.found.join(', ')}</div>` : ''}
                        ${last.missed.length ? `<div class="exam-missed">✗ ${last.missed.join(', ')}</div>` : ''}
                    </div>
                </div>` : ''}
            ${isRecording ? `
                <div class="mic-live">
                    <div class="mic-live-head"><span class="mic-pulse"></span> Слушаю… отвечай по-английски</div>
                    <div class="mic-live-text" id="micLiveText">${micLiveText || '…'}</div>
                    <button class="audio-btn" id="micStopBtn">Остановить</button>
                </div>` : `
                <div class="exam-actions">
                    <button class="exam-answer-btn" id="examAnswerBtn">🎤 Ответить</button>
                    <button class="audio-btn" id="examRepeatBtn">🔁 Повторить вопрос</button>
                    ${idx + 1 < total ? `<button class="audio-btn ghost" id="examSkipBtn">Пропустить</button>` : ''}
                </div>`}
        `;
    }

    // Роутер кликов по экзамену (вызывается из общего делегированного обработчика).
    function handleExamClick(e) {
        if (e.target.closest('#examStartBtn') || e.target.closest('#examRetryBtn')) { startExam(); return true; }
        if (e.target.closest('#examAnswerBtn')) { answerExamQuestion(); return true; }
        if (e.target.closest('#examRepeatBtn')) { askExamQuestion(); return true; }
        if (e.target.closest('#examSkipBtn')) {
            if (examState) {
                examState.answers.push({ topic: Mic.EXAM_QUESTIONS[examState.qIdx].topic, question: Mic.EXAM_QUESTIONS[examState.qIdx].question, transcript: '', score: 0, found: [], missed: Mic.EXAM_QUESTIONS[examState.qIdx].keywords });
                examState.qIdx += 1;
                renderExamArea();
            }
            return true;
        }
        if (e.target.closest('#micStopBtn')) {
            Mic.stop();
            return true;
        }
        return false;
    }

    function getSavedVoice(lang) {
        try { return localStorage.getItem('sysadmin-trainer-voice-' + lang); } catch { return null; }
    }

    function readCommandsEnabled() {
        try { return localStorage.getItem('sysadmin-trainer-read-commands') === 'on'; } catch { return false; }
    }

    // Тестовая фраза: проверяем, что выбранный голос реально звучит.
    function testVoice() {
        Speech.speak('The service is running. Check the logs and restart the container.', 'en');
    }

    // Озвучка теории урока: готовим текст (символы, команды) и читаем по предложениям.
    function speakStepTheory() {
        const lesson = courseLessons().find((l) => l.id === currentDay);
        const step = lesson.steps[currentStep];
        if (!step) return;
        if (Speech.isSpeaking()) {
            Speech.stop();
            return;
        }
        const text = Speech.prepareTheory(step.theory, readCommandsEnabled());
        Speech.speak(text, 'ru', { chunk: true });
    }


    function dayProgress(dayId) {
        const lesson = courseLessons().find((l) => l.id === dayId);
        const done = lesson.steps.filter((_, i) => isStepDone(dayId, i)).length;
        return { done, total: lesson.steps.length };
    }

    // ---------- Терминал ----------

    function termLine(text, cls) {
        const div = document.createElement('div');
        div.className = 'term-line' + (cls ? ' ' + cls : '');
        div.textContent = text;
        els.termOutput.appendChild(div);
        els.termScroll.scrollTop = els.termScroll.scrollHeight;
    }

    // Эхо-строка «приглашение + введённая команда» в выводе терминала.
    function termEcho(promptText, command) {
        const div = document.createElement('div');
        div.className = 'term-line term-echo-line';
        const p = document.createElement('span');
        p.className = 'term-prompt';
        p.textContent = promptText + ' ';
        div.appendChild(p);
        const c = document.createElement('span');
        c.textContent = command;
        div.appendChild(c);
        els.termOutput.appendChild(div);
        els.termScroll.scrollTop = els.termScroll.scrollHeight;
    }

    function updatePromptLabel() {
        if (els.termPromptLabel) els.termPromptLabel.textContent = Shell.prompt(session).trimEnd();
    }

    function clearTerminal() {
        els.termOutput.innerHTML = '';
    }

    function bootTerminal(banner) {
        clearTerminal();
        termLine('Добро пожаловать в тренажёр srv-lab!', 'term-boot');
        termLine('Это виртуальный сервер с файлами, сервисами и Docker.', 'term-boot');
        termLine('Введи help — список команд. Стрелки ↑/↓ — история. Tab — автодополнение.', 'term-boot');
        if (banner) termLine(banner, 'term-boot');
    }

    function showStepTask() {
        const lesson = courseLessons().find((l) => l.id === currentDay);
        const step = lesson.steps[currentStep];
        if (!step) return;
        const dayLabel = isTerminalCourse() ? 'День' : 'Урок';
        const hardBadge = lesson.hard ? '<span class="hard-badge">🔥 испытание — подсказки отключены</span>' : '';
        els.taskTitle.innerHTML = `<span class="task-day">${dayLabel} ${lesson.id}</span> ${step.title} ${hardBadge}`;
        els.taskTheory.innerHTML = step.theory;

        if (isTerminalCourse()) {
            // Технический курс: задача в терминале + чипы команд.
            els.taskText.innerHTML = `<strong>Задача:</strong> ${step.task}`;
            const revealed = step._hintRevealed;
            const chips = lesson.hard && !revealed
                ? '<button class="cmd-chip hint-reveal" id="hintRevealBtn">💡 Показать подсказку (−5 XP)</button>'
                : (step.commands || []).map((c) =>
                    `<button class="cmd-chip" data-cmd="${c.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}">${c}</button>`).join('');
            els.taskCommands.innerHTML = chips;

            // Письменный шаг: кроме команд нужно составить текст (runbook, разбор, план).
            // Проверка офлайн по критериям; ИИ-разбор — дополнительная кнопка, если мост жив.
            if (step.written) {
                const holder = document.createElement('div');
                holder.className = 'exercise-holder written-holder';
                els.taskCommands.appendChild(holder);
                const already = isStepDone(lesson.id, currentStep);
                if (already) {
                    holder.innerHTML = '<div class="exercise-done-note">✓ Письменное задание этого шага уже зачтено.</div>';
                    const again = document.createElement('button');
                    again.className = 'answer-btn secondary';
                    again.textContent = 'Написать заново';
                    again.addEventListener('click', () => startStepWritten(lesson, currentStep, holder));
                    holder.appendChild(again);
                } else {
                    startStepWritten(lesson, currentStep, holder);
                }
            }
        } else {
            // Учебный курс: цель урока + упражнения.
            els.taskText.innerHTML = step.goal ? `<strong>Цель шага:</strong> ${step.goal}` : (step.task ? `<strong>Задание:</strong> ${step.task}` : '');
            els.taskCommands.innerHTML = '';
            const holder = document.createElement('div');
            holder.className = 'exercise-holder';
            els.taskCommands.appendChild(holder);

            if (isStepDone(lesson.id, currentStep)) {
                holder.innerHTML = '<div class="exercise-done-note">✓ Упражнения этого шага уже выполнены. Можно перейти дальше или пройти заново.</div>';
                const again = document.createElement('button');
                again.className = 'answer-btn secondary';
                again.textContent = 'Пройти заново';
                again.addEventListener('click', () => startStepExercises(lesson, currentStep, holder));
                holder.appendChild(again);
            } else {
                startStepExercises(lesson, currentStep, holder);
            }
        }

        // Кнопка озвучки теории (для всех курсов).
        const listenBtn = els.taskTitle.querySelector('.speak-theory');
        if (!listenBtn) {
            const btn = document.createElement('button');
            btn.className = 'speak-theory';
            btn.textContent = '🔊';
            btn.title = 'Прослушать теорию (русский)';
            btn.addEventListener('click', speakStepTheory);
            els.taskTitle.appendChild(btn);
        }
    }

    // Запустить упражнения шага учебного курса.
    function startStepExercises(lesson, stepIdx, holder) {
        const step = lesson.steps[stepIdx];
        const exerciseLang = currentCourse().id === 'esperanto' ? 'eo' : 'en';
        const prepared = (step.exercises || []).map((ex) => ({ lang: ex.lang || exerciseLang, ...ex }));
        Exercise.renderList(holder, prepared, () => {
            markStepDone(lesson.id, stepIdx);
            termlessNotify('✅ Шаг пройден!');
            if (stepIdx < lesson.steps.length - 1) {
                currentStep = stepIdx + 1;
            }
            renderSteps();
            showStepTask();
        }, (doneCount, total) => {
            const counter = holder.querySelector('.exercise-counter');
            if (counter) counter.textContent = `Упражнение ${doneCount} из ${total}`;
        });
    }

    // Запустить письменное задание терминального шага.
    function startStepWritten(lesson, stepIdx, holder) {
        const step = lesson.steps[stepIdx];
        const w = step.written || {};
        const ex = {
            type: 'written',
            prompt: w.prompt || step.task,
            criteria: w.criteria || [],
            minWords: w.minWords || 25,
            threshold: w.threshold === undefined ? 0.75 : w.threshold,
            forbid: w.forbid || [],
            answer: w.sample || '',
            placeholder: w.placeholder || '',
        };
        Exercise.render(holder, ex, (res) => {
            if (!res.ok) return;
            markStepDone(lesson.id, stepIdx);
            termlessNotify('✅ Письменное задание зачтено: ' + res.score + '% критериев');
            if (stepIdx < lesson.steps.length - 1) currentStep = stepIdx + 1;
            renderSteps();
            showStepTask();
        }, { showAnswerHint: false });
    }

    // Уведомление для учебных курсов (терминал скрыт — показываем всплывашку).
    function termlessNotify(text) {
        const div = document.createElement('div');
        div.className = 'toast-note';
        div.textContent = text;
        document.body.appendChild(div);
        setTimeout(() => div.remove(), 2600);
    }

    function renderLessonNav() {
        els.lessonNav.innerHTML = courseLessons().map((lesson) => {
            const { done, total } = dayProgress(lesson.id);
            const active = lesson.id === currentDay && mode === 'lessons';
            const complete = done === total;
            return `
                <button class="day-item ${active ? 'active' : ''} ${complete ? 'complete' : ''}" data-day="${lesson.id}">
                    <span class="day-num">${lesson.id}</span>
                    <span class="day-title">${lesson.title}</span>
                    <span class="day-progress">${done}/${total}</span>
                </button>
            `;
        }).join('');
    }

    function renderSteps() {
        if (mode !== 'lessons' && isTerminalCourse()) {
            els.stepsPanel.innerHTML = '<p class="hint">Режим песочницы: уроки скрыты. Переключись на «Уроки», чтобы продолжить программу.</p>';
            return;
        }
        const lesson = courseLessons().find((l) => l.id === currentDay);
        if (!lesson) { els.stepsPanel.innerHTML = ''; return; }
        els.stepsPanel.innerHTML = `
            <h3 class="steps-head">${lesson.title}</h3>
            <p class="steps-goal">${lesson.goal}</p>
            <ol class="steps-list">
                ${lesson.steps.map((s, i) => {
                    const done = isStepDone(lesson.id, i);
                    const active = i === currentStep;
                    return `<li class="step-item ${done ? 'done' : ''} ${active ? 'active' : ''}" data-step="${i}">
                        <span class="step-marker">${done ? '✓' : i + 1}</span>
                        <span class="step-title">${s.title}</span>
                    </li>`;
                }).join('')}
            </ol>
        `;
    }

    function updateModeUI() {
        const terminal = isTerminalCourse();
        // Для учебных курсов терминал и песочница не нужны.
        q('modeSandbox').style.display = terminal ? '' : 'none';
        q('terminal').style.display = terminal ? '' : 'none';
        q('dockerHint').style.display = terminal ? '' : 'none';
        q('servicesHint').style.display = terminal ? '' : 'none';
        q('resetMachine').style.display = terminal ? '' : 'none';
        q('modeLessons').classList.toggle('active', terminal ? mode === 'lessons' : true);
        q('modeSandbox').classList.toggle('active', mode === 'sandbox');
        els.taskCard.style.display = (!terminal || mode === 'lessons') ? '' : 'none';
        // Кнопка экзамена курса — только если у курса есть экзамен.
        const examBtn = q('courseExamBtn');
        if (examBtn) examBtn.style.display = currentCourse().exam ? '' : 'none';
        // Кнопка входного теста: показывает уровень, если он уже определён.
        const plBtn = q('placementBtn');
        if (plBtn) {
            const course = currentCourse();
            plBtn.style.display = course.placement ? '' : 'none';
            if (course.placement && typeof Placement !== 'undefined') {
                const pres = Placement.loadResult(course.id);
                plBtn.textContent = pres && !pres.skipped ? `🎯 ${pres.levelName}` : '🎯 Тест уровня';
            }
        }
        renderLessonNav();
        renderSteps();
        if (!terminal || mode === 'lessons') showStepTask();
        renderStatsPanel();
        renderCoursePanel();
    }

    // ---------- Выполнение команд ----------

    function executeCommand(raw) {
        const line = raw.trim();
        if (!line) {
            termEcho(Shell.prompt(session).trimEnd(), '');
            return;
        }
        // Эхо команды с текущим приглашением.
        termEcho(Shell.prompt(session).trimEnd(), line);

        // Сессия не должна теряться даже после сбоя: тишина в ответ на команду —
        // худший вариант, поэтому любая ошибка выполнения видна в самом терминале.
        if (!session) session = Shell.createSession();
        session.lastCmd = line;

        let res;
        try {
            res = Shell.run(session, line);
        } catch (err) {
            const where = (err && err.stack ? String(err.stack).split('\n')[1] : '').trim();
            termLine('⚠ Ошибка выполнения команды: ' + (err && err.message ? err.message : err), 'term-err');
            if (where) termLine('  ' + where, 'term-err');
            termLine('  Это баг тренажёра, а не твоя ошибка — скажи, на каком шаге это случилось.', 'term-err');
            session.lastOut = [];
            updatePromptLabel();
            return;
        }
        session.lastOut = (res.lines || []).map((l) => l.text);

        if (res.clear) {
            clearTerminal();
        }

        (res.lines || []).forEach((l) => termLine(l.text, l.err ? 'term-err' : ''));

        if (res.reset) {
            // Сброс виртуальной машины.
            session = Shell.createSession();
            bootTerminal('Машина перезапущена в исходное состояние.');
            refreshDockerHint();
        }

        updatePromptLabel();

        // Проверка задачи урока.
        if (mode === 'lessons') {
            const lesson = courseLessons().find((l) => l.id === currentDay);
            const step = lesson.steps[currentStep];
            if (step && step.verify) {
                let verdict = null;
                try {
                    verdict = step.verify(session, line, session.lastOut);
                } catch (err) {
                    verdict = 'Ошибка проверки: ' + err.message;
                }
                if (verdict === null) {
                    markStepDone(lesson.id, currentStep);
                    termLine('✅ Задача выполнена!', 'term-ok');
                    // Переход к следующему шагу.
                    if (currentStep < lesson.steps.length - 1) {
                        currentStep += 1;
                        showStepTask();
                        renderSteps();
                        termLine(`→ Следующий шаг: ${lesson.steps[currentStep].title}`, 'term-next');
                    } else {
                        renderSteps();
                        termLine('🎉 День завершён! Выбери следующий день слева.', 'term-ok');
                    }
                } else if (typeof verdict === 'string') {
                    // Мягкая подсказка: один раз на шаг.
                    if (!step._hinted) {
                        step._hinted = true;
                        termLine('💡 ' + verdict, 'term-hint');
                    }
                }
            }
        }
    }

    function refreshDockerHint() {
        // Обновить подсказку о состоянии контейнеров в шапке.
        const up = session.containers.filter((c) => c.status.startsWith('Up')).length;
        q('dockerHint').textContent = `контейнеров запущено: ${up}/${session.containers.length}`;
        const svcUp = Object.values(session.services).filter((s) => s.active).length;
        q('servicesHint').textContent = `сервисов активно: ${svcUp}/${Object.keys(session.services).length}`;
    }

    // ---------- События ----------

    function bind() {
        const input = els.termInput;

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const val = input.value;
                input.value = '';
                executeCommand(val);
                historyIndex = -1;
                savedInput = '';
                refreshDockerHint();
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                const h = session.history;
                if (!h.length) return;
                if (historyIndex === -1) { savedInput = input.value; historyIndex = h.length; }
                historyIndex = Math.max(0, historyIndex - 1);
                input.value = h[historyIndex] || '';
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                const h = session.history;
                if (historyIndex === -1) return;
                historyIndex += 1;
                if (historyIndex >= h.length) {
                    historyIndex = -1;
                    input.value = savedInput;
                } else {
                    input.value = h[historyIndex];
                }
            } else if (e.key === 'Tab') {
                e.preventDefault();
                const completion = Shell.complete(session, input.value);
                if (completion !== null) {
                    if (!/\s/.test(completion)) input.value = completion;
                    else termLine(completion, 'term-hint');
                }
            }
        });

        // Клик по всему терминалу возвращает фокус в input.
        els.termScroll.addEventListener('click', () => input.focus());

        // Клик по чипу команды — вставляет в input и фокусирует.
        document.addEventListener('click', (e) => {
            // Кнопка «показать подсказку» в режиме испытания: −5 XP и раскрытие чипов.
            if (e.target.closest('#hintRevealBtn')) {
                const lesson = courseLessons().find((l) => l.id === currentDay);
                const step = lesson.steps[currentStep];
                step._hintRevealed = true;
                addXp(-5);
                showStepTask();
                return;
            }
            // Кнопки аудирования.
            const speakEn = e.target.closest('[data-speak-en]');
            if (speakEn) {
                const p = (typeof AUDIO_PHRASES !== 'undefined' ? AUDIO_PHRASES : [])[parseInt(speakEn.dataset.speakEn, 10)];
                if (p) Speech.speak(p.en, 'en');
                return;
            }
            const speakEnSlow = e.target.closest('[data-speak-en-slow]');
            if (speakEnSlow) {
                const p = (typeof AUDIO_PHRASES !== 'undefined' ? AUDIO_PHRASES : [])[parseInt(speakEnSlow.dataset.speakEnSlow, 10)];
                if (p) Speech.speak(p.en, 'en', { rate: 0.6 });
                return;
            }
            const speakRu = e.target.closest('[data-speak-ru]');
            if (speakRu) {
                const p = (typeof AUDIO_PHRASES !== 'undefined' ? AUDIO_PHRASES : [])[parseInt(speakRu.dataset.speakRu, 10)];
                if (p) Speech.speak(p.ru, 'ru');
                return;
            }
            const listenMark = e.target.closest('[data-listen-mark]');
            if (listenMark) {
                const idx = parseInt(listenMark.dataset.listenMark, 10);
                const list = JSON.parse(localStorage.getItem(LISTENED_KEY)) || [];
                if (list.includes(idx)) {
                    const i = list.indexOf(idx);
                    list.splice(i, 1);
                } else {
                    list.push(idx);
                }
                localStorage.setItem(LISTENED_KEY, JSON.stringify(list));
                renderAudioPanel();
                renderStatsPanel();
                return;
            }
            // Тест голоса из панели аудирования.
            if (e.target.closest('#voiceTestBtn')) {
                testVoice();
                return;
            }
            // Микрофон: повторение фразы.
            const micBtn = e.target.closest('[data-mic]');
            if (micBtn) {
                startPhraseMic(parseInt(micBtn.dataset.mic, 10));
                return;
            }
            // Кнопки устного экзамена (собеседование SysAdmin).
            if (handleExamClick(e)) return;
            // Панель курсов: открыть/закрыть.
            if (e.target.closest('#courseToggle')) {
                const panel = q('coursePanel');
                const visible = panel.style.display === 'block';
                panel.style.display = visible ? 'none' : 'block';
                if (!visible) renderCoursePanel();
                return;
            }
            if (e.target.closest('#courseClose')) {
                q('coursePanel').style.display = 'none';
                return;
            }
            // Выбор курса из панели.
            const courseCard = e.target.closest('[data-course]');
            if (courseCard) {
                switchCourse(courseCard.dataset.course);
                q('coursePanel').style.display = 'none';
                return;
            }
            // Экзамен курса (английский, эсперанто, python, пентест, и т.д.).
            if (e.target.closest('#courseExamBtn')) {
                startCourseExam();
                return;
            }
            // Входное тестирование: открыть, начать, ответить, перейти к результату.
            if (e.target.closest('#placementBtn')) {
                openPlacementPanel();
                return;
            }
            if (e.target.closest('#placementBeginBtn')) {
                const pst = Placement.getState();
                if (pst) { pst.phase = 'question'; Placement.render(); }
                return;
            }
            if (e.target.closest('#placementNextBtn')) {
                Placement.advance();
                const pst = Placement.getState();
                if (pst && pst.phase === 'done') rewardPlacement();
                return;
            }
            if (e.target.closest('#placementDontKnowBtn')) {
                Placement.skipQuestion();
                const pst = Placement.getState();
                if (pst && pst.phase === 'done') rewardPlacement();
                return;
            }
            if (e.target.closest('#placementSkipTestBtn')) {
                Placement.skipTest();
                renderCoursePanel();
                return;
            }
            if (e.target.closest('#placementAgainBtn')) {
                openPlacementPanel();
                return;
            }
            if (e.target.closest('#placementGoBtn')) {
                placementGo(false);
                return;
            }
            if (e.target.closest('#placementSkipLessonsBtn')) {
                placementGo(true);
                return;
            }
            // Разговоры: панель, вкладки и все кнопки внутри.
            // Кнопка «ИИ-беседа»: сразу открыть разговоры и начать свободную беседу с ИИ.
            if (e.target.closest('#aiTalkBtn')) {
                q('examPanel').style.display = 'none';
                openDialoguePanel();
                const proceed = (aiOk) => {
                    renderTalkVoiceRow();
                    if (typeof Conversation !== 'undefined' && aiOk) {
                        Conversation.start('ai-free');
                        Conversation.begin(8);   // сразу в разговор, без лишнего клика
                    } else {
                        if (typeof AI !== 'undefined' && !AI.status().ok) {
                            const note = document.createElement('div');
                            note.className = 'voice-warn';
                            note.textContent = '🤖 ИИ-мост не отвечает — свободная беседа недоступна. Остальные темы работают.';
                            const list = q('dialogueList');
                            if (list) list.prepend(note);
                        }
                        switchTalkTab('scenarios');
                    }
                };
                if (typeof AI !== 'undefined' && !AI.status().checked) {
                    AI.check().then(() => proceed(AI.status().ok));
                } else {
                    proceed(typeof AI !== 'undefined' && AI.status().ok);
                }
                return;
            }
            if (e.target.closest('#dialogueBtn')) {
                const dpanel = q('dialoguePanel');
                const dvisible = dpanel.style.display === 'block';
                if (dvisible) {
                    dpanel.style.display = 'none';
                    Dialogue.close();
                    Conversation.close();
                } else {
                    openDialoguePanel();
                }
                return;
            }
            if (e.target.closest('#dialogueClose')) {
                q('dialoguePanel').style.display = 'none';
                Dialogue.close();
                Conversation.close();
                return;
            }
            if (e.target.closest('#talkReloadBtn')) { location.reload(); return; }
            if (e.target.closest('#talkDiagBtn')) { runTalkSelfTest(); return; }
            if (e.target.closest('#dlgVoiceTestBtn')) {
                Speech.speak('Hello! This is my voice. Ready to talk?', 'en');
                return;
            }
            if (e.target.closest('#tabScenarios')) { switchTalkTab('scenarios'); return; }
            if (e.target.closest('#tabTopics')) { switchTalkTab('topics'); return; }
            if (e.target.closest('#tabMistakes')) { switchTalkTab('mistakes'); return; }
            // После любого клика в панели разговоров синхронизируем чекбокс субтитров:
        // их можно переключить и кнопкой «CC» в живом режиме.
        if (typeof Conversation !== 'undefined' && Conversation.handleClick(e)) {
            syncCaptionsToggle();
            return true;
        }
        if (typeof Dialogue !== 'undefined' && Dialogue.handleClick(e)) return;
            if (typeof Conversation !== 'undefined' && Conversation.handleClick(e)) return;
            if (typeof Mistakes !== 'undefined' && Mistakes.handleClick(e)) return;
            // Из отчёта разговора — сразу к отработке ошибок.
            if (e.target.closest('#convMistakesBtn')) {
                switchTalkTab('mistakes');
                return;
            }
            // Управление экзаменационным оверлеем.
            if (e.target.closest('#examBeginBtn')) {
                const st = Exam.getState();
                const body = q('examBody');
                // Первый вопрос: перевести движок из intro в question и отрисовать.
                if (st) { st.phase = 'question'; Exam.render(); }
                return;
            }
            if (e.target.closest('#examNextBtn')) {
                Exam.advance();
                return;
            }
            if (e.target.closest('#examAgainBtn')) {
                startCourseExam();
                return;
            }
            if (e.target.closest('#examPanelClose')) {
                q('examPanel').style.display = 'none';
                Exam.reset();
                Placement.reset();
                return;
            }
            const chip = e.target.closest('.cmd-chip');
            if (chip) {
                input.value = chip.dataset.cmd;
                input.focus();
                return;
            }
            const dayItem = e.target.closest('.day-item');
            if (dayItem) {
                currentDay = parseInt(dayItem.dataset.day, 10);
                const lesson = courseLessons().find((l) => l.id === currentDay);
                // Открываем первый невыполненный шаг.
                currentStep = 0;
                for (let i = 0; i < lesson.steps.length; i++) {
                    if (!isStepDone(currentDay, i)) { currentStep = i; break; }
                    if (i === lesson.steps.length - 1) currentStep = i;
                }
                lesson.steps.forEach((s) => { s._hinted = false; s._hintRevealed = false; });
                // Сценарные дни (испытания) подготавливают машину: например, «сломанный релиз».
                // Применяем один раз за сессию и только если день ещё не завершён.
                if (typeof lesson.setup === 'function' && !lesson._setupApplied) {
                    const allDone = lesson.steps.every((_, i) => isStepDone(lesson.id, i));
                    if (!allDone) {
                        lesson.setup(session);
                        termLine('⚠️ Сцена: машина приведена в состояние инцидента. Диагностируй и почини.', 'term-hint');
                    }
                    lesson._setupApplied = true;
                    refreshDockerHint();
                    updatePromptLabel();
                }
                mode = 'lessons';
                updateModeUI();
                return;
            }
            const stepItem = e.target.closest('.step-item');
            if (stepItem) {
                currentStep = parseInt(stepItem.dataset.step, 10);
                const lesson = courseLessons().find((l) => l.id === currentDay);
                lesson.steps.forEach((s) => { s._hinted = false; });
                showStepTask();
                renderSteps();
                return;
            }
        });

        q('modeLessons').addEventListener('click', () => { mode = 'lessons'; updateModeUI(); });
        q('modeSandbox').addEventListener('click', () => { mode = 'sandbox'; updateModeUI(); });

        q('resetMachine').addEventListener('click', () => {
            if (confirm('Перезапустить виртуальную машину? Все изменения в файлах и сервисах сбросятся (прогресс уроков сохранится).')) {
                session = Shell.createSession();
                bootTerminal('Машина перезапущена в исходное состояние.');
                updatePromptLabel();
                refreshDockerHint();
            }
        });

        q('resetProgress').addEventListener('click', () => {
            if (confirm('Сбросить прогресс уроков?')) {
                localStorage.removeItem(PROGRESS_KEY);
                currentDay = 1;
                currentStep = 0;
                updateModeUI();
                bootTerminal('Прогресс сброшен.');
                updatePromptLabel();
            }
        });

        // Переключение дней кнопками «продолжить»/«начать» в шапке.
        q('continueBtn').addEventListener('click', () => {
            mode = 'lessons';
            updateModeUI();
        });

        // Аудирование: открытие/закрытие панели.
        const audioToggle = q('audioToggle');
        if (audioToggle) {
            audioToggle.addEventListener('click', () => {
                const panel = q('audioPanel');
                const visible = panel.style.display === 'block';
                panel.style.display = visible ? 'none' : 'block';
                if (!visible) renderAudioPanel();
            });
        }
        const audioClose = q('audioClose');
        if (audioClose) {
            audioClose.addEventListener('click', () => {
                q('audioPanel').style.display = 'none';
                Speech.stop();
            });
        }

        // Звук успеха.
        const soundToggle = q('soundToggle');
        if (soundToggle) {
            soundToggle.addEventListener('click', toggleSound);
            soundToggle.textContent = isSoundOn() ? '🔔' : '🔕';
        }

        // Экспорт и импорт прогресса.
        // Восстановление из автосохранения на диске.
        const restoreBtn = q('restoreBtn');
        if (restoreBtn) restoreBtn.addEventListener('click', restoreFromDisk);

        // Повторение пройденного.
        const reviewBtn = q('reviewBtn');
        if (reviewBtn) reviewBtn.addEventListener('click', () => {
            updateReviewBadge();
            renderReviewPanel();
            q('reviewPanel').style.display = 'block';
        });
        const reviewClose = q('reviewClose');
        if (reviewClose) reviewClose.addEventListener('click', () => q('reviewPanel').style.display = 'none');

        const exportBtn = q('exportProgress');
        if (exportBtn) exportBtn.addEventListener('click', exportProgress);
        const importInput = q('importProgress');
        if (importInput) {
            importInput.addEventListener('change', (e) => {
                if (e.target.files && e.target.files[0]) importProgress(e.target.files[0]);
                e.target.value = '';
            });
        }

        // Свой API-канал: настройки отправляются на локальный мост (127.0.0.1),
        // ключ не хранится в браузере и не пишется в логи моста.
        const chanBtn = q('talkChannelBtn');
        if (chanBtn) {
            chanBtn.addEventListener('click', () => {
                const row = q('talkChannelRow');
                if (!row) return;
                const willShow = row.style.display === 'none';
                row.style.display = willShow ? 'flex' : 'none';
                if (willShow) renderChannelStatus();
            });
        }
        const chanSave = q('chanSaveBtn');
        if (chanSave) {
            chanSave.addEventListener('click', () => {
                const base = (q('chanBase') || {}).value || '';
                const key = (q('chanKey') || {}).value || '';
                const model = (q('chanModel') || {}).value || '';
                if (!base || !key) {
                    setChannelStatus('⚠ Заполни адрес эндпоинта и ключ');
                    return;
                }
                setChannelStatus('⏳ Проверяю…');
                fetch((typeof AI !== 'undefined' ? AI.BASE : 'http://127.0.0.1:8891') + '/api/channel', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ base, key, model: model || null, enabled: true, save: true }),
                })
                    .then((r) => r.json())
                    .then((d) => {
                        if (!d.ok) { setChannelStatus('❌ ' + (d.error || 'мост не принял настройки')); return; }
                        if (q('chanKey')) q('chanKey').value = '';
                        setChannelStatus('✅ Канал включён' + (d.model ? ' · модель ' + d.model : '') + (d.saved ? ' · сохранён' : ''));
                    })
                    .catch(() => setChannelStatus('❌ Мост недоступен (127.0.0.1:8891)'));
            });
        }
        const chanOff = q('chanOffBtn');
        if (chanOff) {
            chanOff.addEventListener('click', () => {
                fetch((typeof AI !== 'undefined' ? AI.BASE : 'http://127.0.0.1:8891') + '/api/channel', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ enabled: false, save: true }),
                })
                    .then((r) => r.json())
                    .then(() => setChannelStatus('⏻ Канал выключен, работаем через пул'))
                    .catch(() => setChannelStatus('❌ Мост недоступен'));
            });
        }

        // Enter в поле ответа разговора = отправить (Shift+Enter — перенос строки).
        document.addEventListener('keydown', (e) => {
            if (e.target && e.target.id === 'convAnswer' && e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                const btn = q('convSubmitBtn');
                if (btn) btn.click();
            }
        });

        // Управление озвучкой в панели аудирования:
        // выбор голосов EN/RU, скорость, проговаривание команд.
        document.addEventListener('change', (e) => {
            if (!e.target) return;
            if (e.target.id === 'voiceSelectEn') {
                Speech.setVoiceByName(e.target.value, 'en');
                Speech.speak('Voice updated. This is how I will read the phrases.', 'en');
            } else if (e.target.id === 'voiceSelectRu') {
                Speech.setVoiceByName(e.target.value, 'ru');
                Speech.speak('Голос обновлён. Так я буду читать теорию.', 'ru');
            } else if (e.target.id === 'convAiModel') {
                if (typeof Conversation !== 'undefined') Conversation.setModel(e.target.value);
            } else if (e.target.id === 'dlgVoiceSelect') {
                Speech.setVoiceByName(e.target.value, 'en');
                Speech.speak('Hello! This is my voice. Ready to talk?', 'en');
            } else if (e.target.id === 'dlgSpeakToggle') {
                try { localStorage.setItem('sysadmin-trainer-dialogue-speak', e.target.checked ? 'on' : 'off'); } catch { /* ignore */ }
            } else if (e.target.id === 'dlgCaptionsToggle') {
                if (typeof Conversation !== 'undefined') Conversation.setCaptions(e.target.checked);
            } else if (e.target.id === 'convAiLevel') {
                if (typeof Conversation !== 'undefined') Conversation.setAiLevel(e.target.value);
            } else if (e.target.id === 'readCommands') {
                try { localStorage.setItem('sysadmin-trainer-read-commands', e.target.checked ? 'on' : 'off'); } catch { /* ignore */ }
            }
        });

        // Слайдер скорости: применяем на лету и показываем значение.
        document.addEventListener('input', (e) => {
            if (e.target && e.target.id === 'rateSlider') {
                const v = parseFloat(e.target.value);
                Speech.setRate(v);
                const label = q('rateValue');
                if (label) label.textContent = v.toFixed(2) + '×';
            }
        });
    }

    // ---------- Свой API-канал ----------

    // Привести чекбокс «CC субтитры» в соответствие с состоянием разговора.
    function syncCaptionsToggle() {
        const el = document.getElementById('dlgCaptionsToggle');
        if (!el || typeof Conversation === 'undefined') return;
        const st = Conversation.getState();
        if (st) el.checked = !!st.captions;
    }

    function setChannelStatus(text) {
        const el = document.getElementById('chanStatus');
        if (el) el.textContent = text;
    }

    // Показать текущее состояние канала (из /api/health — ключ там не отдаётся).
    function renderChannelStatus() {
        if (typeof AI === 'undefined') return;
        AI.check(true).then((st) => {
            const info = st && st.channel;
            if (!info) { setChannelStatus(''); return; }
            setChannelStatus(info.enabled
                ? '✅ включён: ' + info.base + (info.model ? ' · ' + info.model : '')
                : '⏻ выключен — работаем через пул моделей');
            const baseEl = document.getElementById('chanBase');
            const modelEl = document.getElementById('chanModel');
            if (baseEl && !baseEl.value && info.base) baseEl.value = info.base;
            if (modelEl && !modelEl.value && info.model) modelEl.value = info.model;
        });
    }

    // Кнопка «📖 Открыть повторение» внутри статистики (рисуется динамически).
    document.addEventListener('click', (e) => {
        if (e.target && e.target.id === 'reviewBtnFromDiag') {
            updateReviewBadge();
            renderReviewPanel();
            const panel = document.getElementById('reviewPanel');
            if (panel) panel.style.display = 'block';
        }
    });

    // ---------- Инициализация ----------

    function init() {
        [
            'termOutput', 'termScroll', 'termInput', 'taskTitle', 'taskTheory', 'taskText',
            'taskCommands', 'lessonNav', 'stepsPanel', 'taskCard', 'dockerHint', 'servicesHint',
            'termPromptLabel', 'xpChip', 'statsPanel', 'audioList', 'audioCount',
            'courseBadge', 'courseGrid', 'programHead', 'terminal', 'courseExamBtn', 'examBody',
            'placementBtn', 'dialogueBtn', 'dialoguePanel', 'dialogueList', 'dialogueBody',
            'examPanelTitle', 'examPanelTip', 'tabScenarios', 'tabTopics', 'tabMistakes', 'convList', 'convBody', 'mistakesBody', 'dlgVoiceSelect', 'dlgSpeakToggle', 'dlgBridgeStatus', 'dlgVoiceHint', 'talkDiag'
        ].forEach((id) => { els[id] = q(id); });

        // Восстанавливаем выбранный курс.
        try {
            const saved = localStorage.getItem(COURSE_KEY);
            if (saved && courseList().some((c) => c.id === saved)) currentCourseId = saved;
        } catch { /* ignore */ }
        // Открываем первый незавершённый шаг выбранного курса.
        const lessons = courseLessons();
        if (lessons.length) {
            currentDay = lessons[0].id;
            currentStep = 0;
            for (let i = 0; i < lessons[0].steps.length; i++) {
                if (!isStepDone(currentDay, i)) { currentStep = i; break; }
            }
        }
        document.body.classList.toggle('study-mode', !isTerminalCourse());

        Speech.init();
        bootTerminal();
        updatePromptLabel();
        updateCourseUI();
        updateModeUI();
        updateXpChip();
        updateReviewBadge();
        renderStatsPanel();
        checkRestoreAvailable();
        refreshDockerHint();
        // Страховка: неожиданные ошибки промисов не должны молча теряться.
        window.addEventListener('unhandledrejection', (e) => {
            const msg = String((e.reason && e.reason.message) || e.reason || 'unknown');
            if (typeof termlessNotify === 'function') termlessNotify(msg.slice(0, 140));
        });

        bind();
        if (isTerminalCourse()) els.termInput.focus();
        // Входной контроль при первом входе: если уровень курса ещё не определён — предложить тест.
        maybeOpenPlacement();
        // Проверяем локальный ИИ-мост (ai_server.py): от этого зависит тема «Свободная беседа с ИИ».
        if (typeof AI !== 'undefined') {
            AI.check().then(() => {
                const panel = q('dialoguePanel');
                if (panel && panel.style.display === 'block' && talkTab === 'topics'
                    && typeof Conversation !== 'undefined' && !Conversation.isActive()) {
                    Conversation.renderList();
                }
            });
        }
    }

    return {
        init, executeCommand, switchCourse,
        rewardPlacement, rewardDialogue, rewardDrill, rewardMistakeDrill,
        rewardConversationTurn, rewardConversation, notifyMistakes,
    };
})();

document.addEventListener('DOMContentLoaded', () => App.init());
