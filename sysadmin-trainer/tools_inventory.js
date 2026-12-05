// Инвентаризация платформы: что реально лежит в курсах, экзаменах, темах разговоров.
// Запуск: node tools_inventory.js
const fs = require('fs');
const vm = require('vm');

// Порядок как в index.html: сначала данные, реестр — последним (он собирает COURSES).
const files = [
    'js/lessons.js', 'js/lessons-advanced.js', 'js/mic.js', 'js/conversation.js',
    'js/dialogue.js', 'js/courses/english.js',
    'js/courses/esperanto.js', 'js/courses/python.js', 'js/courses/pentest.js',
    'js/courses/sql.js', 'js/courses/git.js', 'js/courses/crypto.js',
    'js/courses/networks.js', 'js/courses/kubernetes.js', 'js/courses/ansible.js',
    'js/courses/monitoring.js', 'js/courses/math-analysis.js', 'js/courses/diffeq.js',
    'js/courses/probability.js', 'js/courses/marketing.js', 'js/courses/jobs.js', 'js/courses/jobs-lab.js', 'js/courses/registry.js',
];

const sandbox = { console, window: {}, localStorage: { getItem: () => null, setItem() {} }, document: { addEventListener() {} } };
const ctx = vm.createContext(sandbox);
const loaded = [];
for (const f of files) {
    if (!fs.existsSync(f)) continue;
    try { vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f }); loaded.push(f); }
    catch (e) { console.log('!! не загрузился', f, String(e.message).slice(0, 80)); }
}

const COURSES = vm.runInContext('typeof COURSES !== "undefined" ? COURSES : []', ctx);
let totSteps = 0, totEx = 0, totExamQ = 0, totPlacementQ = 0, totScen = 0;

console.log('курс'.padEnd(22) + 'уроков'.padStart(7) + 'шагов'.padStart(7) + 'упр.'.padStart(6) +
            'экзам.секц'.padStart(11) + 'экзам.вопр'.padStart(11) + 'входн.вопр'.padStart(12));
for (const c of COURSES) {
    const lessons = c.lessons || [];
    const steps = lessons.reduce((a, l) => a + ((l.steps || []).length), 0);
    const ex = lessons.reduce((a, l) => a + ((l.steps || []).reduce((b, s) => b + ((s.exercises || []).length), 0)), 0);
    const scen = (c.scenarios || []).length;
    const examSec = c.exam && c.exam.sections ? c.exam.sections.length : 0;
    const examQ = c.exam && c.exam.sections ? c.exam.sections.reduce((a, s) => a + ((s.questions || []).length), 0) : 0;
    const plQ = c.placement && c.placement.questions ? c.placement.questions.length : 0;
    totSteps += steps; totEx += ex; totExamQ += examQ; totPlacementQ += plQ; totScen += scen;
    console.log(String(c.title || c.id).slice(0, 21).padEnd(22) + String(lessons.length).padStart(7) + String(steps).padStart(7) +
                String(ex).padStart(6) + String(examSec).padStart(11) + String(examQ).padStart(11) + String(plQ).padStart(12));
}
console.log('-'.repeat(70));
console.log('ИТОГО: курсов ' + COURSES.length + ', уроков ' + COURSES.reduce((a, c) => a + c.lessons.length, 0) +
            ', шагов ' + totSteps + ', упражнений ' + totEx + ', экзаменационных вопросов ' + totExamQ +
            ', вопросов входного теста ' + totPlacementQ + ', сценариев внутри курсов ' + totScen);

const topics = vm.runInContext('typeof CONVERSATION_TOPICS !== "undefined" ? CONVERSATION_TOPICS : []', ctx);
const rules = vm.runInContext('typeof MISTAKE_RULES !== "undefined" ? MISTAKE_RULES : []', ctx);
const aq = vm.runInContext('typeof AUDIO_PHRASES !== "undefined" ? AUDIO_PHRASES : []', ctx);
const dlg = vm.runInContext('typeof DIALOGUES !== "undefined" ? DIALOGUES : []', ctx);
const eq = vm.runInContext('typeof Mic !== "undefined" && Mic.EXAM_QUESTIONS ? Mic.EXAM_QUESTIONS.length : 0', ctx);
console.log('\nТемы разговоров: ' + topics.length + ' (en ' + topics.filter((t) => t.lang === 'en').length +
            ', eo ' + topics.filter((t) => t.lang === 'eo').length + '), вопросов в них: ' +
            topics.reduce((a, t) => a + ((t.questions || []).length), 0));
console.log('Сценарии диалогов: ' + dlg.length + ', реплик в них: ' + dlg.reduce((a, d) => a + ((d.turns || []).length), 0));
console.log('Правил словаря ошибок: ' + rules.length + ' · аудиофраз: ' + aq.length + ' · устный экзамен: ' + eq + ' вопросов');
