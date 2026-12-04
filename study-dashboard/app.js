// Логика веб-приложения: отрисовка плана, чекпоинтов с сохранением прогресса
// в localStorage, навигация по дням и словарю.

const STORAGE_KEY = 'junior-prep-progress';

// Загрузить сохранённый прогресс из localStorage браузера.
function loadProgress() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch {
        return {};
    }
}

// Сохранить прогресс обратно в localStorage.
function saveProgress(progress) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

// Сколько чекпоинтов всего в плане (для прогресс-бара в шапке).
function countTotalCheckpoints() {
    return WEEK_PLAN.reduce((total, day) => total + day.checkpoints.length, 0);
}

// Обновить цифры и полосу прогресса в шапке.
function updateHeaderProgress() {
    const progress = loadProgress();
    const total = countTotalCheckpoints();
    const done = Object.values(progress).filter(Boolean).length;
    document.getElementById('completedCount').textContent = done;
    document.getElementById('totalCheckpoints').textContent = total;
    document.getElementById('progressFill').style.width = total ? `${(done / total) * 100}%` : '0%';
}

// Статус дня по его чекпоинтам: not-started / in-progress / completed.
function getDayStatus(day, progress) {
    const done = day.checkpoints.filter((cp) => progress[cp.id]).length;
    if (done === 0) return 'not-started';
    if (done === day.checkpoints.length) return 'completed';
    return 'in-progress';
}

const STATUS_LABELS = {
    'not-started': 'Не начато',
    'in-progress': 'В процессе',
    'completed': 'Готово'
};

// Кнопки навигации по дням в верхнем меню.
function renderDayNav() {
    const container = document.getElementById('dayNavButtons');
    container.innerHTML = WEEK_PLAN.map((day) => (
        `<button class="nav-btn" data-day="${day.id}">День ${day.id}</button>`
    )).join('');
}

// Обзорный список всех дней со статусами.
function renderDaysOverview() {
    const progress = loadProgress();
    const container = document.getElementById('daysOverview');
    container.innerHTML = WEEK_PLAN.map((day) => {
        const status = getDayStatus(day, progress);
        return `
            <div class="day-overview-item">
                <div class="day-overview-info">
                    <h4>День ${day.id}: ${day.title}</h4>
                    <p>${day.dateLabel} — ${day.goal}</p>
                </div>
                <div class="day-overview-status">
                    <span class="day-status-badge status-${status}">${STATUS_LABELS[status]}</span>
                    <button class="view-day-btn" data-day="${day.id}">Открыть</button>
                </div>
            </div>
        `;
    }).join('');
}

// Построить HTML одного блока расписания.
function renderScheduleItem(block) {
    return `
        <div class="schedule-item">
            <div class="schedule-time">${block.time}</div>
            <div class="schedule-content">
                <span class="schedule-type type-${block.kind}">${block.kind}</span>
                <h4>${block.title}</h4>
                <p class="details">${block.details}</p>
                ${block.audioLink
                    ? `<a class="audio-source audio-link" href="${block.audioLink}" target="_blank" rel="noopener"><i class="fas fa-headphones"></i> ${block.audio}</a>`
                    : (block.audio ? `<div class="audio-source"><i class="fas fa-headphones"></i> ${block.audio}</div>` : '')}
            </div>
        </div>
    `;
}

// Нумерованный порядок дня: что идёт за чем.
function renderDayFlow(day) {
    const steps = day.blocks.map((block, index) => {
        return `
            <li class="flow-step">
                <div class="flow-step-head">
                    <span class="flow-step-num">${index + 1}</span>
                    <strong>${block.time} — ${block.title}</strong>
                </div>
                <p class="flow-step-desc">${block.details}</p>
            </li>
        `;
    }).join('');
    return `
        <div class="content-section-block">
            <h3><i class="fas fa-list-ol"></i> Порядок дня</h3>
            <p class="section-description">Делай блоки по порядку: каждый следующий опирается на предыдущий.</p>
            <ol class="flow-steps-list">${steps}</ol>
        </div>
    `;
}

// Книжка заметок: интерактивные textarea, которые сохраняются в localStorage.
const NOTES_KEY = 'junior-prep-notes';

function loadNotes() {
    try {
        return JSON.parse(localStorage.getItem(NOTES_KEY)) || {};
    } catch {
        return {};
    }
}

function saveNotes(notes) {
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
}

function renderNotebook(day) {
    const notes = loadNotes();
    const key = `day${day.id}`;
    const value = (notes[key] || '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
    return `
        <div class="content-section-block notebook-block">
            <h3><i class="fas fa-book"></i> Заметки дня ${day.id}</h3>
            <p class="section-description">Пиши сюда, что узнал нового, где застрял и какие выводы сделал. Всё сохраняется в браузере автоматически.</p>
            <textarea class="notebook-textarea" data-note="${key}"
                placeholder="Выводы дня, команды которые запомнил, вопросы к лиду на собеседовании...">${value}</textarea>
        </div>
    `;
}

// Полная страница одного дня: расписание, теория, практика, чекпоинты.
function renderDay(day) {
    const progress = loadProgress();
    const lessons = day.lessons || [];
    return `
        <section class="content-section day-content-section" id="day${day.id}">
            <div class="day-content">
                <div class="day-header">
                    <span class="day-date">${day.dateLabel}</span>
                    <h2>День ${day.id}: ${day.title}</h2>
                    <div class="day-goal"><strong>Цель дня:</strong> ${day.goal}</div>
                </div>

                ${renderDayFlow(day)}

                ${renderNotebook(day)}

                <h3 style="margin-bottom: 1rem;"><i class="fas fa-clock"></i> Расписание дня</h3>
                <div class="schedule-timeline">
                    ${day.blocks.map(renderScheduleItem).join('')}
                </div>

                <div class="content-section-block">
                    <h3><i class="fas fa-book-open"></i> Теория</h3>
                    <ul class="theory-list">
                        ${day.theory.map((t) => `<li>${t}</li>`).join('')}
                    </ul>
                </div>

                <div class="content-section-block">
                    <h3><i class="fas fa-flask"></i> Практика</h3>
                    <ul class="practice-list">
                        ${day.practice.map((p) => `<li>${p}</li>`).join('')}
                    </ul>
                </div>

                ${lessons.length ? `
                <div class="content-section-block">
                    <h3><i class="fas fa-graduation-cap"></i> Уроки дня (прямые ссылки)</h3>
                    <p class="section-description">Читай/смотри в этом порядке, каждая ссылка — под тему дня.</p>
                    <div class="lessons-list">
                        ${lessons.map((lesson, idx) => `
                            <a href="${lesson.url}" target="_blank" rel="noopener" class="lesson-card">
                                <span class="lesson-num">${idx + 1}</span>
                                <div class="lesson-body">
                                    <strong>${lesson.name}</strong>
                                    <span class="lesson-note">${lesson.note}</span>
                                </div>
                                <i class="fas fa-external-link-alt"></i>
                            </a>
                        `).join('')}
                    </div>
                </div>` : ''}

                <div class="content-section-block">
                    <h3><i class="fas fa-laptop-code"></i> Платформы</h3>
                    <div class="platforms-grid">
                        ${day.platforms.map((p) => `
                            <div class="platform-card">
                                <h4>${p.name}</h4>
                                <a href="${p.url}" target="_blank" rel="noopener"><i class="fas fa-external-link-alt"></i> Открыть</a>
                                <div class="task">${p.task}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <div class="how-why-grid">
                    <div class="how-why-card">
                        <h4><i class="fas fa-cogs"></i> Как это работает</h4>
                        <p>${day.howItWorks}</p>
                    </div>
                    <div class="how-why-card">
                        <h4><i class="fas fa-question-circle"></i> Зачем это нужно</h4>
                        <p>${day.whyNeeded}</p>
                    </div>
                </div>

                <div class="content-section-block" style="margin-top: 2rem;">
                    <h3><i class="fas fa-tasks"></i> Чекпоинты дня</h3>
                    <p class="section-description">Отмечай каждый пункт после выполнения — прогресс сохраняется в браузере</p>
                    <div class="checkpoints-list">
                        ${day.checkpoints.map((cp) => `
                            <div class="checkpoint-item ${progress[cp.id] ? 'completed' : ''}">
                                <input type="checkbox" id="${cp.id}" data-cp="${cp.id}" ${progress[cp.id] ? 'checked' : ''}>
                                <label for="${cp.id}">${cp.text}</label>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <div class="portfolio-box">
                    <h4><i class="fab fa-github"></i> Где это отражается в портфолио</h4>
                    <p>${day.portfolio}</p>
                </div>

                <div class="self-check-box">
                    <h4><i class="fas fa-microphone-alt"></i> Самопроверка вслух</h4>
                    <p>${day.selfCheck}</p>
                </div>
            </div>
        </section>
    `;
}

// Отрендерить все секции дней.
function renderDaySections() {
    const container = document.getElementById('daySections');
    container.innerHTML = WEEK_PLAN.map(renderDay).join('');
}

// Рендер ресурсов по дням
function renderResources() {
    const container = document.getElementById('resourcesContainer');
    if (!container) return;
    container.innerHTML = RESOURCES.map((resource) => {
        if (resource.group) {
            return `
                <div class="resources-group">
                    <h3><i class="fas fa-tools"></i> ${resource.title}</h3>
                    <p class="resources-group-desc">${resource.description}</p>
                    <div class="resources-links-grid">
                        ${resource.links.map((link) => `
                            <a href="${link.url}" target="_blank" rel="noopener" class="resource-link-card">
                                <div class="resource-link-header">
                                    <i class="${link.icon}"></i>
                                    <strong>${link.name}</strong>
                                </div>
                                <span class="resource-link-type">${link.type}</span>
                            </a>
                        `).join('')}
                    </div>
                </div>
            `;
        }
        return `
            <div class="resources-day-group">
                <div class="resources-day-header">
                    <h3><i class="fas fa-calendar-day"></i> День ${resource.day}: ${resource.title}</h3>
                    <p>${resource.description}</p>
                </div>
                <div class="resources-links-grid">
                    ${resource.links.map((link) => `
                        <a href="${link.url}" target="_blank" rel="noopener" class="resource-link-card">
                            <div class="resource-link-header">
                                <i class="${link.icon}"></i>
                                <strong>${link.name}</strong>
                            </div>
                            <span class="resource-link-type">${link.type}</span>
                        </a>
                    `).join('')}
                </div>
            </div>
        `;
    }).join('');
}
// Словарь технического английского.
function renderVocab() {
    const container = document.getElementById('vocabGrid');
    container.innerHTML = VOCAB.map((item) => `
        <div class="vocab-card">
            <h4>${item.term}</h4>
            <div class="transcription">${item.transcription}</div>
            <div class="translation">${item.ru}</div>
            <div class="example">"${item.example}"</div>
        </div>
    `).join('');
}

// План по английскому на каждый день.
function renderEnglishPlan() {
    const container = document.getElementById('englishPlan');
    container.innerHTML = ENGLISH_PLAN.map((day) => `
        <div class="english-day-card">
            <h3>День ${day.day}: ${day.focus}</h3>
            <ul class="tasks-list">
                ${day.tasks.map((t) => `<li>${t}</li>`).join('')}
            </ul>
        </div>
    `).join('');
}

// Курсы по дням.
function renderCourses() {
    const container = document.getElementById('coursesContainer');
    if (!container) return;
    container.innerHTML = COURSES.map((course) => `
        <a href="${course.url}" target="_blank" rel="noopener" class="lesson-card">
            <span class="lesson-num">${course.day}</span>
            <div class="lesson-body">
                <strong>${course.name}</strong>
                <span class="lesson-note">${course.note}</span>
            </div>
            <i class="fas fa-external-link-alt"></i>
        </a>
    `).join('');
}

// Карточки самопроверки: переворачиваемая колода по темам.
const CARDS_KEY = 'junior-prep-cards-answered';

function loadCardsState() {
    try {
        return JSON.parse(localStorage.getItem(CARDS_KEY)) || { answered: {} };
    } catch {
        return { answered: {} };
    }
}

function saveCardsState(state) {
    localStorage.setItem(CARDS_KEY, JSON.stringify(state));
}

// Сколько карточек дня «проверено» (пользователь ответил и сверился).
function dayCardStats(dayId) {
    const state = loadCardsState();
    const cards = FLASHCARDS.filter((c) => c.day === dayId);
    const done = cards.filter((c) => state.answered[c.id]).length;
    return { done, total: cards.length };
}

// Рендер вкладки карточек: фильтр по дню + колода.
let cardFilterDay = 0; // 0 = все дни
let cardFlipState = {}; // id -> true (перевёрнута)

function renderCards() {
    const container = document.getElementById('cardsContainer');
    if (!container) return;

    const state = loadCardsState();
    const days = [...new Set(FLASHCARDS.map((c) => c.day))].sort((a, b) => a - b);
    const filterBtns = `
        <div class="cards-filter">
            <button class="nav-btn ${cardFilterDay === 0 ? 'active' : ''}" data-card-filter="0">Все</button>
            ${days.map((d) => {
                const st = dayCardStats(d);
                return `<button class="nav-btn ${cardFilterDay === d ? 'active' : ''}" data-card-filter="${d}">День ${d} (${st.done}/${st.total})</button>`;
            }).join('')}
        </div>
    `;

    const visible = FLASHCARDS.filter((c) => cardFilterDay === 0 || c.day === cardFilterDay);
    const doneAll = FLASHCARDS.filter((c) => state.answered[c.id]).length;
    const summary = `Отмечено «проверено»: ${doneAll} из ${FLASHCARDS.length}`;

    const deck = visible.map((card) => {
        const flipped = cardFlipState[card.id];
        const answered = !!state.answered[card.id];
        const answer = FLASHCARD_ANSWERS[card.id] || 'Ответ скоро добавится.';
        return `
            <div class="flashcard ${answered ? 'flashcard-answered' : ''}" data-card-id="${card.id}">
                <div class="flashcard-meta">
                    <span class="flashcard-topic topic-${card.day}">День ${card.day} · ${card.topic}</span>
                    <span class="flashcard-status">${answered ? '✔ проверено' : '— не проверено'}</span>
                </div>
                <div class="flashcard-question">${card.question}</div>
                ${flipped ? `
                    <div class="flashcard-answer">${answer}</div>
                    <div class="flashcard-actions">
                        <button class="card-btn card-btn-secondary" data-card-flip="${card.id}">Скрыть ответ</button>
                        <button class="card-btn card-btn-primary" data-card-mark="${card.id}">${answered ? 'Снять «проверено»' : 'Я ответил сам — отметить проверено'}</button>
                    </div>
                ` : `
                    <div class="flashcard-actions">
                        <button class="card-btn card-btn-primary" data-card-flip="${card.id}">Показать эталонный ответ</button>
                    </div>
                `}
            </div>
        `;
    }).join('');

    container.innerHTML = `
        <p class="section-description">${summary}. Сначала ответь вслух своими словами, только потом открывай эталон.</p>
        ${filterBtns}
        <div class="cards-deck">${deck}</div>
    `;
}

// План по английскому на каждый день.

// Показать выбранную секцию и подсветить активную кнопку навигации.
function showSection(sectionId) {
    document.querySelectorAll('.content-section').forEach((s) => s.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));

    if (sectionId === 'overview') {
        document.getElementById('overviewSection').classList.add('active');
    } else if (sectionId === 'vocab') {
        document.getElementById('vocabSection').classList.add('active');
    } else if (sectionId === 'english') {
        document.getElementById('englishSection').classList.add('active');
    } else if (sectionId === 'resources') {
        document.getElementById('resourcesSection').classList.add('active');
    } else if (sectionId === 'courses') {
        document.getElementById('coursesSection').classList.add('active');
    } else if (sectionId === 'cards') {
        document.getElementById('cardsSection').classList.add('active');
    } else {
        document.getElementById(`day${sectionId}`).classList.add('active');
    }

    const activeBtn = document.querySelector(`.nav-btn[data-day="${sectionId}"]`);
    if (activeBtn) activeBtn.classList.add('active');

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Привязать обработчики событий после отрисовки.
function bindEvents() {
    // Единый клик-делегат: навигация, кнопки дней, чекпоинты — всё через него.
    document.addEventListener('click', (e) => {
        const navBtn = e.target.closest('.nav-btn');
        if (navBtn && navBtn.dataset.day) {
            showSection(navBtn.dataset.day);
            return;
        }
        const dayBtn = e.target.closest('.view-day-btn');
        if (dayBtn && dayBtn.dataset.day) {
            showSection(dayBtn.dataset.day);
            return;
        }
        const flipBtn = e.target.closest('[data-card-flip]');
        if (flipBtn) {
            const id = flipBtn.dataset.cardFlip;
            cardFlipState[id] = !cardFlipState[id];
            renderCards();
            return;
        }
        const markBtn = e.target.closest('[data-card-mark]');
        if (markBtn) {
            const id = markBtn.dataset.cardMark;
            const state = loadCardsState();
            state.answered[id] = !state.answered[id];
            saveCardsState(state);
            renderCards();
            return;
        }
        const filterBtn = e.target.closest('[data-card-filter]');
        if (filterBtn) {
            cardFilterDay = parseInt(filterBtn.dataset.cardFilter, 10) || 0;
            renderCards();
            return;
        }
    });

    // Чекпоинты: сохранение прогресса при клике.
    document.addEventListener('change', (e) => {
        if (e.target.matches('input[data-cp]')) {
            const progress = loadProgress();
            progress[e.target.dataset.cp] = e.target.checked;
            saveProgress(progress);
            updateHeaderProgress();
            e.target.closest('.checkpoint-item').classList.toggle('completed', e.target.checked);
            renderDaysOverview();
        }
    });

    // Заметки книжки: автосохранение с дебаунсом.
    let noteTimer = null;
    document.addEventListener('input', (e) => {
        if (e.target.matches('textarea[data-note]')) {
            clearTimeout(noteTimer);
            noteTimer = setTimeout(() => {
                const notes = loadNotes();
                notes[e.target.dataset.note] = e.target.value;
                saveNotes(notes);
            }, 300);
        }
    });

    // Сброс прогресса.
    const resetBtn = document.createElement('button');
    resetBtn.className = 'reset-progress';
    resetBtn.innerHTML = '<i class="fas fa-undo"></i> Сбросить прогресс';
    resetBtn.addEventListener('click', () => {
        if (confirm('Сбросить весь сохранённый прогресс? Это действие нельзя отменить.')) {
            localStorage.removeItem(STORAGE_KEY);
            updateHeaderProgress();
            renderDaysOverview();
            document.querySelectorAll('input[data-cp]').forEach((cb) => {
                cb.checked = false;
                cb.closest('.checkpoint-item').classList.remove('completed');
            });
        }
    });
    document.querySelector('.main-content').appendChild(resetBtn);
}

// Инициализация при загрузке страницы.
document.addEventListener('DOMContentLoaded', () => {
    try {
        renderDayNav();
        renderDaysOverview();
        renderDaySections();
        renderVocab();
        renderEnglishPlan();
        renderResources();
        renderCourses();
        renderCards();
        updateHeaderProgress();
        bindEvents();
        showSection('overview');
    } catch (err) {
        // Показать ошибку прямо на странице, чтобы она не оставалась «невидимой».
        const banner = document.createElement('pre');
        banner.style.cssText = 'background:#7f1d1d;color:#fff;padding:12px;border-radius:8px;white-space:pre-wrap;';
        banner.textContent = 'Ошибка инициализации: ' + err.message;
        const main = document.querySelector('.main-content');
        if (main) main.prepend(banner);
    }
});
