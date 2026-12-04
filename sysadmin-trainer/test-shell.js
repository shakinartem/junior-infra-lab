// Тест shell-движка: прогоняет команды против виртуальной ФС в Node.
// Запуск: node test-shell.js
const fs = require('fs');
const vm = require('vm');

const sandbox = { console };
vm.createContext(sandbox);
for (const f of ['js/fs.js', 'js/shell.js', 'js/lessons.js']) {
    vm.runInContext(fs.readFileSync(f, 'utf8'), sandbox, { filename: f });
}

const S = vm.runInContext('Shell', sandbox);

let pass = 0, fail = 0;

function run(session, cmd, expectIncludes) {
    const res = S.run(session, cmd);
    const text = res.lines.map((l) => l.text).join('\n');
    const ok = expectIncludes === undefined || expectIncludes.every((e) => text.includes(e));
    if (ok) { pass++; console.log('OK  ', cmd); }
    else { fail++; console.log('FAIL', cmd, '\n--- got ---\n' + text + '\n--- expected to include ---\n' + expectIncludes.join('\n')); }
    return { text, res };
}

const s = S.createSession();

console.log('=== Браузерные условия (нет Node-глобалов) ===');
{
    // Раньше песочница подсовывала Buffer, и «ls -l» падал в браузере молча.
    const nodeGlobals = vm.runInContext('typeof Buffer + "/" + typeof require', sandbox);
    if (nodeGlobals === 'undefined/undefined') { pass++; console.log('OK   в песочнице нет Buffer и require (как в браузере)'); }
    else { fail++; console.log('FAIL песочница всё ещё даёт Node-глобалы:', nodeGlobals); }
    const sB = S.createSession();
    const r1 = S.run(sB, 'ls -l');
    const t1 = r1.lines.map((l) => l.text).join('\n');
    if (r1.lines.length > 1 && t1.includes('total') && t1.includes('README.txt')) { pass++; console.log('OK   ls -l выводит подробный список'); }
    else { fail++; console.log('FAIL ls -l без вывода:\n' + t1); }
    const r2 = S.run(sB, 'ls -la');
    const t2 = r2.lines.map((l) => l.text).join('\n');
    if (t2.includes('.') && t2.includes('..')) { pass++; console.log('OK   ls -la показывает скрытые и . / ..'); }
    else { fail++; console.log('FAIL ls -la без вывода:\n' + t2); }
    const r3 = S.run(sB, 'll');
    if (r3.lines.length > 1) { pass++; console.log('OK   псевдоним ll работает'); }
    else { fail++; console.log('FAIL ll без вывода'); }
}

console.log('=== Базовые команды ===');
run(s, 'pwd', ['/home/student']);
run(s, 'ls', ['README.txt', 'notes.txt']);
run(s, 'cat README.txt', ['Учебный сервер']);
run(s, 'cd /var/log', []);
run(s, 'pwd', ['/var/log']);
run(s, 'ls', ['syslog', 'auth.log']);
run(s, 'cd /home/student', []);
run(s, 'mkdir -p test/deep', []);
run(s, 'ls', ['test']);
run(s, 'echo "hello world" > test/file.txt', []);
run(s, 'cat test/file.txt', ['hello world']);
run(s, 'echo "second" >> test/file.txt', []);
run(s, 'cat test/file.txt', ['second']);
run(s, 'cp test/file.txt test/copy.txt', []);
run(s, 'ls test', ['copy.txt']);
run(s, 'mv test/copy.txt test/renamed.txt', []);
run(s, 'ls test', ['renamed.txt']);
run(s, 'rm test/renamed.txt', []);
run(s, 'ls test', ['file.txt']);
run(s, 'rm -r test', []);

console.log('\n=== Pipes и grep ===');
run(s, 'cat /var/log/nginx/access.log | grep 500', ['500']);
run(s, 'cat /var/log/nginx/error.log | grep refused | wc -l', ['2']);
run(s, 'head -n 3 /var/log/nginx/access.log', ['GET']);
run(s, 'tail -n 2 /var/log/nginx/error.log', ['buffered']);
run(s, 'grep -i error /var/log/app.log', ['ERROR']);
run(s, 'find /etc -name "*.conf"', ['/etc/nginx/nginx.conf']);

console.log('\n=== Права ===');
run(s, 'ls -l backup.sh', ['rw-r--r--']);
run(s, 'chmod +x backup.sh', []);
run(s, 'ls -l backup.sh', ['rwxr-xr-x']);
run(s, 'touch secret.txt', []);
run(s, 'chmod 600 secret.txt', []);
run(s, 'ls -l secret.txt', ['rw-------']);
run(s, 'chmod 644 secret.txt', []);
run(s, 'ls -l secret.txt', ['rw-r--r--']);

console.log('\n=== Процессы ===');
run(s, 'ps aux', ['dockerd', 'nginx']);
run(s, 'ps aux | grep dd', ['dd if=/dev/zero']);
run(s, 'kill 2311', []);
run(s, 'ps aux | grep dd', []);

console.log('\n=== Диск и память ===');
run(s, 'df -h', ['82%', '/dev/sda2']);
run(s, 'du -sh /var/log', ['19G']);
run(s, 'free -h', ['Mem:']);
run(s, 'uptime', ['load average']);

console.log('\n=== Сервисы ===');
run(s, 'systemctl status nginx', ['active (running)']);
run(s, 'systemctl status app', ['inactive (dead)']);
run(s, 'systemctl start app', []);
run(s, 'systemctl enable app', ['Created symlink']);
run(s, 'systemctl is-active app', ['active']);
run(s, 'journalctl -u app', ['Started']);
run(s, 'systemctl --failed', []);

console.log('\n=== Сеть ===');
run(s, 'ip a', ['10.0.0.11']);
run(s, 'ip r', ['default via']);
run(s, 'ss -lntp', ['LISTEN']);
run(s, 'ping 10.0.0.1', ['0% packet loss']);
run(s, 'dig app-lab.local', ['10.0.0.11']);
run(s, 'curl -i http://app-lab.local', ['200']);

console.log('\n=== Docker ===');
run(s, 'docker ps -a', ['app-lab', 'web-old']);
run(s, 'docker logs app-lab', ['readiness probe']);
run(s, 'docker images', ['postgres']);
run(s, 'docker start web-old', []);
run(s, 'docker ps', ['web-old']);

console.log('\n=== Сценарий инцидента 502 ===');
const s2 = S.createSession();
// Ломаем: база упала, приложение упало.
s2.containers.find((c) => c.name === 'postgres-lab').status = 'Exited (1) 1 minute ago';
s2.containers.find((c) => c.name === 'app-lab').status = 'Exited (1) 30 seconds ago';
run(s2, 'curl -i http://app-lab.local', ['502']);
run(s2, 'docker start postgres-lab', []);
run(s2, 'docker start app-lab', []);
run(s2, 'curl -i http://app-lab.local', ['200']);

console.log('\n=== Пайп systemctl is-active ===');
const s3 = S.createSession();
run(s3, 'systemctl is-active nginx', ['active']);
run(s3, 'systemctl stop nginx', []);
run(s3, 'curl http://app-lab.local', ['Connection refused']);

console.log('\n=== Задачи экзамена ===');
const s4 = S.createSession();
run(s4, 'echo "" > /var/log/nginx/access.log', []);
run(s4, 'cat /var/log/nginx/access.log', ['']);

console.log(`\nИТОГО: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
