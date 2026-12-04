// Проверочный render-флоу дашборда без браузера: заглушки DOM + data.js/app.js.
// Использовать: node test-render.js — печатает счётчики секций.
const fs = require('fs');
const vm = require('vm');

const path = require('path');
const data = fs.readFileSync(path.join(__dirname, 'data.js'), 'utf8');
const app = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');

const els = {};
function mk(id) {
    return {
        id,
        innerHTML: '',
        textContent: '',
        style: {},
        value: '',
        dataset: {},
        classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
        appendChild() {},
        addEventListener() {},
        closest: () => ({ classList: { toggle() {}, remove() {} } }),
        prepend() {},
    };
}
['completedCount', 'totalCheckpoints', 'progressFill', 'dayNavButtons', 'daysOverview',
 'daySections', 'vocabGrid', 'englishPlan', 'resourcesContainer', 'coursesContainer',
 'cardsContainer'].forEach((id) => { els[id] = mk(id); });
const mainContent = mk('main');

const sandbox = {
    document: {
        getElementById: (id) => els[id] || mk(id),
        querySelectorAll: () => [],
        querySelector: (sel) => (sel === '.main-content' ? mainContent : null),
        addEventListener: (ev, fn) => { if (ev === 'DOMContentLoaded') sandbox.__init = fn; },
        createElement: () => mk('el'),
    },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    window: { scrollTo() {} },
    confirm: () => false,
    console,
};
sandbox.window.document = sandbox.document;
sandbox.window.addEventListener = () => {};

const ctx = vm.createContext(sandbox);
vm.runInContext(data, ctx, { filename: 'data.js' });
vm.runInContext(app, ctx, { filename: 'app.js' });
sandbox.__init();

console.log('WEEK_PLAN days:', vm.runInContext("WEEK_PLAN.length", ctx));
console.log('daysOverview html length:', els.daysOverview.innerHTML.length);
console.log('daySections html length:', els.daySections.innerHTML.length);
console.log('resources html length:', els.resourcesContainer.innerHTML.length);
console.log('courses html length:', els.coursesContainer.innerHTML.length);
console.log('cards html length:', els.cardsContainer.innerHTML.length);
console.log('vocab html length:', els.vocabGrid.innerHTML.length);
console.log('englishPlan html length:', els.englishPlan.innerHTML.length);
console.log('totalCheckpoints text:', els.totalCheckpoints.textContent);
console.log('resources href count:', (els.resourcesContainer.innerHTML.match(/href="/g) || []).length);
console.log('courses href count:', (els.coursesContainer.innerHTML.match(/href="/g) || []).length);
