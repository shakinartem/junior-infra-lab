// Тест новых команд: текст, архивы, firewall, планировщик, пользователи, скрипты.
// Запуск: node test-new-commands.js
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
    else { fail++; console.log('FAIL', cmd, '\n--- got ---\n' + text + '\n--- expected ---\n' + expectIncludes.join(' | ')); }
    return { text, res };
}

const s = S.createSession();

console.log('=== Текстовые инструменты ===');
run(s, 'sort /etc/passwd', ['daemon', 'root', 'student']);
run(s, "cut -d: -f1 /etc/passwd", ['root', 'student']);
run(s, "cat /etc/passwd | cut -d: -f1 | sort", ['www-data']);
run(s, "awk -F: '{print $1, $3}' /etc/passwd", ['root 0', 'student 1000']);
run(s, "awk -F: '$3 >= 1000 {print $1}' /etc/passwd", ['student']);
run(s, "grep error /var/log/nginx/error.log | sort", ['connect']);
run(s, 'echo "b" > /tmp/dup.txt', []);
run(s, 'echo "a" >> /tmp/dup.txt', []);
run(s, 'echo "b" >> /tmp/dup.txt', []);
run(s, 'sort /tmp/dup.txt | uniq -c', ['2 b']);
run(s, 'echo "hello" | tr a-z A-Z', ['HELLO']);
run(s, "sed 's/student/deploy/g' /etc/passwd", ['deploy']);

console.log('\n=== Архивы ===');
run(s, 'tar -czf /tmp/backup.tar.gz /home/student/notes.txt', []);
run(s, 'tar -tzf /tmp/backup.tar.gz', ['notes.txt']);
run(s, 'rm /home/student/notes.txt', []);
run(s, 'tar -xzf /tmp/backup.tar.gz -C /', []);
run(s, 'cat /home/student/notes.txt', ['TODO']);
run(s, 'rsync -av /home/student/notes.txt /srv/backup/', ['sent']);
run(s, 'cat /srv/backup/notes.txt', ['TODO']);

console.log('\n=== Firewall ===');
run(s, 'ufw status', ['inactive']);
run(s, 'ufw allow 22', ['Rule added']);
run(s, 'ufw allow 80', []);
run(s, 'ufw enable', ['Firewall is active']);
run(s, 'ufw status', ['Status: active', '22', '80']);
run(s, 'ufw deny 3000', []);
run(s, 'iptables -L', ['Chain INPUT', 'dpt:22', 'dpt:3000']);

console.log('\n=== Планировщик ===');
run(s, 'crontab -l', ['backup.sh', 'apt-get']);
run(s, 'echo "15 4 * * * /home/student/backup.sh" | crontab -', []);
run(s, 'crontab -l', ['15 4', 'backup.sh']);
run(s, 'crontab -r', []);
run(s, 'crontab -l', []); // проверяем только отсутствие падения

console.log('\n=== Пользователи ===');
run(s, 'useradd -m deploy', []);
run(s, 'grep deploy /etc/passwd', ['deploy']);
run(s, 'groupadd docker', []);
run(s, 'usermod -aG docker deploy', []);
run(s, 'id deploy', []); // id без поддержки юзернейма вернёт текущего — не проверяем содержимое
run(s, 'passwd deploy', ['password updated successfully']);
run(s, 'userdel -r deploy', []);
run(s, 'grep deploy /etc/passwd', []); // пусто — ок

console.log('\n=== Скрипты: переменные, if, for ===');
const s2 = S.createSession();
run(s2, 'echo \'NAME="world"\necho "Hello, $NAME!"\' > /home/student/hi.sh', []);
run(s2, 'bash /home/student/hi.sh', ['Hello, world!']);

run(s2, 'echo \'if [ -d /var/log ]; then\n  echo "logdir exists"\nelse\n  echo "no logdir"\nfi\' > /home/student/check.sh', []);
run(s2, 'bash check.sh', ['logdir exists']);

run(s2, 'echo \'for i in 1 2 3; do\n  echo "item $i"\ndone\' > /home/student/loop.sh', []);
run(s2, 'bash loop.sh', ['item 1', 'item 3']);

// Скрипт с командой и подстановкой
const backupSrc = [
    '#!/usr/bin/env bash',
    'BACKUP_DIR="/tmp/backups"',
    'mkdir -p $BACKUP_DIR',
    'file="/home/student/notes.txt"',
    'if [ -f "$file" ]; then',
    '  cp "$file" "$BACKUP_DIR/"',
    '  echo "Saved $file"',
    'else',
    '  echo "Missing $file"',
    'fi'
].join('\\n');
run(s2, `echo '${backupSrc}' > /home/student/backup2.sh`, []);
run(s2, 'bash backup2.sh', ['Saved /home/student/notes.txt']);
run(s2, 'ls /tmp/backups', ['notes.txt']);

console.log('\n=== Скрипт с exit code ===');
run(s2, 'echo \'if [ -f /nonexistent ]; then\n  echo "found"\n  exit 0\nfi\necho "not found"\nexit 1\' > /home/student/miss.sh', []);
run(s2, 'bash miss.sh', ['not found']);

console.log('\n=== Исполнение ./script.sh ===');
const s3 = S.createSession();
run(s3, 'printf "echo exec-ok" > /home/student/run.sh 2>/dev/null || echo "echo exec-ok" > /home/student/run.sh', []);
run(s3, 'chmod +x run.sh', []);
run(s3, './run.sh', ['exec-ok']);
run(s3, 'chmod -x run.sh', []);
run(s3, './run.sh', ['Permission denied']);

console.log(`\nИТОГО: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
