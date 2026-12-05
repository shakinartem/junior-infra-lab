// Headless-проверка UI тренажёра: DOM-заглушки + исполнение всех скриптов + init.
// Запуск: node test-app.js
const fs = require('fs');
const vm = require('vm');

const els = {};
function mk(id) {
    return {
        id, innerHTML: '', textContent: '', value: '', style: {}, dataset: {}, className: '',
        appended: [],
        classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
        appendChild(child) { this.appended.push(child && (child.textContent || child.className || '?')); },
        addEventListener() {}, focus() {}, scrollTop: 0, scrollHeight: 100,
        closest: () => ({ classList: { toggle() {}, remove() {} } }),
        querySelector: () => null,
        prepend() {},
    };
}

const sandbox = {
    document: {
        getElementById: (id) => els[id] || (els[id] = mk(id)),
        querySelectorAll: () => [],
        querySelector: () => null,
        createElement: () => mk('created'),
        addEventListener: (ev, fn) => { if (ev === 'DOMContentLoaded') sandbox.__init = fn; },
        body: { classList: { toggle() {}, add() {}, remove() {}, contains: () => false }, dataset: {}, appendChild() {} },
    },
    localStorage: {
        _d: {},
        getItem(k) { return this._d[k] || null; },
        setItem(k, v) { this._d[k] = String(v); },
        removeItem(k) { delete this._d[k]; },
    },
    // ИИ-мост в headless-тестах считается выключенным (никакой сети).
    fetch: () => Promise.reject(new TypeError('no network in tests')),
    AbortController,
    window: { scrollTo() {}, speechSynthesis: null, AudioContext: null },
    confirm: () => false,
    console, setTimeout, clearTimeout, setInterval: () => 0, clearInterval: () => {},
    Speech: null, // перезапишется из speech.js (в speech.js используется window.speechSynthesis)
};
sandbox.window.document = sandbox.document;
sandbox.window.addEventListener = () => {};

const ctx = vm.createContext(sandbox);
for (const f of ['js/fs.js', 'js/shell.js', 'js/lessons.js', 'js/lessons-advanced.js', 'js/speech.js', 'js/mic.js', 'js/ai.js', 'js/exercise.js', 'js/exam.js', 'js/placement.js', 'js/dialogue.js', 'js/conversation.js', 'js/mistakes.js', 'js/review.js', 'js/courses/english.js', 'js/courses/esperanto.js', 'js/courses/python.js', 'js/courses/pentest.js', 'js/courses/sql.js', 'js/courses/git.js', 'js/courses/crypto.js', 'js/courses/math-analysis.js', 'js/courses/diffeq.js', 'js/courses/probability.js', 'js/courses/marketing.js', 'js/courses/networks.js', 'js/courses/kubernetes.js', 'js/courses/ansible.js', 'js/courses/monitoring.js', 'js/courses/interview.js', 'js/courses/jobs.js', 'js/courses/jobs-lab.js', 'js/courses/registry.js', 'js/app.js']) {
    vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
}

sandbox.__init();

const checks = [];
function check(name, cond) {
    checks.push({ name, ok: !!cond });
    console.log((cond ? 'OK  ' : 'FAIL') + ' ' + name);
}

check('ALL_LESSONS = 17 дней', els.lessonNav.innerHTML.split('data-day=').length - 1 === 17);
check('XP-чип отрисован', /XP/.test(els.xpChip.textContent));
check('Панель статистики заполнена', els.statsPanel.innerHTML.includes('Шагов выполнено'));
check('Достижения отрисованы', els.statsPanel.innerHTML.includes('achievement'));
check('taskTitle заполнен', els.taskTitle.innerHTML.includes('День 1'));
check('taskTheory заполнен', els.taskTheory.innerHTML.length > 50);
check('cmd-chips для дня 1', els.taskCommands.innerHTML.includes('cmd-chip'));

// Входное тестирование: при пустом прогрессе панель открывается с intro курса SysAdmin.
check('Placement: кнопка теста уровня показана', els.placementBtn.style.display !== 'none');
check('Placement: панель открыта с intro', els.examBody.innerHTML.includes('Входное тестирование по Linux'));
check('Placement: заголовок панели переключён', els.examPanelTitle.textContent.includes('Входное тестирование'));

// Диалоги: список и открытие сценария рендерятся в панель.
const Dialogue = vm.runInContext('Dialogue', ctx);
const DLG_COUNT = vm.runInContext('DIALOGUES.length', ctx);
Dialogue.renderList();
check(`Диалоги: список отрисован (${DLG_COUNT} сценариев)`, (els.dialogueList.innerHTML.match(/data-dlg-open=/g) || []).length === DLG_COUNT);
Dialogue.open('standup');
check('Диалоги: реплика собеседника отрисована', els.dialogueBody.innerHTML.includes('Good morning'));
check('Диалоги: подсказка отрисована', els.dialogueBody.innerHTML.includes('Подсказка'));
const dlgState = Dialogue.getState();
check('Диалоги: состояние на первой реплике', dlgState && dlgState.turnIdx === 0 && dlgState.phase === 'turn');
Dialogue.close();

// Свободные разговоры: список тем и старт темы рендерятся в панель.
const Conversation = vm.runInContext('Conversation', ctx);
const TOPIC_COUNT = vm.runInContext('CONVERSATION_TOPICS.length', ctx);
Conversation.renderList();
const VISIBLE_TOPICS = vm.runInContext("CONVERSATION_TOPICS.filter((t) => !t.__free).length", ctx);
check(`Разговоры: список тем без ИИ (${VISIBLE_TOPICS})`, (els.convList.innerHTML.match(/data-conv-open=/g) || []).length === VISIBLE_TOPICS);
check('Разговоры: англ. и эсп. секции', els.convList.innerHTML.includes('Английский') && els.convList.innerHTML.includes('Эсперанто'));
Conversation.start('hobbies');
check('Разговоры: intro темы отрисован', els.convBody.innerHTML.includes('Хобби и свободное время'));
Conversation.begin(5);
check('Разговоры: первый вопрос собеседника', els.convBody.innerHTML.includes('What do you usually do in your free time'));
check('Разговоры: поле ответа и микрофон доступны', els.convBody.innerHTML.includes('convAnswer') && els.convBody.innerHTML.includes('convMicBtn'));
Conversation.close();
const APP_API = vm.runInContext('App', ctx);
check('Разговоры: App API награждает (rewardConversation есть)', typeof APP_API.rewardConversation === 'function' && typeof APP_API.rewardConversationTurn === 'function');

// Вкладка «Мои ошибки»: рендер и маршрут.
const Mistakes = vm.runInContext('Mistakes', ctx);
Mistakes.add({ wrong: 'I am agree', right: 'I agree', why: 'agree — глагол', source: 'rule', lang: 'en' });
vm.runInContext('Mistakes.render()', ctx);
check('Ошибки: вкладка отрисована', els.mistakesBody.innerHTML.includes('Мои ошибки'));
check('Ошибки: карточка с исправлением', els.mistakesBody.innerHTML.includes('I agree'));
check('Статистика: строка словаря ошибок', els.statsPanel.innerHTML.includes('Ошибок в словаре'));

// Новые курсы: реестр содержит все курсы и у каждого есть входной тест.
const COURSES_APP = vm.runInContext('COURSES', ctx);
check('Реестр: 19 курсов', COURSES_APP.length === 19);
check('Реестр: у всех курсов есть placement', COURSES_APP.every((c) => c.placement && c.placement.questions.length >= 10));

// Повторение пройденного: расписание Лейтнера.
{
    const R = vm.runInContext('Review', ctx);
    check('Review.nextBox: успех двигает вперёд', R.nextBox(0, true) === 1 && R.nextBox(4, true) === 5);
    check('Review.nextBox: потолок 5', R.nextBox(5, true) === 5);
    check('Review.nextBox: «забыл» возвращает в 0', R.nextBox(4, false) === 0);
    const day = 24 * 60 * 60 * 1000;
    check('Review.dueAt: коробка 0 — сразу', R.dueAt(0, 1000) === 1000);
    check('Review.dueAt: коробка 1 — через день', R.dueAt(1, 1000) === 1000 + day);
    check('Review.dueAt: коробка 3 — через 7 дней', R.dueAt(3, 0) === 7 * day, String(R.dueAt(3, 0) / day));
    check('Review.dueAt: коробка 5 — через 35 дней', R.dueAt(5, 0) === 35 * day, String(R.dueAt(5, 0) / day));
    const adv = R.advance(null, true, 0);
    check('Review.advance: новая запись — box 1, seen 1', adv.box === 1 && adv.seen === 1 && adv.wrong === 0, JSON.stringify(adv));
    const adv2 = R.advance(adv, false, 0);
    check('Review.advance: провал — box 0 и счётчик ошибок', adv2.box === 0 && adv2.wrong === 1, JSON.stringify(adv2));
    const store = { 'a|d1s0': { due: 100, box: 1 }, 'a|d1s1': { due: 900, box: 2 }, 'a|d2s0': { due: 500, box: 1 } };
    check('Review.dueEntries: только просроченные, по возрастанию', JSON.stringify(R.dueEntries(store, 600)) === JSON.stringify(['a|d1s0', 'a|d2s0']), JSON.stringify(R.dueEntries(store, 600)));
    check('Review.keyOf: формат курс|день|шаг', R.keyOf('sysadmin', 3, 2) === 'sysadmin|d3s2', R.keyOf('sysadmin', 3, 2));
    check('Review.stats: считает коробки и долги', typeof R.stats() === 'object' && 'due' in R.stats());
}

// Симуляция: открыть день 17 (испытание) → сцена ломает машину.
const App = vm.runInContext('App', ctx);
els.termOutput.appended.length = 0;
// Прямой доступ к обработчику нет, но init уже прошёл; проверим setup через lessons-advanced напрямую.
const LESSONS_ADVANCED = vm.runInContext('LESSONS_ADVANCED', ctx);
const day17 = LESSONS_ADVANCED.find((l) => l.id === 17);
check('День 17 помечен hard', day17.hard === true);
check('У дня 17 есть setup', typeof day17.setup === 'function');

// Проверим сам setup на свежей сессии.
const Shell = vm.runInContext('Shell', ctx);
const s17 = Shell.createSession();
day17.setup(s17);
const app17 = s17.containers.find((c) => c.name === 'app-lab');
const pg17 = s17.containers.find((c) => c.name === 'postgres-lab');
check('setup: app-lab остановлен', app17.status.startsWith('Exited'));
check('setup: postgres-lab остановлен', pg17.status.startsWith('Exited'));
const curlRes = Shell.run(s17, 'curl -i http://app-lab.local');
check('setup: curl отдаёт 502', curlRes.lines.map((l) => l.text).join(' ').includes('502'));

// Симуляция полного прохождения дня 17 (решение из теста).
const HARD = [
    ['curl -i http://app-lab.local'],
    ['systemctl status nginx', 'docker ps -a'],
    ['tail -n 3 /var/log/nginx/error.log', 'docker logs app-lab'],
    ['docker ps -a', 'ss -lntp'],
    ['docker start postgres-lab', 'docker start app-lab'],
    ['curl -i http://app-lab.local'],
    ['echo "502 incident: postgres was down, fixed with docker start postgres-lab and docker start app-lab" > ~/postmortem.md'],
];
const s2 = Shell.createSession();
day17.setup(s2);
let solved = 0;
for (let i = 0; i < day17.steps.length; i++) {
    for (const cmd of HARD[i]) {
        const r = Shell.run(s2, cmd);
        s2.lastCmd = cmd;
        s2.lastOut = r.lines.map((l) => l.text);
        if (day17.steps[i].verify(s2, cmd, s2.lastOut) === null) { solved++; break; }
    }
}
check(`День 17: решено шагов ${solved}/${day17.steps.length}`, solved === day17.steps.length);

// Аудио-фразы.
const phrases = vm.runInContext('AUDIO_PHRASES', ctx);
check('Аудио-фраз ≥ 15', phrases.length >= 15);

// Микрофон и устный экзамен.
check('Mic подключён', typeof vm.runInContext('typeof Mic', ctx) === 'string' && vm.runInContext('typeof Mic', ctx) === 'object');
const examQs = vm.runInContext('Mic.EXAM_QUESTIONS.length', ctx);
check('Вопросы экзамена загружены (≥6)', examQs >= 6);
const micSupported = vm.runInContext('Mic.isSupported()', ctx);
check('Mic.isSupported() в песочнице = false (нет SpeechRecognition)', micSupported === false);
const pron = vm.runInContext("Mic.scorePronunciation('The service is running', 'the service is running')", ctx);
check('Оценка произношения точного текста = 100', pron === 100);

const failed = checks.filter((c) => !c.ok);
console.log(`\nИТОГО: ${checks.length - failed.length} passed, ${failed.length} failed`);
process.exit(failed.length ? 1 : 0);
