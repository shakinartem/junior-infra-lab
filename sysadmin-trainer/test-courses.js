// Тест платформы курсов: структура реестра, уроки, упражнения, экзамены,
// входные тесты (placement) и диалоги с собеседником.
// Запуск: node test-courses.js
const fs = require('fs');
const vm = require('vm');

const sandbox = {
    console,
    document: {
        getElementById: () => null,
        querySelectorAll: () => [],
        querySelector: () => null,
        createElement: () => ({
            classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
            dataset: {}, style: {}, appendChild() {}, addEventListener() {},
            querySelectorAll: () => [], querySelector: () => null,
            innerHTML: '', textContent: '',
        }),
        addEventListener: () => {},
        body: { classList: { toggle() {} }, dataset: {}, appendChild() {} },
    },
    localStorage: {
        _d: {},
        getItem(k) { return this._d[k] || null; },
        setItem(k, v) { this._d[k] = String(v); },
        removeItem(k) { delete this._d[k]; },
    },
    window: { scrollTo() {}, speechSynthesis: null },
    setTimeout: (fn) => 0, clearTimeout: () => {},
    setInterval: () => 0, clearInterval: () => {},
};
sandbox.window.document = sandbox.document;
sandbox.window.addEventListener = () => {};

const ctx = vm.createContext(sandbox);
const files = [
    'js/fs.js', 'js/shell.js', 'js/lessons.js', 'js/lessons-advanced.js',
    'js/speech.js', 'js/mic.js', 'js/exercise.js', 'js/exam.js',
    'js/placement.js', 'js/dialogue.js',
    'js/courses/english.js', 'js/courses/esperanto.js', 'js/courses/python.js',
    'js/courses/pentest.js', 'js/courses/sql.js', 'js/courses/git.js',
    'js/courses/crypto.js', 'js/courses/math-analysis.js', 'js/courses/diffeq.js',
    'js/courses/probability.js', 'js/courses/marketing.js', 'js/courses/networks.js', 'js/courses/kubernetes.js', 'js/courses/ansible.js', 'js/courses/monitoring.js',
    'js/courses/interview.js',
    'js/courses/jobs.js',
    'js/courses/jobs-lab.js',
    'js/courses/registry.js',
];
for (const f of files) {
    vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
}

let pass = 0, fail = 0;
const problems = [];
function check(name, ok, detail) {
    if (ok) { pass++; console.log('OK  ' + name); }
    else { fail++; console.log('FAIL ' + name + (detail ? ' — ' + detail : '')); problems.push(name); }
}

const COURSES = vm.runInContext('COURSES', ctx);
const ExerciseChecks = vm.runInContext('ExerciseChecks', ctx);
const VALID_TYPES = ['choice', 'input', 'translate', 'order', 'speaking', 'match', 'listening', 'listening-audio', 'written'];
const KNOWN_IDS = ['sysadmin', 'english', 'esperanto', 'python', 'pentest', 'sql', 'git', 'crypto', 'networks', 'kubernetes', 'ansible', 'monitoring', 'math-analysis', 'diffeq', 'probability', 'marketing', 'jobs', 'jobs-lab'];

console.log('=== Реестр курсов ===');
check('Курсов 19', COURSES.length === 19, `найдено ${COURSES.length}`);
for (const id of KNOWN_IDS) {
    check(`Курс "${id}" в реестре`, COURSES.some((c) => c.id === id));
}
check('У всех курсов есть id, icon, title, description, subtitle', COURSES.every((c) => c.id && c.icon && c.title && c.description && c.subtitle));
check('id курсов уникальны', new Set(COURSES.map((c) => c.id)).size === COURSES.length);
check('У всех курсов есть входной тест (placement)', COURSES.every((c) => !!c.placement));

console.log('\n=== Уроки курсов ===');
for (const course of COURSES) {
    const lessons = course.lessons || [];
    check(`[${course.id}] уроков ≥ 5`, lessons.length >= 5, `${lessons.length}`);
    const ids = lessons.map((l) => l.id);
    check(`[${course.id}] id уроков уникальны`, new Set(ids).size === ids.length);
    let stepsTotal = 0;
    let badLesson = null;
    lessons.forEach((lesson) => {
        stepsTotal += lesson.steps.length;
        if (!lesson.title || !lesson.goal || !lesson.steps.length) badLesson = lesson.id;
        lesson.steps.forEach((step) => {
            if (!step.title || !step.theory) badLesson = `${lesson.id}/${step.title}`;
            if (course.type === 'terminal' && typeof step.verify !== 'function') badLesson = `${lesson.id}/${step.title}: нет verify`;
            if (course.type === 'study' && (!step.exercises || !step.exercises.length)) badLesson = `${lesson.id}/${step.title}: нет exercises`;
            if (course.type === 'terminal' && step.written && (!step.written.criteria || !step.written.criteria.length)) badLesson = `${lesson.id}/${step.title}: письменный шаг без критериев`;
        });
    });
    check(`[${course.id}] все уроки и шаги заполнены`, !badLesson, badLesson || '');
    check(`[${course.id}] шагов ≥ 10`, stepsTotal >= 10, `${stepsTotal}`);
    console.log(`     курса ${course.id}: ${lessons.length} уроков, ${stepsTotal} шагов`);
}

console.log('\n=== Входные тесты (placement) ===');
for (const course of COURSES) {
    const pl = course.placement;
    let bad = null;
    if (!pl.title || !pl.intro) bad = 'нет title/intro';
    if (!pl.levels || pl.levels.length < 3) bad = 'уровней < 3';
    if (!pl.questions || pl.questions.length < 10) bad = `вопросов ${pl.questions ? pl.questions.length : 0}`;
    const lessonIds = (course.lessons || []).map((l) => l.id);
    (pl.levels || []).forEach((lv) => {
        if (typeof lv.min !== 'number' || !lv.name || !lv.comment) bad = bad || 'уровень без min/name/comment';
        if (!lessonIds.includes(lv.startLesson)) bad = bad || `startLesson ${lv.startLesson} не существует`;
    });
    // Уровни должны быть отсортированы по возрастанию min.
    const mins = (pl.levels || []).map((l) => l.min);
    const sorted = mins.every((m, i) => i === 0 || m > mins[i - 1]);
    if (!sorted) bad = bad || 'уровни не отсортированы по min';
    for (const q of (pl.questions || [])) {
        if (!VALID_TYPES.includes(q.type)) bad = bad || `тип ${q.type}`;
        if (!q.prompt) bad = bad || 'вопрос без prompt';
        if (q.type === 'choice') {
            if (!q.options || q.options.length < 2 || typeof q.answer !== 'number') bad = bad || 'плохой choice';
            if (q.answer < 0 || q.answer >= q.options.length) bad = bad || 'answer вне диапазона';
        }
        if ((q.type === 'input' || q.type === 'translate') && !q.answer) bad = bad || 'нет answer';
        if (q.type === 'listening-audio' && (!q.audio || !q.options)) bad = bad || 'аудирование без audio/options';
        if (q.type === 'written' && (!q.criteria || !q.criteria.length)) bad = bad || 'письменное без критериев';
    }
    check(`[${course.id}] входной тест корректен`, !bad, bad || '');
}

console.log('\n=== Упражнения: типы и проверки ===');
const studyCourses = COURSES.filter((c) => c.type === 'study');
let totalExercises = 0;
for (const course of studyCourses) {
    let bad = null;
    for (const lesson of course.lessons) {
        for (const step of lesson.steps) {
            for (const ex of step.exercises) {
                totalExercises++;
                if (!VALID_TYPES.includes(ex.type)) bad = `${course.id}: неизвестный тип ${ex.type}`;
                if (!ex.prompt) bad = `${course.id}: упражнение без prompt`;
                if (ex.type === 'choice' && (!ex.options || ex.options.length < 2 || typeof ex.answer !== 'number')) bad = `${course.id}: плохой choice`;
                if (ex.type === 'choice' && (ex.answer < 0 || ex.answer >= ex.options.length)) bad = `${course.id}: answer вне диапазона`;
                if ((ex.type === 'input' || ex.type === 'translate') && !ex.answer) bad = `${course.id}: нет answer`;
                if (ex.type === 'order' && (!ex.words || !ex.answer)) bad = `${course.id}: плохой order`;
                if (ex.type === 'speaking' && !ex.answer) bad = `${course.id}: говорение без эталона`;
                if (ex.type === 'listening-audio' && (!ex.audio || !ex.options)) bad = `${course.id}: аудирование без аудио/опций`;
                if (ex.type === 'written') {
                    if (!ex.criteria || !ex.criteria.length) bad = `${course.id}: письменное без критериев`;
                    else if (ex.criteria.some((c) => !c.name || !c.any || !c.any.length)) bad = `${course.id}: критерий без name/any`;
                    else if (!ex.minWords || ex.minWords < 10) bad = `${course.id}: слишком мало minWords`;
                }
            }
        }
    }
    check(`[${course.id}] все упражнения корректны`, !bad, bad || '');
}
console.log(`     всего упражнений в учебных курсах: ${totalExercises}`);
check('Упражнений достаточно (≥ 200)', totalExercises >= 200, `${totalExercises}`);

console.log('\n=== Проверки ответов (ExerciseChecks) ===');
{
    const choiceOk = ExerciseChecks.choice({ options: ['a', 'b'], answer: 1 }, 1);
    check('choice: верный ответ', choiceOk.ok === true);
    const choiceBad = ExerciseChecks.choice({ options: ['a', 'b'], answer: 1 }, 0);
    check('choice: неверный ответ', choiceBad.ok === false && /b/.test(choiceBad.feedback));

    check('input: точное совпадение', ExerciseChecks.input({ answer: 'is' }, 'is').ok);
    check('input: с альтернативой', ExerciseChecks.input({ answer: 'ok', accept: ['ok', 'okay'] }, 'OKAY').ok);
    check('input: неверное', !ExerciseChecks.input({ answer: 'is' }, 'are').ok);
    check('input: SQL с регистром и точкой с запятой', ExerciseChecks.input({ answer: 'select * from servers' }, 'SELECT * FROM servers;').ok);
    check('input: математика 2x', ExerciseChecks.input({ answer: '2x', accept: ['2x', '2 x'] }, '2*x').ok);

    check('translate: ключевые слова', ExerciseChecks.translate({ answer: 'We are students', keywords: ['we', 'are', 'students'] }, 'we are students').ok);
    check('translate: частичное (60%)', ExerciseChecks.translate({ answer: 'x', keywords: ['a', 'b', 'c'] }, 'a b d').ok);
    check('translate: мало слов', !ExerciseChecks.translate({ answer: 'x', keywords: ['a', 'b', 'c'] }, 'a d d').ok);

    check('order: верный порядок', ExerciseChecks.order({ answer: 'I am here' }, 'I am here').ok);
    check('order: неверный порядок', !ExerciseChecks.order({ answer: 'I am here' }, 'am I here').ok);

    check('speaking: порог пройден', ExerciseChecks.speaking({ answer: 'x', minScore: 60 }, 75).ok);
    check('speaking: порог не пройден', !ExerciseChecks.speaking({ answer: 'x', minScore: 60 }, 40).ok);

    check('listening: выбор варианта', ExerciseChecks.listening({ options: ['a', 'b'], answer: 0 }, 0).ok);
    check('listening: ввод без опций', ExerciseChecks.listening({ answer: 'nine' }, 'nine').ok);

    // Письменное задание: проверка по критериям (рубрика).
    const wEx = {
        type: 'written', minWords: 12, threshold: 0.75,
        criteria: [
            { name: 'логи', any: ['journalctl', 'логи', 'log'] },
            { name: 'порт', any: ['ss ', 'ss -lntp', 'порт'] },
            { name: 'upstream', any: ['upstream', 'nginx'] },
            { name: 'верификация', any: ['curl', 'провер'] },
        ],
        forbid: ['не знаю'],
    };
    const wGood = ExerciseChecks.written(wEx, 'Смотрю логи journalctl -u nginx, проверяю порт через ss -lntp, гляжу upstream в конфиге nginx, делаю curl для проверки 200.');
    check('written: сильный ответ зачтён', wGood.ok === true, `${wGood.score}%`);
    check('written: все критерии найдены', wGood.met.length === 4 && wGood.unmet.length === 0);
    const wWeak = ExerciseChecks.written(wEx, 'Смотрю логи и надеюсь что заработает само.');
    check('written: слабый ответ не зачтён', wWeak.ok === false, `${wWeak.score}%`);
    check('written: показано, чего не хватает', wWeak.unmet.length >= 2, JSON.stringify(wWeak.unmet));
    const wShort = ExerciseChecks.written(wEx, 'логи порт upstream curl');
    check('written: слишком короткий ответ не проходит', wShort.ok === false);
    const wBan = ExerciseChecks.written(wEx, 'Сначала логи journalctl, порт ss -lntp, upstream nginx, дальше curl. Но если что, я не знаю.');
    check('written: анти-паттерн снижает балл', wBan.ok === false && /Анти-паттерн/.test(wBan.detail), wBan.detail);
    const wPartial = ExerciseChecks.written(wEx, 'Смотрю логи journalctl -u nginx, запускаю, всё должно подняться само.');
    check('written: частичный ответ не проходит порог', wPartial.ok === false && wPartial.score < 75, `${wPartial.score}%`);
}

console.log('\n=== Экзамены ===');
for (const course of studyCourses) {
    if (!course.exam) { check(`[${course.id}] есть экзамен`, false, 'нет exam'); continue; }
    const exam = course.exam;
    check(`[${course.id}] экзамен: заголовок и intro`, !!exam.title && !!exam.intro);
    check(`[${course.id}] экзамен: секций ≥ 3`, exam.sections.length >= 3, `${exam.sections.length}`);
    let totalQ = 0;
    let bad = null;
    for (const sec of exam.sections) {
        totalQ += sec.questions.length;
        if (!sec.id || !sec.title || !sec.questions.length) bad = sec.title || 'секция без вопросов';
        for (const q of sec.questions) {
            if (!VALID_TYPES.includes(q.type)) bad = `${q.type}`;
        }
    }
    check(`[${course.id}] экзамен: структура корректна`, !bad, bad || '');
    check(`[${course.id}] экзамен: вопросов ≥ 12`, totalQ >= 12, `${totalQ}`);
    console.log(`     экзамен ${course.id}: ${exam.sections.length} секций, ${totalQ} вопросов`);
}

// Экзамен терминальной лаборатории: проверяется отдельно от study-курсов.
{
    const lab = COURSES.find((c) => c.id === 'jobs-lab');
    const exam = lab && lab.exam;
    check('[jobs-lab] экзамен есть', !!exam, exam ? '' : 'нет exam');
    if (exam) {
        const qs = (exam.sections || []).reduce((a, sec) => a + ((sec.questions || []).length), 0);
        check('[jobs-lab] экзамен: title/intro', !!exam.title && !!exam.intro);
        check('[jobs-lab] экзамен: секций ≥ 3', (exam.sections || []).length >= 3, `${(exam.sections || []).length}`);
        check('[jobs-lab] экзамен: вопросов ≥ 12', qs >= 12, `${qs}`);
    }
}

console.log('\n=== Английский: аудирование и секции экзамена ===');
{
    const eng = COURSES.find((c) => c.id === 'english');
    check('Уроков английского ≥ 13', eng.lessons.length >= 13, `${eng.lessons.length}`);
    let listeningCount = 0;
    eng.lessons.forEach((l) => l.steps.forEach((s) => s.exercises.forEach((ex) => {
        if (ex.type === 'listening-audio') listeningCount++;
    })));
    check('Упражнений аудирования ≥ 22', listeningCount >= 22, `${listeningCount}`);
    const secIds = eng.exam.sections.map((s) => s.id);
    check('Есть секция listening', secIds.includes('listening'));
    check('Есть секция speaking', secIds.includes('speaking'));
    check('Есть секция reading', secIds.includes('reading'));
    check('Есть секция grammar', secIds.includes('grammar'));
    check('Есть секция vocabulary', secIds.includes('vocabulary'));
    const listeningSec = eng.exam.sections.find((s) => s.id === 'listening');
    check('Аудирование: все вопросы типа listening-audio', listeningSec.questions.every((q) => q.type === 'listening-audio'));
    const speakingSec = eng.exam.sections.find((s) => s.id === 'speaking');
    check('Говорение: все вопросы типа speaking', speakingSec.questions.every((q) => q.type === 'speaking'));
}

console.log('\n=== Диалоги с собеседником ===');
{
    const DIALOGUES = vm.runInContext('DIALOGUES', ctx);
    const Dialogue = vm.runInContext('Dialogue', ctx);
    check('Диалогов ≥ 6', DIALOGUES.length >= 6, `${DIALOGUES.length}`);
    let bad = null;
    let turnsTotal = 0;
    for (const d of DIALOGUES) {
        if (!d.id || !d.title || !d.level || !d.icon || !d.scene || !d.goal) bad = `диалог ${d.id}: нет метаданных`;
        if (!d.turns || d.turns.length < 4) bad = `диалог ${d.id}: реплик < 4`;
        for (const t of d.turns) {
            turnsTotal++;
            if (!t.bot || !t.ru || !t.hint || !t.sample) bad = `${d.id}: реплика без текста/перевода/подсказки/эталона`;
            if (!t.keywords || t.keywords.length < 3) bad = `${d.id}: мало ключевых слов`;
            if (!t.reactGood || !t.reactBad) bad = `${d.id}: нет реакций`;
        }
    }
    check('Все диалоги корректны', !bad, bad || '');
    console.log(`     всего реплик в диалогах: ${turnsTotal}`);
    check('Реплик всего ≥ 30', turnsTotal >= 30, `${turnsTotal}`);

    // Чистая проверка реплики: смысл по ключевым словам.
    const standup = DIALOGUES.find((d) => d.id === 'standup');
    const good = Dialogue.scoreTurn(standup.turns[0], 'The deployment went well, I checked all the services');
    check('Диалог: полный ответ = 100%', good.score === 100 && good.ok, JSON.stringify(good));
    const badAnswer = Dialogue.scoreTurn(standup.turns[0], 'I do not know');
    check('Диалог: пустой по смыслу ответ не проходит', badAnswer.ok === false, `score=${badAnswer.score}`);
    const silence = Dialogue.scoreTurn(standup.turns[0], '');
    check('Диалог: тишина = 0%', silence.score === 0 && silence.ok === false);

    // Сохранение и чтение результатов диалогов.
    const all = Dialogue.loadResults();
    check('loadResults возвращает объект', typeof all === 'object' && all !== null);
}

console.log('\n=== Движок входного тестирования (Placement) ===');
{
    const Placement = vm.runInContext('Placement', ctx);
    const els = {};
    const mk = (id) => ({ id, innerHTML: '', textContent: '', style: {}, dataset: {}, className: '',
        classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
        appendChild() {}, addEventListener() {}, querySelectorAll: () => [], querySelector: () => null,
        closest: () => ({ classList: { toggle() {} } }) });
    sandbox.document.getElementById = (id) => els[id] || (els[id] = mk(id));

    const math = COURSES.find((c) => c.id === 'math-analysis');
    const def = math.placement;

    // Чистая функция уровней.
    check('levelFor: 0% → первый уровень', Placement.levelFor(def, 0).idx === 0);
    check('levelFor: 100% → последний уровень', Placement.levelFor(def, 100).idx === def.levels.length - 1);
    check('levelFor: 40% → «База школы» (min 35)', Placement.levelFor(def, 40).level.name === 'База школы');

    // Полное прохождение теста: все ответы верные.
    Placement.start('math-analysis', def);
    check('Placement.start переводит в intro', Placement.isActive() === true && Placement.getState().phase === 'intro');
    check('Intro отрисован в #examBody', els.examBody.innerHTML.includes('Входное тестирование'));
    Placement.getState().phase = 'question';
    Placement.render();
    // renderQuestion собирает DOM через createElement/appendChild, поэтому в заглушке
    // проверяем появление контейнеров упражнения, а не innerHTML.
    check('Вопрос отрисован (контейнеры упражнения созданы)', !!els.placementHolder && !!els.placementNextHolder);
    let guard = 0;
    while (Placement.getState() && Placement.getState().phase === 'question' && guard < 200) {
        guard++;
        Placement.getState().currentResult = { ok: true, skipped: false };
        Placement.advance();
    }
    check('Тест дошёл до результата', Placement.getState().phase === 'done', `фаза: ${Placement.getState().phase}`);
    const saved = Placement.loadResult('math-analysis');
    check('Результат сохранён: 100%', saved && saved.score === 100, JSON.stringify(saved && saved.score));
    check('Результат: рекомендован последний урок', saved && saved.startLesson === def.levels[def.levels.length - 1].startLesson, `${saved && saved.startLesson}`);
    check('Сводка сохранена (для значков курсов)', Placement.loadSummary()['math-analysis'] !== undefined);
    Placement.reset();

    // Пропуск теста целиком.
    Placement.start('diffeq', COURSES.find((c) => c.id === 'diffeq').placement);
    Placement.skipTest();
    const skipped = Placement.loadResult('diffeq');
    check('skipTest сохраняет пометку skipped', skipped && skipped.skipped === true);
    check('skipTest: старт с первого урока', skipped.startLesson === 1);
    Placement.reset();
}

console.log('\n=== Экзамены: движок (start/advance) ===');
{
    const Exam = vm.runInContext('Exam', ctx);
    const eng = COURSES.find((c) => c.id === 'english');
    Exam.start('english', eng.exam);
    check('Exam.start переводит в intro', Exam.isActive() === true);
    const st = Exam.getState();
    check('State: фаза intro', st.phase === 'intro');

    st.phase = 'question';
    Exam.render();
    let guard = 0;
    while (Exam.getState() && Exam.getState().phase === 'question' && guard < 200) {
        guard++;
        const s2 = Exam.getState();
        s2.currentResult = { section: eng.exam.sections[s2.sectionIdx].id, ok: true };
        Exam.advance();
    }
    check('Экзамен дошёл до результата', Exam.getState().phase === 'done', `фаза: ${Exam.getState().phase}`);
    const saved = Exam.loadResult('english');
    check('Результат сохранён и 100% при всех верных', saved && saved.score === 100, JSON.stringify(saved && saved.score));
    check('Результат: passed=true', saved.passed === true);
    Exam.reset();
}

console.log(`\nИТОГО: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
