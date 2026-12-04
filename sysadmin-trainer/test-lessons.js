// Тест проходимости уроков: для каждого шага выполняем команды из подсказок
// (или явные команды решения для испытаний) и проверяем, что verify() возвращает null.
// Запуск: node test-lessons.js
const fs = require('fs');
const vm = require('vm');

const sandbox = { console };
vm.createContext(sandbox);
for (const f of ['js/fs.js', 'js/shell.js', 'js/lessons.js', 'js/lessons-advanced.js']) {
    vm.runInContext(fs.readFileSync(f, 'utf8'), sandbox, { filename: f });
}

const S = vm.runInContext('Shell', sandbox);
const LESSONS = vm.runInContext('LESSONS', sandbox);
const ADV = vm.runInContext('LESSONS_ADVANCED', sandbox);
const ALL = LESSONS.concat(ADV);

// Для испытаний (hard, без подсказок в UI) тест знает решение.
// Формат: 'день:шаг' -> массив команд.
const HARD_SOLUTIONS = {
    '17:1': ['curl -i http://app-lab.local'],
    '17:2': ['systemctl status nginx', 'docker ps -a'],
    '17:3': ['tail -n 3 /var/log/nginx/error.log', 'docker logs app-lab'],
    '17:4': ['docker ps -a', 'ss -lntp'],
    '17:5': ['docker start postgres-lab', 'docker start app-lab'],
    '17:6': ['curl -i http://app-lab.local'],
    '17:7': ['echo "15 4 * * * backup" > ~/postmortem.md', 'echo "502 incident: postgres was down, fixed with docker start postgres-lab and docker start app-lab" > ~/postmortem.md']
};

let pass = 0, fail = 0;
const problems = [];

for (const lesson of ALL) {
    const s = S.createSession();
    // Дни с собственной сценарной подготовкой (например, испытание «сломанный релиз»).
    if (typeof lesson.setup === 'function') lesson.setup(s);
    for (let i = 0; i < lesson.steps.length; i++) {
        const step = lesson.steps[i];
        const solutionKey = `${lesson.id}:${i + 1}`;
        const cmds = (step.commands && step.commands.length) ? step.commands : (HARD_SOLUTIONS[solutionKey] || []);
        let ok = false;
        for (const cmd of cmds) {
            const res = S.run(s, cmd);
            s.lastCmd = cmd;
            s.lastOut = res.lines.map((l) => l.text);
            // Для испытаний solution-команды могут быть «тихими» сбросами состояния;
            // последняя команда дня 17 — запись файла, проверим её отдельно ниже.
            let verdict;
            try {
                verdict = step.verify(s, cmd, s.lastOut);
            } catch (e) {
                verdict = 'ИСКЛЮЧЕНИЕ: ' + e.message;
            }
            if (verdict === null) { ok = true; break; }
        }
        if (ok) {
            pass++;
        } else {
            fail++;
            let verdict = '?';
            try {
                verdict = step.verify(s, s.lastCmd || '', s.lastOut || []);
            } catch (e) { verdict = 'EXC: ' + e.message; }
            problems.push(`День ${lesson.id} шаг ${i + 1} «${step.title}»: ${verdict}`);
        }
    }
}

console.log(`Шагов пройдено: ${pass}, провалено: ${fail}`);
if (problems.length) {
    console.log('\nПроблемные шаги:');
    problems.forEach((p) => console.log(' -', p));
    process.exit(1);
}
console.log('Все уроки проходимы командами из подсказок / решениями испытаний.');
