// Интервальное повторение пройденного (Leitner-lite) — «забытое» возвращается само.
//
// Зачем: 285 шагов курса проходятся один раз, а перед интервью нужно ПОВТОРЕНИЕ.
// Здесь каждый пройденный шаг получает коробку (box 0..5): успешный повтор двигает
// вперёд (реже показывать), «забыл» — назад (показать снова). Расписание: 0 → сейчас,
// далее 1, 3, 7, 16, 35 дней.
//
// Модуль чистый: сами функции расчёта вынесены отдельно и тестируются без DOM.
// Хранение — localStorage под префиксом sysadmin-trainer-review (попадает в экспорт).

const Review = (() => {
    const STORE_KEY = 'sysadmin-trainer-review';
    const MAX_BOX = 5;
    const INTERVALS = [0, 1, 3, 7, 16, 35]; // дней до следующего показа по коробке
    const DAY = 24 * 60 * 60 * 1000;

    // ---------- Чистые функции (тестируются без DOM) ----------

    // Пройти шаг: ok → коробка вперёд, иначе назад (в 0 — повторить скорее).
    function nextBox(box, ok) {
        const cur = Math.max(0, Math.min(MAX_BOX, Number(box) || 0));
        return ok ? Math.min(MAX_BOX, cur + 1) : 0;
    }

    // Когда показать снова. from === undefined → от текущего момента;
    // ноль — валидная метка времени, поэтому проверяем именно undefined.
    function dueAt(box, from) {
        const cur = Math.max(0, Math.min(MAX_BOX, Number(box) || 0));
        const base = from === undefined || from === null ? Date.now() : Number(from);
        return base + INTERVALS[cur] * DAY;
    }

    // Создать/обновить запись о шаге. Возвращает новую запись.
    function advance(rec, ok, now) {
        const box = nextBox(rec && rec.box, ok);
        const r = rec || { box: 0, seen: 0, wrong: 0 };
        return {
            box,
            seen: (r.seen || 0) + 1,
            wrong: (r.wrong || 0) + (ok ? 0 : 1),
            due: dueAt(box, now === undefined || now === null ? Date.now() : now),
        };
    }

    // Записи, которые пора повторить.
    function dueEntries(store, now) {
        const t = now === undefined || now === null ? Date.now() : now;
        return Object.keys(store || {})
            .filter((k) => (store[k].due || 0) <= t)
            .sort((a, b) => (store[a].due || 0) - (store[b].due || 0));
    }

    // ---------- Хранение ----------

    function load() {
        try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return {}; }
    }

    function save(store) {
        try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch { /* ignore */ }
    }

    function keyOf(courseId, lessonId, stepIdx) {
        return courseId + '|d' + lessonId + 's' + stepIdx;
    }

    // Отметить, что шаг пройден (успешно) — либо «забыл» при ошибке/подсказке.
    function touch(courseId, lessonId, stepIdx, ok) {
        const store = load();
        const k = keyOf(courseId, lessonId, stepIdx);
        store[k] = advance(store[k], ok !== false, Date.now());
        save(store);
        return store[k];
    }

    function stats(courseId) {
        const store = load();
        const keys = Object.keys(store).filter((k) => !courseId || k.indexOf(courseId + '|') === 0);
        const now = Date.now();
        return {
            tracked: keys.length,
            due: keys.filter((k) => (store[k].due || 0) <= now).length,
            wrong: keys.reduce((a, k) => a + (store[k].wrong || 0), 0),
            learned: keys.filter((k) => (store[k].box || 0) >= 3).length,
        };
    }

    return { nextBox, dueAt, advance, dueEntries, keyOf, touch, load, save, stats, INTERVALS, MAX_BOX };
})();
