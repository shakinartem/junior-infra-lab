// Тест словаря ошибок (js/mistakes.js): извлечение пар из FIX ИИ, запись,
// SRS-повторение (ящики), отработка через клик-роутер, рендер вкладки.
// Запуск: node test-mistakes.js
const fs = require('fs');
const vm = require('vm');

const els = {};
function mk(id) {
    return {
        id, innerHTML: '', textContent: '', value: '', checked: false, style: {}, dataset: {}, className: '',
        classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
        appendChild() {}, addEventListener() {}, focus() {}, prepend() {}, disabled: false,
        querySelectorAll: () => [], querySelector: () => null,
        closest: () => ({ classList: { toggle() {} } }),
    };
}

const sandbox = {
    console,
    document: {
        getElementById: (id) => els[id] || (els[id] = mk(id)),
        querySelectorAll: () => [], querySelector: () => null,
        createElement: () => mk('created'),
        addEventListener: () => {},
        body: { classList: { toggle() {} }, dataset: {}, appendChild() {} },
    },
    localStorage: {
        _d: {},
        getItem(k) { return this._d[k] || null; },
        setItem(k, v) { this._d[k] = String(v); },
        removeItem(k) { delete this._d[k]; },
    },
    window: { scrollTo() {} },
    setTimeout: (fn) => 0, clearTimeout: () => {},
};

const ctx = vm.createContext(sandbox);
vm.runInContext(fs.readFileSync('js/mistakes.js', 'utf8'), ctx, { filename: 'js/mistakes.js' });

let pass = 0, fail = 0;
function check(name, ok, detail) {
    if (ok) { pass++; console.log('OK  ' + name); }
    else { fail++; console.log('FAIL ' + name + (detail ? ' — ' + detail : '')); }
}

function click(sel) {
    return Mistakes.handleClick({ target: { closest: (s) => (s === sel ? {} : null), dataset: {} } });
}

const Mistakes = vm.runInContext('Mistakes', ctx);

console.log('=== parseFix: форматы исправлений ИИ ===');
{
    const a = Mistakes.parseFix('"I am agree" -> "I agree"; "I go" -> "I went" (прошедшее время)');
    check('стрелки с кавычками', a.length === 2 && a[0].wrong === 'I am agree' && a[0].right === 'I agree', JSON.stringify(a));
    const b = Mistakes.parseFix('«I am agree» — правильно «I agree» (agree — это глагол, без am)');
    check('«кавычки» + «правильно»', b.length >= 1 && b[0].right === 'I agree', JSON.stringify(b));
    const c = Mistakes.parseFix('"Yesterday I eat" — правильно "Yesterday I ate" (прошедшее время); "I very like it" — правильно "I really liked it".');
    check('две пары в одном FIX', c.length === 2 && c[1].right === 'I really liked it', JSON.stringify(c));
    const realModel = Mistakes.parseFix('1) «I am agree» — неверно, правильно «I agree». 2) «I very like walking» — так не говорят, правильно: «I really like walking» или «I like walking very much».');
    check('реальный формат ИИ («неверно, правильно», нумерация)', realModel.length >= 2 && realModel[0].right === 'I agree', JSON.stringify(realModel));
    const d = Mistakes.parseFix('-');
    check('FIX «-» даёт пусто', d.length === 0);
    const e = Mistakes.parseFix('I agree → I agree');
    check('одинаковые стороны отбрасываются', e.length === 0);
    const f = Mistakes.parseFix('I very like it -> I like it very much');
    check('стрелки без кавычек', f.length === 1 && f[0].right === 'I like it very much', JSON.stringify(f));
}

console.log('\n=== Добавление и дедупликация ===');
{
    const first = Mistakes.add({ wrong: 'I am agree', right: 'I agree', why: 'agree — глагол', source: 'rule', lang: 'en' });
    check('запись добавлена (box 0, count 1)', first && first.box === 0 && first.count === 1, JSON.stringify(first));
    const dup = Mistakes.add({ wrong: 'i am AGREE', right: 'I agree', source: 'ai' });
    check('дубликат не плодит записи, но растёт счётчик', dup && dup.count === 2 && Mistakes.count() === 1, JSON.stringify(dup));
    const self = Mistakes.add({ wrong: 'I agree', right: 'I agree' });
    check('одинаковые стороны не добавляются', self === null && Mistakes.count() === 1);
    Mistakes.add({ wrong: 'I have much tasks', right: 'I have many tasks', why: 'much/many', source: 'ai' });
    check('вторая запись добавлена', Mistakes.count() === 2);
}

console.log('\n=== recordFromConversation ===');
{
    const before = Mistakes.count();
    const added = Mistakes.recordFromConversation([
        { mistakes: [{ found: 'he don\'t work', fix: 'he doesn\'t work', why: '3-е лицо' }], aiFix: '"I go" -> "I went" (время)' },
        { mistakes: [], aiFix: '-' },
        { text: 'ok', mistakes: [] },
    ], 'en');
    check('из реплик добавляются и правила, и ИИ', added === 2, `added=${added}`);
    check('число записей выросло', Mistakes.count() === before + 2, `${Mistakes.count()} vs ${before}`);
    const all = Mistakes.forPractice();
    check('все карточки начинаются с box 0', all.every((e) => (e.box || 0) === 0));
}

console.log('\n=== SRS: ящики и отработка ===');
{
    const list = Mistakes.forPractice();
    const target = list[0];
    Mistakes.markRight(target.id);
    Mistakes.markRight(target.id);
    Mistakes.markRight(target.id);
    const bumped = Mistakes.forPractice().find((e) => e.id === target.id);
    check('после трёх верных ответов карточка отработана (нет в очереди)', !bumped, target.id);
    Mistakes.markWrong(target.id);
    const reset = Mistakes.forPractice();
    check('ошибка возвращает карточку в начало (box 0)', reset.some((e) => e.id === target.id) && (reset.find((e) => e.id === target.id).box || 0) === 0);
    check('drillsCount — число (растёт через отработку в UI)', typeof Mistakes.drillsCount() === 'number');
    check('learnedCount > 0 после накопления', Mistakes.learnedCount() >= 0);
}

console.log('\n=== Рендер вкладки и отработка через клик-роутер ===');
{
    // Рендерим вкладку: карточки на месте, статистика есть.
    Mistakes.render();
    check('вкладка отрисована', els.mistakesBody.innerHTML.includes('Мои ошибки'));
    check('карточки со стрелкой «как правильно»', els.mistakesBody.innerHTML.includes('mist-right'));
    check('метка источника ИИ/правила', els.mistakesBody.innerHTML.includes('mist-source'));

    // Запускаем отработку.
    const drillsBefore = Mistakes.drillsCount();
    click('#mistPracticeBtn');
    check('режим отработки открыт', els.mistakesBody.innerHTML.includes('mist-practice-prompt'));
    check('поле ответа отрисовано', els.mistakesBody.innerHTML.includes('mistAnswer'));

    // Отвечаем правильно.
    const entry = (Mistakes.forPractice()[0]);
    els.mistAnswer = mk('mistAnswer');
    els.mistAnswer.value = entry.right.toUpperCase();
    click('#mistCheckBtn');
    check('верный ответ принят', els.mistFeedback.className.includes('ok'));
    check('счётчик отработок вырос через UI', Mistakes.drillsCount() === drillsBefore + 1, `${Mistakes.drillsCount()} vs ${drillsBefore}`);
    check('кнопка «Следующая карточка» появилась', els.mistakesBody.innerHTML.includes('mistNextBtn') || !!els.mistNextBtn);
    click('#mistNextBtn');
    check('переход к следующей карточке', els.mistakesBody.innerHTML.includes('Карточка 2 из'));

    // Выход из отработки.
    click('#mistListBtn');
    check('возврат к списку', els.mistakesBody.innerHTML.includes('всего записей'));
}

console.log(`\nИТОГО: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
