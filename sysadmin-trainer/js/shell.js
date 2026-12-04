// Shell-движок тренажёра: парсер команд, пайпы, редиректы и 45+ команд
// против виртуальной файловой системы и виртуального окружения сервера.

const Shell = (() => {
    // ---------- Парсер ----------

    // Разбить строку на токены с учётом кавычек.
    function tokenize(line) {
        const tokens = [];
        let cur = '';
        let quote = null;
        let has = false;
        for (const ch of line) {
            if (quote) {
                if (ch === quote) { quote = null; }
                else cur += ch;
            } else if (ch === '"' || ch === "'") {
                quote = ch; has = true;
            } else if (/\s/.test(ch)) {
                if (cur || has) { tokens.push(cur); cur = ''; has = false; }
            } else {
                cur += ch;
            }
        }
        if (cur || has) tokens.push(cur);
        return tokens;
    }

    // Поддержка псевдонимов для привычных коротких команд.
    const ALIASES = { ll: ['ls', '-l', '-a'], la: ['ls', '-a'], l: ['ls'] };

    // ---------- Сессия ----------

    function createSession() {
        const session = {
            fs: FS.buildInitial(),
            cwd: '/home/student',
            user: 'student',
            host: 'srv-lab',
            history: [],
            services: {
                'nginx.service': { desc: 'A high performance web server and a reverse proxy server', active: true, enabled: true },
                'postgresql.service': { desc: 'PostgreSQL RDBMS', active: true, enabled: true },
                'ssh.service': { desc: 'OpenBSD Secure Shell server', active: true, enabled: true },
                'cron.service': { desc: 'Regular background program processing daemon', active: true, enabled: true },
                'app.service': { desc: 'Junior infra lab application', active: false, enabled: false }
            },
            containers: [
                { id: 'a1b2c3d4e5f6', name: 'app-lab', image: 'junior-infra-lab-app:0.1.0', status: 'Up 2 hours', ports: '0.0.0.0:3000->3000/tcp', logs: ['2026-11-15 09:58:02 INFO  service starting', '2026-11-15 10:12:44 ERROR database timeout, retrying', '2026-11-15 10:13:01 WARN  readiness probe returned 503'] },
                { id: 'f6e5d4c3b2a1', name: 'postgres-lab', image: 'postgres:16-alpine', status: 'Up 2 hours', ports: '5432/tcp', logs: ['2026-11-15 09:57:10 LOG  database system is ready to accept connections'] },
                { id: '998877665544', name: 'web-old', image: 'nginx:1.27-alpine', status: 'Exited (0) 3 days ago', ports: '', logs: ['2026/11/12 14:02:11 [notice] 1#1: signal process started', '2026/11/12 14:02:11 [notice] 1#1: exit'] }
            ],
            images: [
                { repo: 'junior-infra-lab-app', tag: '0.1.0', size: '58.2MB' },
                { repo: 'postgres', tag: '16-alpine', size: '244MB' },
                { repo: 'nginx', tag: '1.27-alpine', size: '42.1MB' },
                { repo: 'prom/prometheus', tag: 'v2.55.1', size: '268MB' }
            ],
            journal: [
                { ts: 'Nov 15 09:30:01', unit: 'cron.service', msg: 'Started Daily apt download activities.' },
                { ts: 'Nov 15 09:41:12', unit: 'nginx.service', msg: 'Scheduled restart job, restart counter is at 1.' },
                { ts: 'Nov 15 09:58:02', unit: 'app.service', msg: 'Failed with result exit-code.' },
                { ts: 'Nov 15 10:02:44', unit: 'docker.service', msg: 'container app-lab-healthcheck: /ready returned 503' },
                { ts: 'Nov 15 10:14:09', unit: 'nginx.service', msg: 'an upstream response is buffered to a temporary file' }
            ],
            listeners: [
                { proto: 'tcp', addr: '0.0.0.0:22', proc: 'sshd' },
                { proto: 'tcp', addr: '0.0.0.0:80', proc: 'nginx', service: 'nginx.service' },
                { proto: 'tcp', addr: '127.0.0.1:3000', proc: 'docker-proxy', service: null },
                { proto: 'tcp', addr: '127.0.0.1:5432', proc: 'postgres' },
                { proto: 'tcp', addr: '127.0.0.1:9090', proc: 'prometheus' }
            ],
            disk: [
                { fs: '/dev/sda2', type: 'ext4', size: '40G', used: '31G', avail: '7.0G', use: '82%', mount: '/' },
                { fs: '/dev/sda1', type: 'ext4', size: '512M', used: '180M', avail: '332M', use: '36%', mount: '/boot' },
                { fs: 'tmpfs', type: 'tmpfs', size: '1.9G', used: '12M', avail: '1.9G', use: '1%', mount: '/run' }
            ],
            procs: [
                { pid: 1, user: 'root', cpu: '0.0', mem: '0.1', stat: 'Ss', cmd: '/sbin/init' },
                { pid: 412, user: 'root', cpu: '0.0', mem: '0.2', stat: 'Ss', cmd: '/lib/systemd/systemd-journald' },
                { pid: 706, user: 'root', cpu: '0.1', mem: '0.5', stat: 'Ss', cmd: '/usr/sbin/sshd -D' },
                { pid: 1180, user: 'root', cpu: '0.3', mem: '1.8', stat: 'Ssl', cmd: '/usr/bin/dockerd -H fd://' },
                { pid: 1451, user: 'www-data', cpu: '0.0', mem: '0.4', stat: 'S', cmd: 'nginx: worker process' },
                { pid: 1450, user: 'root', cpu: '0.0', mem: '0.3', stat: 'Ss', cmd: 'nginx: master process /usr/sbin/nginx' },
                { pid: 1502, user: 'postgres', cpu: '0.1', mem: '1.1', stat: 'Ss', cmd: 'postgres: checkpointer' },
                { pid: 2311, user: 'root', cpu: '24.7', mem: '0.1', stat: 'R', cmd: 'dd if=/dev/zero of=/tmp/bigfile bs=1M count=4096' },
                { pid: 2400, user: 'student', cpu: '0.0', mem: '0.1', stat: 'S', cmd: 'bash' }
            ],
            groups: { student: ['student', 'sudo'], root: ['root'], 'www-data': ['www-data'] },
            firewall: { enabled: false, rules: [] },
            crontab: [
                '# Edit this file to introduce tasks to be run by cron.',
                '# m h  dom mon dow   command',
                '0 6 * * * /home/student/backup.sh --daily',
                '30 3 * * 0 /usr/bin/apt-get update && /usr/bin/apt-get -y upgrade'
            ],
            tars: {},
            env: {
                HOME: '/home/student',
                PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
                LANG: 'en_US.UTF-8',
                EDITOR: 'vim'
            },
            scriptVars: {}
        };
        addJournal(session, 'systemd[1]', 'Reached target Multi-User System.');
        return session;
    }

    function addJournal(session, unit, msg) {
        const d = new Date();
        const ts = d.toLocaleString('en-US', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).replace(',', '');
        session.journal.push({ ts, unit, msg });
    }

    // ---------- Утилиты вывода ----------

    function prompt(session) {
        const home = '/home/student';
        const dir = session.cwd === home ? '~' : (session.cwd.startsWith(home + '/') ? '~' + session.cwd.slice(home.length) : session.cwd);
        return `${session.user}@${session.host}:${dir}$ `;
    }

    // Длина строки в байтах. Buffer.byteLength — это Node, в браузере его нет
    // (именно из-за него «ls -l» молча ничего не выводил, пока тесты подсовывали Buffer).
    const _enc = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;

    function byteLength(text) {
        const str = String(text || '');
        if (_enc) return _enc.encode(str).length;
        // Запасной путь для очень старых окружений: считаем utf-8 байты вручную.
        let bytes = 0;
        for (let i = 0; i < str.length; i++) {
            const code = str.codePointAt(i);
            if (code > 0xffff) i++;
            bytes += code <= 0x7f ? 1 : code <= 0x7ff ? 2 : code <= 0xffff ? 3 : 4;
        }
        return bytes;
    }

    function lsLong(name, node) {
        const perms = (node.type === 'dir' ? 'd' : '-') + modeString(node.mode);
        const links = node.type === 'dir' ? '2' : '1';
        const owner = node.owner || 'root';
        const group = owner;
        const size = node.type === 'dir' ? 4096 : byteLength(node.content || '');
        const date = (node.mtime || 'Nov 15 10:00').slice(0, 12);
        return `${perms} ${links.padStart(2)} ${owner.padEnd(8)} ${group.padEnd(8)} ${String(size).padStart(6)} ${date} ${name}`;
    }

    function modeString(mode) {
        const m = String(mode).padStart(4, '0');
        const map = ['---', '--x', '-w-', '-wx', 'r--', 'r-x', 'rw-', 'rwx'];
        return map[+m[1]] + map[+m[2]] + map[+m[3]];
    }

    function permToMode(perm) {
        const map = { '---': 0, '--x': 1, '-w-': 2, '-wx': 3, 'r--': 4, 'r-x': 5, 'rw-': 6, 'rwx': 7 };
        return String(+map[perm.slice(0, 3)] * 100 + map[perm.slice(3, 6)] * 10 + map[perm.slice(6, 9)]);
    }

    function isDirListable(node) {
        return node && node.type === 'dir';
    }

    // ---------- Реализация команд ----------
    // Каждая команда: (session, args, stdin) => {out: [], err: [], code}
    // stdin — массив строк из пайпа.

    const CMDS = {};

    CMDS.help = (s) => ({
        out: [
            'Доступные команды тренажёра:',
            '  Навигация: pwd, cd, ls, tree',
            '  Файлы: cat, head, tail, wc, grep, find, touch, mkdir, rm, cp, mv, echo',
            '  Текст: sort, uniq, cut, tr, awk, sed',
            '  Права: chmod, sudo, whoami, id',
            '  Пользователи: useradd, userdel, groupadd, usermod, passwd, groups',
            '  Процессы: ps, top, kill',
            '  Сервисы: systemctl, journalctl',
            '  Планировщик: crontab -l, crontab -r, "строка | crontab -"',
            '  Система: df, du, lsblk, free, uptime, uname, date, hostname',
            '  Сеть: ip, ping, ss, curl, dig',
            '  Безопасность: ufw, iptables -L, ssh-keygen',
            '  Docker: docker ps|images|logs|inspect|stats|start|stop, docker compose …',
            '  Архивы: tar -czf/-tzf/-xzf, rsync -av',
            '  Скрипты: bash script.sh, ./script.sh (переменные, if, for, $(cmd))',
            '  Прочее: history, man, which, clear, reset',
            'Подсказка: команды соединяются пайпом, например: cat file | grep error | wc -l'
        ]
    });

    CMDS.pwd = (s) => ({ out: [s.cwd] });

    CMDS.cd = (s, args) => {
        const target = FS.resolve(s.cwd, args[0] || '~');
        const node = FS.get(s.fs, target);
        if (!node) return { err: [`cd: ${args[0]}: No such file or directory`], code: 1 };
        if (node.type !== 'dir') return { err: [`cd: ${args[0]}: Not a directory`], code: 1 };
        s.cwd = target;
        return { out: [] };
    };

    CMDS.ls = (s, args) => {
        const flags = args.filter((a) => a.startsWith('-')).join('');
        const paths = args.filter((a) => !a.startsWith('-'));
        const long = flags.includes('l');
        const all = flags.includes('a');
        const target = FS.resolve(s.cwd, paths[0] || '.');
        const node = FS.get(s.fs, target);
        if (!node) return { err: [`ls: cannot access '${paths[0] || '.'}': No such file or directory`], code: 2 };
        if (node.type === 'file') {
            return { out: long ? [lsLong(paths[0] || target.split('/').pop(), node)] : [paths[0] || target.split('/').pop()] };
        }
        let names = Object.keys(node.children);
        if (!all) names = names.filter((n) => !n.startsWith('.'));
        names.sort();
        if (!long) {
            return { out: names.length ? [names.join('  ')] : [] };
        }
        const lines = [`total ${Math.max(names.length * 4, 8)}`];
        if (all) {
            lines.push(lsLong('.', node));
            lines.push(lsLong('..', node));
        }
        for (const n of names) lines.push(lsLong(n, node.children[n]));
        return { out: lines };
    };

    CMDS.tree = (s, args) => {
        const target = FS.resolve(s.cwd, args[0] || '.');
        const node = FS.get(s.fs, target);
        if (!node || node.type !== 'dir') return { err: ['tree: not a directory'], code: 1 };
        const lines = ['.'];
        const walk = (n, prefix) => {
            const names = Object.keys(n.children).filter((x) => !x.startsWith('.')).sort();
            names.forEach((name, i) => {
                const last = i === names.length - 1;
                lines.push(`${prefix}${last ? '└── ' : '├── '}${name}`);
                if (n.children[name].type === 'dir') walk(n.children[name], prefix + (last ? '    ' : '│   '));
            });
        };
        walk(node, '');
        lines.push('');
        lines.push(`${lines.length - 1} directories, ${lines.length - 1} files (упрощённо)`);
        return { out: lines };
    };

    CMDS.cat = (s, args, stdin) => {
        if (!args.length && stdin) return { out: stdin };
        const out = [];
        for (const p of args) {
            const target = FS.resolve(s.cwd, p);
            const node = FS.get(s.fs, target);
            if (!node) return { err: [`cat: ${p}: No such file or directory`], code: 1 };
            if (node.type === 'dir') return { err: [`cat: ${p}: Is a directory`], code: 1 };
            out.push(...node.content.replace(/\n$/, '').split('\n'));
        }
        return { out };
    };

    CMDS.head = (s, args, stdin) => {
        const nIdx = args.indexOf('-n');
        const n = nIdx >= 0 ? parseInt(args[nIdx + 1], 10) : 10;
        const files = args.filter((a, i) => i !== nIdx && i !== nIdx + 1);
        const lines = readLines(s, files, stdin);
        if (typeof lines === 'string') return { err: [lines], code: 1 };
        return { out: lines.slice(0, n) };
    };

    CMDS.tail = (s, args, stdin) => {
        const nIdx = args.indexOf('-n');
        const n = nIdx >= 0 ? parseInt(args[nIdx + 1], 10) : 10;
        const files = args.filter((a, i) => i !== nIdx && i !== nIdx + 1);
        const lines = readLines(s, files, stdin);
        if (typeof lines === 'string') return { err: [lines], code: 1 };
        return { out: lines.slice(-n) };
    };

    function readLines(s, files, stdin) {
        if (!files.length) return stdin || [];
        const out = [];
        for (const p of files) {
            const node = FS.get(s.fs, FS.resolve(s.cwd, p));
            if (!node || node.type !== 'file') return `${p}: No such file or directory`;
            out.push(...node.content.replace(/\n$/, '').split('\n'));
        }
        return out;
    }

    CMDS.wc = (s, args, stdin) => {
        const files = args.filter((a) => !a.startsWith('-'));
        const lines = readLines(s, files, stdin);
        if (typeof lines === 'string') return { err: [lines], code: 1 };
        const label = files.length ? ' ' + files[0] : '';
        return { out: [`${lines.length} ${lines.join(' ').split(/\s+/).filter(Boolean).length} ${lines.join(' ').length}${label}`] };
    };

    CMDS.grep = (s, args, stdin) => {
        const flags = args.filter((a) => a.startsWith('-'));
        const rest = args.filter((a) => !a.startsWith('-'));
        const icase = flags.some((f) => f.includes('i'));
        const invert = flags.some((f) => f.includes('v'));
        const pattern = rest.shift();
        if (!pattern) return { err: ['grep: missing pattern'], code: 2 };
        const lines = readLines(s, rest, stdin);
        if (typeof lines === 'string') return { err: [`grep: ${lines}`], code: 2 };
        const re = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), icase ? 'i' : '');
        const out = [];
        lines.forEach((l, i) => {
            const match = re.test(l);
            if ((match && !invert) || (!match && invert)) {
                out.push(rest.length > 1 ? `${rest[0]}:${l}` : l);
            }
        });
        return { out, code: out.length ? 0 : 1 };
    };

    CMDS.find = (s, args) => {
        const start = args[0] && !args[0].startsWith('-') ? args[0] : '.';
        const nameIdx = args.indexOf('-name');
        const pattern = nameIdx >= 0 ? args[nameIdx + 1] : null;
        const target = FS.resolve(s.cwd, start);
        const node = FS.get(s.fs, target);
        if (!node) return { err: [`find: '${start}': No such file or directory`], code: 1 };
        const results = [];
        const re = pattern ? new RegExp('^' + pattern.replace(/[.*+?^${}()|[\]\\]/g, (m) => (m === '*' ? '.*' : '\\' + m)).replace(/\\\.\*/g, '.*').replace(/^\^\.\*/, '.*') + '$') : null;
        const walk = (n, path) => {
            const base = path.split('/').pop();
            const ok = !re || re.test(base);
            if (ok) results.push(path === '/' ? '/' : path);
            if (n.type === 'dir') Object.keys(n.children).forEach((k) => walk(n.children[k], (path === '/' ? '' : path) + '/' + k));
        };
        walk(node, target);
        return { out: results };
    };

    CMDS.touch = (s, args) => {
        if (!args.length) return { err: ['touch: missing file operand'], code: 1 };
        for (const p of args) {
            const target = FS.resolve(s.cwd, p);
            if (!FS.get(s.fs, target)) FS.writeFile(s.fs, target, '');
        }
        return { out: [] };
    };

    CMDS.mkdir = (s, args) => {
        const flags = args.filter((a) => a.startsWith('-')).join('');
        const paths = args.filter((a) => !a.startsWith('-'));
        if (!paths.length) return { err: ['mkdir: missing operand'], code: 1 };
        for (const p of paths) {
            const target = FS.resolve(s.cwd, p);
            if (FS.get(s.fs, target)) return { err: [`mkdir: cannot create directory '${p}': File exists`], code: 1 };
            // Без -p родительский каталог обязан существовать.
            const { parent } = FS.parentOf(s.fs, target);
            if (!parent && !flags.includes('p')) {
                return { err: [`mkdir: cannot create directory '${p}': No such file or directory`], code: 1 };
            }
            FS.mkdir(s.fs, target, true);
        }
        return { out: [] };
    };

    CMDS.rm = (s, args) => {
        const flags = args.filter((a) => a.startsWith('-')).join('');
        const paths = args.filter((a) => !a.startsWith('-'));
        if (!paths.length) return { err: ['rm: missing operand'], code: 1 };
        for (const p of paths) {
            const target = FS.resolve(s.cwd, p);
            const res = FS.remove(s.fs, target, flags.includes('r'));
            if (res === 'dir') return { err: [`rm: cannot remove '${p}': Is a directory`], code: 1 };
            if (!res) {
                if (!flags.includes('f')) return { err: [`rm: cannot remove '${p}': No such file or directory`], code: 1 };
            }
        }
        return { out: [] };
    };

    CMDS.cp = (s, args) => {
        const paths = args.filter((a) => !a.startsWith('-'));
        if (paths.length < 2) return { err: ['cp: missing destination file operand'], code: 1 };
        const ok = FS.copy(s.fs, FS.resolve(s.cwd, paths[0]), FS.resolve(s.cwd, paths[1]));
        return ok ? { out: [] } : { err: [`cp: cannot stat '${paths[0]}'`], code: 1 };
    };

    CMDS.mv = (s, args) => {
        const paths = args.filter((a) => !a.startsWith('-'));
        if (paths.length < 2) return { err: ['mv: missing destination file operand'], code: 1 };
        const ok = FS.move(s.fs, FS.resolve(s.cwd, paths[0]), FS.resolve(s.cwd, paths[1]));
        return ok ? { out: [] } : { err: [`mv: cannot stat '${paths[0]}'`], code: 1 };
    };

    CMDS.echo = (s, args) => {
        // Эхо интерпретирует \n и \t — это удобно для записи файлов через > и скриптов.
        const text = args.join(' ')
            .replace(/\\n/g, '\n')
            .replace(/\\t/g, '\t');
        return { out: text.split('\n') };
    };

    CMDS.printf = (s, args) => {
        // printf "строка\n" — без завершающего перевода строки, как в bash.
        const text = args.join(' ').replace(/\\n/g, '\n').replace(/\\t/g, '\t');
        return { out: text.split('\n') };
    };

    CMDS.date = () => ({ out: [new Date().toString().slice(0, 24)] });

    CMDS.uptime = (s) => ({ out: [' 10:24:31 up 3 days,  2:14,  2 users,  load average: 0.42, 0.31, 0.28'] });

    CMDS.whoami = (s) => ({ out: [s.user] });

    CMDS.id = (s) => ({ out: ['uid=1000(student) gid=1000(student) groups=1000(student),27(sudo)'] });

    CMDS.uname = (s, args) => {
        const flags = args.join('');
        if (flags.includes('a')) return { out: ['Linux srv-lab 6.8.0-45-generic #45-Ubuntu SMP PREEMPT_DYNAMIC x86_64 GNU/Linux'] };
        return { out: ['Linux'] };
    };

    CMDS.hostname = () => ({ out: ['srv-lab'] });

    CMDS.chmod = (s, args) => {
        if (args.length < 2) return { err: ['chmod: missing operand'], code: 1 };
        const mode = args[0];
        const paths = args.slice(1);
        for (const p of paths) {
            const node = FS.get(s.fs, FS.resolve(s.cwd, p));
            if (!node) return { err: [`chmod: cannot access '${p}': No such file or directory`], code: 1 };
            if (/^[0-7]{3,4}$/.test(mode)) {
                node.mode = mode.replace(/^0/, '');
            } else {
                // Символьный режим: +x, -x, u+rw и т.п. (упрощённо).
                const m = mode.match(/^([ugoa]*)([+-=])([rwx]+)$/);
                if (m) {
                    const perms = modeString(node.mode).split('');
                    const bit = { r: 0, w: 1, x: 2 };
                    const applyBit = (offset) => {
                        for (const ch of m[3]) {
                            const pos = offset + bit[ch];
                            perms[pos] = m[2] === '-' ? '-' : ch;
                        }
                    };
                    if (m[1].includes('u') || m[1] === '') applyBit(0);
                    if (m[1].includes('g') || m[1] === '') applyBit(3);
                    if (m[1].includes('o') || m[1] === '') applyBit(6);
                    node.mode = permToMode(perms.join(''));
                }
            }
        }
        return { out: [] };
    };

    CMDS.sudo = (s, args) => {
        if (!args.length) return { err: ['usage: sudo command'], code: 1 };
        return runTokens(s, args, null);
    };

    CMDS.systemctl = (s, args) => {
        const action = args[0];
        const unit = (args[1] || '').replace(/\.service$/, '') + '.service';
        const svc = s.services[unit];
        if (action === 'status') {
            if (!svc) return { err: [`Unit ${args[1]} could not be found.`], code: 4 };
            const lines = [
                `${svc.active ? '●' : '×'} ${unit} - ${svc.desc}`,
                `     Loaded: loaded (/lib/systemd/system/${unit}; ${svc.enabled ? 'enabled' : 'disabled'}; preset: enabled)`,
                `     Active: ${svc.active ? 'active (running)' : 'inactive (dead)'} since Sat 2026-11-15 09:41:12 MSK; 43min ago`
            ];
            if (svc.active) lines.push(`   Main PID: 1450 (nginx)`, `      Tasks: 5 (limit: 4523)`, `     Memory: 12.4M`);
            if (!svc.active) lines.push(`   Main PID: 1164 (code=exited, status=1/FAILURE)`, `     Status: "Ресурс недоступен, проверьте логи"`);
            return { out: lines, code: svc.active ? 0 : 3 };
        }
        if (action === 'start' || action === 'restart') {
            if (!svc) return { err: [`Failed to ${action} ${args[1]}: Unit not found.`], code: 4 };
            svc.active = true;
            addJournal(s, unit, `${action === 'start' ? 'Started' : 'Stopped and restarted'} ${svc.desc}.`);
            if (unit === 'app.service') addJournal(s, 'app.service', 'Started Junior infra lab application.');
            return { out: [] };
        }
        if (action === 'stop') {
            if (!svc) return { err: [`Failed to stop ${args[1]}: Unit not found.`], code: 4 };
            svc.active = false;
            addJournal(s, unit, `Stopped ${svc.desc}.`);
            return { out: [] };
        }
        if (action === 'enable' || action === 'disable') {
            if (!svc) return { err: [`Failed to ${action} ${args[1]}: Unit not found.`], code: 4 };
            svc.enabled = action === 'enable';
            return { out: action === 'enable' ? [`Created symlink /etc/systemd/system/multi-user.target.wants/${unit} → /lib/systemd/system/${unit}.`] : [`Removed "/etc/systemd/system/multi-user.target.wants/${unit}".`] };
        }
        if (action === 'is-active') {
            return { out: [svc && svc.active ? 'active' : 'inactive'], code: svc && svc.active ? 0 : 3 };
        }
        if (action === 'daemon-reload') {
            addJournal(s, 'systemd[1]', 'Reloading.');
            return { out: [] };
        }
        if (action === 'list-units' || action === 'list-units--failed' || args.includes('--failed')) {
            const failed = Object.entries(s.services).filter(([, v]) => !v.active);
            if (!failed.length) return { out: ['0 loaded units listed.'] };
            return { out: failed.map(([k, v]) => `× ${k.padEnd(24)} loaded failed failed ${v.desc}`) };
        }
        return { err: [`Unknown operation '${action}'.`], code: 1 };
    };

    CMDS.journalctl = (s, args) => {
        const uIdx = args.indexOf('-u');
        const unit = uIdx >= 0 ? args[uIdx + 1].replace(/\.service$/, '') + '.service' : null;
        const nIdx = args.indexOf('-n');
        const n = nIdx >= 0 ? parseInt(args[nIdx + 1], 10) : 20;
        const flags = args.join(' ');
        let entries = s.journal;
        if (unit) entries = entries.filter((e) => e.unit === unit);
        if (flags.includes('-p err')) entries = entries.filter((e) => /Failed|failed|error/i.test(e.msg));
        if (!entries.length) return { out: ['-- No entries --'] };
        return { out: entries.slice(-n).map((e) => `${e.ts} ${s.host} ${e.unit}[1]: ${e.msg}`) };
    };

    CMDS.ps = (s, args) => {
        const flags = args.join('');
        const all = flags.includes('a') || flags.includes('e') || flags === 'aux' || flags === 'ax';
        const rows = s.procs.filter((p) => all || ['root', 'student'].includes(p.user));
        if (flags.includes('aux')) {
            const header = 'USER       PID %CPU %MEM STAT COMMAND';
            const lines = [header, ...rows.map((p) => `${p.user.padEnd(10)} ${String(p.pid).padStart(5)} ${p.cpu.padStart(4)} ${p.mem.padStart(4)} ${p.stat.padEnd(4)} ${p.cmd}`)];
            return { out: lines };
        }
        const header = '    PID TTY          TIME CMD';
        const lines = [header, ...rows.map((p) => `${String(p.pid).padStart(7)} ?        ${p.cpu} ${p.cmd.split(' ')[0]}`)];
        return { out: lines };
    };

    CMDS.top = (s) => {
        const lines = [
            'top - 10:25:02 up 3 days,  2:15,  2 users,  load average: 0.42, 0.31, 0.28',
            'Tasks: 214 total,   1 running, 212 sleeping,   0 stopped,   1 zombie',
            '%Cpu(s):  4.2 us,  0.8 sy,  0.0 ni, 93.7 id,  1.2 wa,  0.0 hi,  0.1 si,  0.0 st',
            'MiB Mem :   1973.4 total,    214.7 free,    612.1 used,   1146.6 buff/cache',
            'MiB Swap:   2048.0 total,   2028.0 free,     20.0 used.   1108.6 avail Mem',
            '',
            '    PID USER      PR  NI    VIRT    RES  %CPU  %MEM     TIME+ COMMAND',
            ...s.procs.slice().sort((a, b) => b.cpu - a.cpu).slice(0, 7).map((p) =>
                `${String(p.pid).padStart(7)} ${p.user.padEnd(9)} 20   0  180000  24000  ${p.cpu.padStart(5)}  ${p.mem.padStart(5)}  12:14.02 ${p.cmd.split(' ')[0]}`)
        ];
        return { out: lines };
    };

    CMDS.kill = (s, args) => {
        const pid = parseInt(args.filter((a) => !a.startsWith('-'))[0], 10);
        const idx = s.procs.findIndex((p) => p.pid === pid);
        if (idx < 0) return { err: [`kill: (${pid}) - No such process`], code: 1 };
        const proc = s.procs[idx];
        if (proc.pid === 1) return { err: ['kill: (1) - Operation not permitted'], code: 1 };
        s.procs.splice(idx, 1);
        addJournal(s, 'systemd[1]', `Process ${pid} (${proc.cmd.split(' ')[0]}) killed.`);
        return { out: [] };
    };

    CMDS.df = (s, args) => {
        const human = args.join('').includes('h');
        const header = 'Filesystem      Type      Size  Used Avail Use% Mounted on';
        const lines = [header, ...s.disk.map((d) =>
            `${d.fs.padEnd(15)} ${d.type.padEnd(9)} ${d.size.padStart(5)} ${d.used.padStart(5)} ${d.avail.padStart(5)} ${d.use.padStart(4)} ${d.mount}`)];
        if (args.join('').includes('i')) {
            return { out: [`Filesystem     Inodes IUsed IFree IUse% Mounted on`, `/dev/sda2      2.6M  412K  2.2M   16% /`] };
        }
        return { out: lines };
    };

    CMDS.du = (s, args) => {
        const paths = args.filter((a) => !a.startsWith('-'));
        const target = FS.resolve(s.cwd, paths[0] || '.');
        const summary = args.join('').includes('s');
        // Правдоподобные размеры для учебных каталогов.
        const KNOWN = { '/': '31G', '/var': '21G', '/var/log': '19G', '/var/log/nginx': '18G', '/home': '412M', '/home/student': '12M', '/opt': '1.2G', '/usr': '4.1G', '/tmp': '64M' };
        const size = KNOWN[target] || '4.0K';
        if (summary) return { out: [`${size}\t${paths[0] || target}`] };
        if (target === '/var/log') {
            return { out: ['19G\t/var/log/nginx', '216M\t/var/log/journal', '12M\t/var/log/apt', '19G\t/var/log'] };
        }
        return { out: [`${size}\t${paths[0] || target}`] };
    };

    CMDS.lsblk = () => ({
        out: [
            'NAME   MAJ:MIN RM  SIZE RO TYPE MOUNTPOINT',
            'sda      8:0    0   40G  0 disk',
            '├─sda1   8:1    0  512M  0 part /boot',
            '└─sda2   8:2    0 39.5G  0 part /',
            'sr0     11:0    1 1024M  0 rom'
        ]
    });

    CMDS.free = (s, args) => {
        const human = args.join('').includes('h');
        if (human) {
            return { out: ['               total        used        free      shared  buff/cache   available', 'Mem:           1.9Gi       612Mi       214Mi        12Mi       1.1Gi       1.1Gi', 'Swap:          2.0Gi        20Mi       2.0Gi'] };
        }
        return { out: ['               total        used        free      shared  buff/cache   available', 'Mem:         2020760      626880      219392       12288     1174488     1134144', 'Swap:        2097148       20480     2076668'] };
    };

    CMDS.ip = (s, args) => {
        const mode = args[0];
        if (mode === 'a' || mode === 'addr' || mode === 'address') {
            return { out: [
                '1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN group default qlen 1000',
                '    inet 127.0.0.1/8 scope host lo',
                '2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP group default qlen 1000',
                '    inet 10.0.0.11/24 brd 10.0.0.255 scope global eth0'
            ] };
        }
        if (mode === 'r' || mode === 'route') {
            return { out: ['default via 10.0.0.1 dev eth0 proto dhcp src 10.0.0.11 metric 100', '10.0.0.0/24 dev eth0 proto kernel scope link src 10.0.0.11'] };
        }
        if (mode === 'neigh' || mode === 'n') {
            return { out: ['10.0.0.1 dev eth0 lladdr 52:54:00:12:34:56 REACHABLE', '10.0.0.5 dev eth0 lladdr 52:54:00:aa:bb:cc STALE'] };
        }
        return { err: ['Usage: ip [ a | r | neigh ]'], code: 1 };
    };

    CMDS.ping = (s, args) => {
        const host = args.filter((a) => !a.startsWith('-'))[0];
        if (!host) return { err: ['ping: usage error'], code: 2 };
        const known = ['localhost', '127.0.0.1', '10.0.0.1', '10.0.0.11', 'app-lab.local', 'google.com'];
        const isIp = /^\d+\.\d+\.\d+\.\d+$/.test(host);
        if (host === '10.0.0.99' || host === 'unreachable.local') {
            return { out: [`PING ${host} (${isIp ? host : '10.0.0.99'}) 56(84) bytes of data.`, '', `--- ${host} ping statistics ---`, '4 packets transmitted, 0 received, 100% packet loss, time 3077ms'] };
        }
        if (known.includes(host) || isIp) {
            const ip = isIp ? host : (host === 'google.com' ? '142.250.74.14' : '10.0.0.11');
            const out = [`PING ${host} (${ip}) 56(84) bytes of data.`];
            for (let i = 1; i <= 4; i++) out.push(`64 bytes from ${ip}: icmp_seq=${i} ttl=64 time=${(0.03 * i + 0.02).toFixed(3)} ms`);
            out.push('', `--- ${host} ping statistics ---`, '4 packets transmitted, 4 received, 0% packet loss, time 3063ms');
            return { out };
        }
        return { out: [`PING ${host} (93.184.216.34) 56(84) bytes of data.`], err: [`ping: ${host}: Temporary failure in name resolution`], code: 2 };
    };

    CMDS.ss = (s, args) => {
        const tcp = args.join('').includes('t');
        const listening = args.join('').includes('l');
        const lines = ['State   Recv-Q  Send-Q   Local Address:Port     Peer Address:Port   Process'];
        for (const l of s.listeners) {
            const svc = l.service ? s.services[l.service] : null;
            if (svc && !svc.active) continue;
            lines.push(`LISTEN  0       128            ${l.addr.padEnd(22)} 0.0.0.0:*          users:(("${l.proc}",pid=${l.addr.endsWith(':22') ? 706 : 1450},fd=6))`);
        }
        return { out: lines };
    };

    CMDS.netstat = (s, args) => {
        const res = CMDS.ss(s, ['-lntp']);
        const lines = ['Proto Recv-Q Send-Q Local Address           Foreign Address         State       PID/Program name'];
        s.listeners.forEach((l) => {
            const svc = l.service ? s.services[l.service] : null;
            if (svc && !svc.active) return;
            lines.push(`tcp        0      0 ${l.addr.padEnd(24)}0.0.0.0:*               LISTEN      ${l.addr.endsWith(':22') ? '706/sshd' : '1450/nginx'}`);
        });
        return { out: lines };
    };

    CMDS.curl = (s, args) => {
        const url = args.filter((a) => !a.startsWith('-')).pop() || '';
        const verboseHeaders = args.includes('-i') || args.includes('-I');
        const isHttps = url.startsWith('https://');
        const hostPart = url.replace(/^https?:\/\//, '').split('/')[0].split(':')[0];
        const nginxUp = s.services['nginx.service'].active;
        const appUp = s.containers.find((c) => c.name === 'app-lab') && s.containers.find((c) => c.name === 'app-lab').status.startsWith('Up');
        if (!nginxUp) {
            return { err: ['curl: (7) Failed to connect to ' + hostPart + ' port 80 after 0 ms: Connection refused'], code: 7 };
        }
        if (!appUp) {
            if (verboseHeaders) {
                return { out: ['HTTP/1.1 502 Bad Gateway', 'Server: nginx', 'Content-Type: text/html', '', '<html><head><title>502 Bad Gateway</title></head><body><center><h1>502 Bad Gateway</h1></center><hr><center>nginx</center></body></html>'], code: 0 };
            }
            return { out: ['<html><head><title>502 Bad Gateway</title></head><body><center><h1>502 Bad Gateway</h1></center></body></html>'], code: 0 };
        }
        if (hostPart === 'example.com' || isHttps && !hostPart.includes('local') && hostPart !== 'localhost') {
            return { err: ['curl: (6) Could not resolve host: ' + hostPart], code: 6 };
        }
        if (verboseHeaders) {
            return { out: ['HTTP/1.1 200 OK', 'Server: nginx', 'Content-Type: application/json', 'Content-Length: 68', '', '{"items":[{"id":1,"name":"api","status":"active"},{"id":2,"name":"monitoring","status":"active"}]}'], code: 0 };
        }
        return { out: ['{"items":[{"id":1,"name":"api","status":"active"},{"id":2,"name":"monitoring","status":"active"}]}'], code: 0 };
    };

    CMDS.dig = (s, args) => {
        const name = args.filter((a) => !a.startsWith('-') && !a.startsWith('@'))[0];
        if (!name) return { err: ['dig: missing name'], code: 1 };
        return { out: [
            `; <<>> DiG 9.18.28 <<>> ${name}`,
            ';; global options: +cmd',
            ';; Got answer:',
            `;; ->>HEADER<<- opcode: QUERY, status: NOERROR, id: 41234`,
            ';; QUESTION SECTION:',
            `;${name}. IN A`,
            '',
            ';; ANSWER SECTION:',
            `${name}. 300 IN A 10.0.0.11`,
            '',
            ';; Query time: 2 msec',
            ';; SERVER: 127.0.0.53#53(127.0.0.53)'
        ] };
    };

    CMDS.docker = (s, args) => {
        const sub = args[0];
        if (sub === 'ps') {
            const all = args.includes('-a') || args.includes('--all');
            const header = 'CONTAINER ID   IMAGE                          STATUS                  PORTS                    NAMES';
            const rows = s.containers.filter((c) => all || c.status.startsWith('Up')).map((c) =>
                `${c.id.slice(0, 12)}   ${c.image.padEnd(30)} ${c.status.padEnd(23)} ${(c.ports || '').padEnd(24)} ${c.name}`);
            return { out: [header, ...rows] };
        }
        if (sub === 'images') {
            const header = 'REPOSITORY                        TAG           IMAGE ID       SIZE';
            const rows = s.images.map((i, idx) => `${i.repo.padEnd(33)} ${i.tag.padEnd(13)} ${'a' + (100 + idx) + 'b2c3d4e5f6'.slice(0, 10)}   ${i.size}`);
            return { out: [header, ...rows] };
        }
        if (sub === 'logs') {
            const name = args[1];
            const c = s.containers.find((x) => x.name === name);
            if (!c) return { err: [`Error response from daemon: No such container: ${name}`], code: 1 };
            return { out: c.logs };
        }
        if (sub === 'inspect') {
            const name = args[1];
            const c = s.containers.find((x) => x.name === name);
            if (!c) return { err: [`Error: No such object: ${name}`], code: 1 };
            return { out: ['[', '    {', `        "Id": "${c.id}",`, `        "Name": "/${c.name}",`, `        "State": { "Status": "${c.status.toLowerCase().includes('exited') ? 'exited' : 'running'}", "OOMKilled": false },`, `        "Config": { "Image": "${c.image}" }`, '    }', ']'] };
        }
        if (sub === 'stats') {
            const header = 'CONTAINER ID   NAME           CPU %     MEM USAGE / LIMIT     MEM %     NET I/O';
            const rows = s.containers.filter((c) => c.status.startsWith('Up')).map((c) =>
                `${c.id.slice(0, 12)}   ${c.name.padEnd(14)} 0.24%     ${(38.4).toFixed(1)}MiB / 512MiB    7.50%     1.2MB / 840kB`);
            return { out: [header, ...rows] };
        }
        if (sub === 'start') {
            const c = s.containers.find((x) => x.name === args[1]);
            if (!c) return { err: [`Error response from daemon: No such container: ${args[1]}`], code: 1 };
            if (!c.status.startsWith('Up')) {
                c.status = 'Up 1 second';
                addJournal(s, 'docker.service', `Container ${c.name} started.`);
            }
            return { out: [c.name] };
        }
        if (sub === 'stop') {
            const c = s.containers.find((x) => x.name === args[1]);
            if (!c) return { err: [`Error response from daemon: No such container: ${args[1]}`], code: 1 };
            c.status = 'Exited (0) 1 second ago';
            return { out: [c.name] };
        }
        if (sub === 'compose') {
            const action = args[1];
            if (action === 'ps') {
                return { out: ['NAME                IMAGE                        COMMAND               SERVICE             CREATED             STATUS', 'app-lab             junior-infra-lab-app:0.1.0   "uvicorn src.main…"   app                 2 hours ago         Up 2 hours'] };
            }
            if (action === 'up') {
                s.containers.forEach((c) => { if (!c.status.startsWith('Up')) c.status = 'Up 1 second'; });
                addJournal(s, 'docker.service', 'Compose stack is up.');
                return { out: ['[+] Running 2/2', ' ✔ Container app-lab      Started', ' ✔ Container postgres-lab Running'] };
            }
            if (action === 'down') {
                s.containers.filter((c) => c.name !== 'web-old').forEach((c) => { c.status = 'Exited (0) 1 second ago'; });
                return { out: ['[+] Running 3/3', ' ✔ Container app-lab      Removed', ' ✔ Container postgres-lab Removed', ' ✔ Network app_default   Removed'] };
            }
            if (action === 'restart') {
                s.containers.filter((c) => c.name !== 'web-old').forEach((c) => { c.status = 'Up 1 second'; });
                return { out: ['[+] Restarting 2/2', ' ✔ Container app-lab      Started'] };
            }
            return { err: [`docker compose: unknown command "${action}"`], code: 1 };
        }
        return { err: [`docker: '${sub}' is not a docker command. See 'docker --help'`], code: 1 };
    };

    CMDS.apt = (s, args) => {
        const action = args[0];
        if (action === 'update') {
            return { out: ['Hit:1 http://archive.ubuntu.com/ubuntu jammy InRelease', 'Get:2 http://security.ubuntu.com/ubuntu jammy-security InRelease [110 kB]', 'Fetched 110 kB in 1s (98 kB/s)', 'Reading package lists... Done', 'Building dependency tree... Done', 'All packages are up to date.'] };
        }
        if (action === 'install') {
            const pkgs = args.slice(1).filter((a) => !a.startsWith('-'));
            return { out: [`Reading package lists... Done`, `Building dependency tree... Done`, `The following NEW packages will be installed:`, `  ${pkgs.join(' ')}`, `0 upgraded, ${pkgs.length} newly installed, 0 to remove.`, `Setting up ${pkgs.join(' ')} ...`] };
        }
        return { err: ['apt: unknown action'], code: 1 };
    };

    CMDS.history = (s) => ({ out: s.history.map((h, i) => `${String(i + 1).padStart(5)}  ${h}`) });

    // ---------- Текстовые инструменты ----------

    CMDS.sort = (s, args, stdin) => {
        const flags = args.filter((a) => a.startsWith('-')).join('');
        const files = args.filter((a) => !a.startsWith('-'));
        const lines = readLines(s, files, stdin);
        if (typeof lines === 'string') return { err: [lines], code: 1 };
        let out = lines.slice();
        if (flags.includes('n')) out.sort((a, b) => parseFloat(a) - parseFloat(b));
        else out.sort();
        if (flags.includes('r')) out.reverse();
        if (flags.includes('u')) out = out.filter((l, i) => i === 0 || l !== out[i - 1]);
        return { out };
    };

    CMDS.uniq = (s, args, stdin) => {
        const flags = args.join('');
        const files = args.filter((a) => !a.startsWith('-'));
        const lines = readLines(s, files, stdin);
        if (typeof lines === 'string') return { err: [lines], code: 1 };
        const groups = [];
        for (const l of lines) {
            if (groups.length && groups[groups.length - 1].text === l) groups[groups.length - 1].count++;
            else groups.push({ text: l, count: 1 });
        }
        return { out: groups.map((g) => (flags.includes('c') ? `${String(g.count).padStart(7)} ${g.text}` : g.text)) };
    };

    CMDS.cut = (s, args, stdin) => {
        const dIdx = args.indexOf('-d');
        let delim = '\t';
        let dConsumed = -1;
        if (dIdx >= 0) { delim = args[dIdx + 1]; dConsumed = dIdx + 1; }
        else {
            const attached = args.find((a) => a.startsWith('-d') && a.length > 2);
            if (attached) { delim = attached.slice(2); dConsumed = args.indexOf(attached); }
        }
        const fIdx = args.indexOf('-f');
        let fConsumed = -1;
        let fieldsSpec = '1';
        if (fIdx >= 0) { fieldsSpec = args[fIdx + 1]; fConsumed = fIdx + 1; }
        else {
            const attached = args.find((a) => a.startsWith('-f') && a.length > 2);
            if (attached) { fieldsSpec = attached.slice(2); fConsumed = args.indexOf(attached); }
        }
        const fields = fieldsSpec.split(',').map((n) => parseInt(n, 10) - 1);
        const files = args.filter((a, i) => !a.startsWith('-') && i !== dConsumed && i !== fConsumed);
        const lines = readLines(s, files, stdin);
        if (typeof lines === 'string') return { err: [lines], code: 1 };
        return { out: lines.map((l) => fields.map((f) => (l.split(delim)[f] !== undefined ? l.split(delim)[f] : '')).join(delim)) };
    };

    CMDS.tr = (s, args, stdin) => {
        const from = args[0] || '';
        const to = args[1] || '';
        const lines = stdin || [];
        const expandSet = (set) => {
            const out = [];
            for (let i = 0; i < set.length; i++) {
                if (set[i + 1] === '-' && set[i + 2]) {
                    for (let c = set.charCodeAt(i); c <= set.charCodeAt(i + 2); c++) out.push(String.fromCharCode(c));
                    i += 2;
                } else out.push(set[i]);
            }
            return out;
        };
        const fromSet = expandSet(from);
        const toSet = expandSet(to);
        return { out: lines.map((l) => l.split('').map((ch) => {
            const idx = fromSet.indexOf(ch);
            return idx >= 0 ? (toSet[idx] !== undefined ? toSet[idx] : ch) : ch;
        }).join('')) };
    };

    CMDS.awk = (s, args, stdin) => {
        // Упрощённый awk: [-FX] 'условие|пусто { print $1, $2 ... }'
        let sep = null;
        const fIdx = args.indexOf('-F');
        if (fIdx >= 0) sep = args[fIdx + 1];
        else {
            const attached = args.find((a) => /^-F./.test(a));
            if (attached) sep = attached.slice(2);
        }
        const rest = args.filter((a, i) => i !== fIdx && i !== fIdx + 1 && !/^-F/.test(a));
        const prog = rest[0] || '';
        const files = rest.slice(1);
        const lines = readLines(s, files, stdin);
        if (typeof lines === 'string') return { err: [lines], code: 1 };

        let cond = null;
        let action = prog;
        const braceIdx = prog.indexOf('{');
        if (braceIdx >= 0) {
            cond = prog.slice(0, braceIdx).trim() || null;
            action = prog.slice(braceIdx);
        }
        const printMatch = action.match(/\{\s*print\s+([^}]+)\}/);
        if (!printMatch) return { err: ['awk: синтаксис тренажёра: [условие] { print $1, $2 }'], code: 1 };
        const printSpec = printMatch[1].split(',').map((x) => x.trim());

        const out = [];
        lines.forEach((line, lineIdx) => {
            const cols = sep ? line.split(sep) : line.split(/\s+/);
            if (cond) {
                let c = cond.trim();
                const m = c.match(/^\$(\d+)\s*(==|!=|>=|<=|>|<)\s*(.+)$/);
                if (m) {
                    const left = cols[parseInt(m[1], 10) - 1] || '';
                    let right = m[3].trim().replace(/^"|"$/g, '');
                    const ln = parseFloat(left);
                    const rn = parseFloat(right);
                    const numeric = !isNaN(ln) && !isNaN(rn) && /^-?\d/.test(left);
                    let ok = false;
                    switch (m[2]) {
                        case '==': ok = numeric ? ln === rn : left === right; break;
                        case '!=': ok = numeric ? ln !== rn : left !== right; break;
                        case '>=': ok = ln >= rn; break;
                        case '<=': ok = ln <= rn; break;
                        case '>': ok = ln > rn; break;
                        case '<': ok = ln < rn; break;
                    }
                    if (!ok) return;
                } else if (c !== '') {
                    return;
                }
            }
            const result = printSpec.map((spec) => {
                if (spec === '$0') return line;
                if (spec === 'NF') return String(cols.length);
                if (spec === 'NR') return String(lineIdx + 1);
                const fm = spec.match(/^\$(\d+)$/);
                if (fm) return cols[parseInt(fm[1], 10) - 1] || '';
                return spec.replace(/^"|"$/g, '');
            }).join(' ');
            if (result.trim() !== '') out.push(result);
        });
        return { out };
    };

    CMDS.sed = (s, args) => {
        const inplace = args.includes('-i');
        const rest = args.filter((a) => !a.startsWith('-'));
        const expr = rest[0] || '';
        const files = rest.slice(1);
        const m = expr.match(/^s\/(.*?)\/(.*?)\/(g?)$/);
        if (!m) return { err: ['sed: тренажёр поддерживает замену s/что/на/что/[g] и -i'], code: 1 };
        const [, from, to, g] = m;
        const out = [];
        for (const f of files) {
            const node = FS.get(s.fs, FS.resolve(s.cwd, f));
            if (!node || node.type !== 'file') return { err: [`sed: can't read ${f}: No such file or directory`], code: 1 };
            const lines = node.content.replace(/\n$/, '').split('\n');
            const replaced = lines.map((l) => (g ? l.split(from).join(to) : l.replace(from, to)));
            if (inplace) {
                node.content = replaced.join('\n') + '\n';
            } else {
                out.push(...replaced);
            }
        }
        return { out };
    };

    // ---------- Архивы и синхронизация ----------

    CMDS.tar = (s, args) => {
        const flagArg = args.find((a) => a.startsWith('-') && !/^-\d/.test(a)) || '';
        const flags = flagArg.replace(/^-/, '');
        const cIdx = args.indexOf('-C');
        let posArgs = args.filter((a, i) => !a.startsWith('-') && i !== cIdx + 1);
        let archiveName = null;
        if (flags.includes('f')) {
            archiveName = posArgs[0];
            posArgs = posArgs.slice(1);
        }
        if (!archiveName) return { err: ['tar: укажите архив после -f'], code: 1 };
        const archiveAbs = FS.resolve(s.cwd, archiveName);

        const collectNodes = (absPath, rel, acc) => {
            const node = FS.get(s.fs, absPath);
            if (!node) return;
            if (node.type === 'dir') {
                acc.push({ rel: rel + '/', dir: true });
                Object.keys(node.children).forEach((name) => collectNodes(absPath + '/' + name, rel + '/' + name, acc));
            } else {
                acc.push({ rel, dir: false, node: JSON.parse(JSON.stringify(node)) });
            }
        };

        if (flags.includes('c')) {
            if (!posArgs.length) return { err: ['tar: Cowardly refusing to create an empty archive'], code: 1 };
            const members = [];
            posArgs.forEach((p) => collectNodes(FS.resolve(s.cwd, p), FS.resolve(s.cwd, p).replace(/^\//, ''), members));
            s.tars[archiveAbs] = members;
            FS.writeFile(s.fs, archiveAbs, `(архив tar.gz, объектов: ${members.filter((x) => !x.dir).length})`);
            return { out: flags.includes('v') ? members.filter((m) => !m.dir).map((m) => m.rel) : [] };
        }
        if (flags.includes('t')) {
            const members = s.tars[archiveAbs];
            if (!members) return { err: [`tar: ${archiveName}: Cannot open: No such file or directory`], code: 1 };
            return { out: members.map((m) => m.rel) };
        }
        if (flags.includes('x')) {
            const members = s.tars[archiveAbs];
            if (!members) return { err: [`tar: ${archiveName}: Cannot open: No such file or directory`], code: 1 };
            const target = cIdx >= 0 ? FS.resolve(s.cwd, args[cIdx + 1]) : s.cwd;
            FS.mkdir(s.fs, target, true);
            members.forEach((m) => {
                const abs = target + '/' + m.rel;
                if (m.dir) { FS.mkdir(s.fs, abs.replace(/\/$/, ''), true); }
                else {
                    const parent = abs.slice(0, abs.lastIndexOf('/'));
                    FS.mkdir(s.fs, parent, true);
                    FS.writeFile(s.fs, abs, m.node.content);
                }
            });
            return { out: flags.includes('v') ? members.map((m) => m.rel) : [] };
        }
        return { err: ['tar: используйте -czf (создать), -tzf (список), -xzf (распаковать)'], code: 1 };
    };

    CMDS.rsync = (s, args) => {
        const posArgs = args.filter((a) => !a.startsWith('-'));
        const skipExisting = args.join('').includes('--ignore-existing');
        if (posArgs.length < 2) return { err: ['rsync: укажите источник и назначение'], code: 1 };
        const srcArg = posArgs[0];
        const dstArg = posArgs[1];
        const srcAbs = FS.resolve(s.cwd, srcArg);
        const dstAbs = FS.resolve(s.cwd, dstArg);
        const src = FS.get(s.fs, srcAbs);
        if (!src) return { err: [`rsync: link_stat "${srcArg}" failed: No such file or directory`], code: 23 };
        const out = ['sending incremental file list'];

        // Если источник — файл, а назначение заканчивается на "/", копируем внутрь каталога.
        const dstIsDirTarget = dstArg.endsWith('/') || (FS.get(s.fs, dstAbs) && FS.get(s.fs, dstAbs).type === 'dir');
        const baseName = srcAbs.slice(srcAbs.lastIndexOf('/') + 1);

        if (src.type === 'file' && dstIsDirTarget) {
            FS.mkdir(s.fs, dstAbs, true);
            const target = dstAbs + '/' + baseName;
            if (!(skipExisting && FS.get(s.fs, target))) {
                FS.writeFile(s.fs, target, src.content);
            }
            out.push(baseName);
            out.push('', `sent ${src.content.length} bytes  received 35 bytes  70.00 bytes/sec`,
                `total size is ${src.content.length}  speedup is 1.00`);
            return { out };
        }

        FS.mkdir(s.fs, src.type === 'dir' ? dstAbs : dstAbs.replace(/\/[^/]+$/, ''), true);
        const copyTree = (abs, rel) => {
            const node = FS.get(s.fs, abs);
            const target = dstAbs + (rel ? '/' + rel : '');
            if (node.type === 'dir') {
                FS.mkdir(s.fs, target, true);
                Object.keys(node.children).forEach((name) => copyTree(abs + '/' + name, rel ? rel + '/' + name : name));
            } else {
                if (skipExisting && FS.get(s.fs, target)) return;
                const parent = target.slice(0, target.lastIndexOf('/'));
                FS.mkdir(s.fs, parent, true);
                FS.writeFile(s.fs, target, node.content);
                out.push(rel || abs.slice(abs.lastIndexOf('/') + 1));
            }
        };
        copyTree(srcAbs, '');
        out.push('', `sent ${out.length - 2} bytes  received 35 bytes  70.00 bytes/sec`, 'total size is ' + out.length * 100 + '  speedup is 3.14');
        return { out };
    };

    // ---------- Безопасность: firewall и ключи ----------

    CMDS.ufw = (s, args) => {
        const action = args[0];
        if (action === 'status') {
            const numbered = args[1] === 'numbered';
            if (!s.firewall.enabled) return { out: ['Status: inactive'] };
            const lines = ['Status: active', '', 'To                         Action      From', '--                         ------      ----'];
            s.firewall.rules.forEach((r, i) => {
                lines.push(`${(numbered ? `[ ${i + 1}] ` : '') + r.port.padEnd(numbered ? 24 : 27)} ${r.action === 'allow' ? 'ALLOW' : 'DENY'}       Anywhere`);
            });
            return { out: lines };
        }
        if (action === 'allow' || action === 'deny') {
            const port = (args[1] || '').replace(/\/tcp$/, '');
            if (!port) return { err: ['ERROR: укажите порт, например: ufw allow 22'], code: 1 };
            s.firewall.rules.push({ port, action });
            addJournal(s, 'ufw.service', `Rule added: ${action} ${port}`);
            if (s.firewall.enabled) {
                return { out: ['Rule added', 'Rule added (v6)'] };
            }
            return { out: ['Rule added', 'Rule added (v6)', 'Firewall not enabled (skipping reload)'] };
        }
        if (action === 'enable') {
            s.firewall.enabled = true;
            addJournal(s, 'ufw.service', 'Firewall is active and enabled on system startup.');
            return { out: ['Firewall is active and enabled on system startup'] };
        }
        if (action === 'disable') {
            s.firewall.enabled = false;
            return { out: ['Firewall stopped and disabled on system startup'] };
        }
        if (action === 'delete') {
            const port = (args[1] || '').replace(/\/tcp$/, '');
            s.firewall.rules = s.firewall.rules.filter((r) => r.port !== port);
            return { out: ['Rule deleted'] };
        }
        return { err: ['ERROR: unknown command'], code: 1 };
    };

    CMDS.iptables = (s, args) => {
        if (args[0] === '-L') {
            const lines = [
                'Chain INPUT (policy ' + (s.firewall.enabled ? 'DROP' : 'ACCEPT') + ')',
                'target     prot opt source               destination'
            ];
            s.firewall.rules.forEach((r) => {
                lines.push(`${r.action === 'allow' ? 'ACCEPT' : 'DROP'}     tcp  --  anywhere             anywhere             tcp dpt:${r.port}`);
            });
            lines.push('', 'Chain FORWARD (policy DROP)', 'target     prot opt source               destination', '', 'Chain OUTPUT (policy ACCEPT)', 'target     prot opt source               destination');
            return { out: lines };
        }
        return { out: ['iptables: тренажёр поддерживает: iptables -L'] };
    };

    CMDS['ssh-keygen'] = (s, args) => {
        const fIdx = args.indexOf('-f');
        const keyPath = fIdx >= 0 ? args[fIdx + 1] : '~/.ssh/id_ed25519';
        const abs = FS.resolve(s.cwd, keyPath);
        FS.mkdir(s.fs, abs.replace(/\/[^/]+$/, ''), true);
        FS.writeFile(s.fs, abs, '-----BEGIN OPENSSH PRIVATE KEY-----\nb3BlbnNzaC1rZXktdjEAAAAABG5vbmUAAAAEbm9uZQAAAAAAAAABAAAA...\n-----END OPENSSH PRIVATE KEY-----\n');
        FS.writeFile(s.fs, abs + '.pub', 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIBx7studentKeyExampleVm0 srv-lab\n');
        const priv = FS.get(s.fs, abs);
        if (priv) priv.mode = '600';
        return { out: [
            'Generating public/private ed25519 key pair.',
            `Your identification has been saved in ${keyPath}`,
            `Your public key has been saved in ${keyPath}.pub`,
            'The key fingerprint is:',
            'SHA256:8x1k9qZ0pQwL3sT7vY2mN4bC6dE8fG0hJ2kL4mN6oP srv-lab',
            'The key\'s randomart image is:',
            '+--[ED25519 256]--+',
            '|        .o+      |',
            '|       .o..      |',
            '+----[SHA256]-----+'
        ] };
    };

    // ---------- Пользователи ----------

    CMDS.useradd = (s, args) => {
        const name = args.filter((a) => !a.startsWith('-'))[0];
        if (!name) return { err: ['useradd: missing operand'], code: 1 };
        if (/^\w+:/.test(FS.get(s.fs, '/etc/passwd').content) && new RegExp('^' + name + ':', 'm').test(FS.get(s.fs, '/etc/passwd').content)) {
            return { err: [`useradd: user '${name}' already exists`], code: 9 };
        }
        const uid = 1001 + Object.keys(s.groups).length;
        const passwd = FS.get(s.fs, '/etc/passwd');
        passwd.content += `${name}:x:${uid}:${uid}::/home/${name}:/bin/bash\n`;
        const group = FS.get(s.fs, '/etc/group');
        if (!new RegExp('^' + name + ':', 'm').test(group.content)) group.content += `${name}:x:${uid}:\n`;
        s.groups[name] = [name];
        if (args.includes('-m')) {
            FS.mkdir(s.fs, `/home/${name}`, true);
            FS.writeFile(s.fs, `/home/${name}/.profile`, '# ~/.profile\n');
            const home = FS.get(s.fs, `/home/${name}`);
            if (home) home.owner = name;
        }
        return { out: [] };
    };

    CMDS.userdel = (s, args) => {
        const name = args.filter((a) => !a.startsWith('-'))[0];
        if (!name) return { err: ['userdel: missing operand'], code: 1 };
        const passwd = FS.get(s.fs, '/etc/passwd');
        passwd.content = passwd.content.split('\n').filter((l) => !l.startsWith(name + ':')).join('\n');
        delete s.groups[name];
        if (args.includes('-r')) FS.remove(s.fs, `/home/${name}`, true);
        return { out: [] };
    };

    CMDS.groupadd = (s, args) => {
        const name = args.filter((a) => !a.startsWith('-'))[0];
        if (!name) return { err: ['groupadd: missing operand'], code: 1 };
        if (s.groups[name]) return { err: [`groupadd: group '${name}' already exists`], code: 9 };
        s.groups[name] = [];
        FS.get(s.fs, '/etc/group').content += `${name}:x:${1001 + Object.keys(s.groups).length}:\n`;
        return { out: [] };
    };

    CMDS.usermod = (s, args) => {
        const aGIdx = args.indexOf('-aG');
        if (aGIdx >= 0) {
            const group = args[aGIdx + 1];
            const user = args[aGIdx + 2];
            if (!s.groups[group]) return { err: [`usermod: group '${group}' does not exist`], code: 6 };
            if (!s.groups[group].includes(user)) s.groups[group].push(user);
            const groupFile = FS.get(s.fs, '/etc/group');
            groupFile.content = groupFile.content.split('\n').map((l) => {
                if (l.startsWith(group + ':')) {
                    const parts = l.split(':');
                    const members = parts[3] ? parts[3].split(',').filter(Boolean) : [];
                    if (!members.includes(user)) members.push(user);
                    parts[3] = members.join(',');
                    return parts.join(':');
                }
                return l;
            }).join('\n');
            return { out: [] };
        }
        return { err: ['usermod: тренажёр поддерживает: usermod -aG группа пользователь'], code: 1 };
    };

    CMDS.passwd = (s, args) => {
        const user = args.filter((a) => !a.startsWith('-'))[0];
        return { out: [`Changing password for ${user || s.user}.`, 'Current password:', 'New password:', 'Retype new password:', 'passwd: password updated successfully'] };
    };

    // ---------- Планировщик: crontab ----------

    CMDS.crontab = (s, args) => {
        const action = args[0];
        if (action === '-l') {
            if (!s.crontab.length) return { err: [`no crontab for ${s.user}`], code: 1 };
            return { out: s.crontab.slice() };
        }
        if (action === '-r') {
            s.crontab = [];
            return { out: [] };
        }
        if (action === '-e') {
            // В тренажёре редактирование имитируется: добавляем строку из EDITOR-привычки.
            return { out: ['crontab: в тренажёре используйте: echo "<расписание> <команда>" | crontab -'], code: 1 };
        }
        if (action === '-') {
            // Установить crontab из stdin (пайп): echo "..." | crontab -
            if (!args.includes('stdin-lines')) {
                return { out: [], _needsStdin: true };
            }
        }
        return { err: ['crontab: используйте -l (показать), -r (очистить) или "строка | crontab -" (заменить)'], code: 1 };
    };

    // ---------- Интерпретатор bash-скриптов ----------

    // Выполнить содержимое скрипта построчно с поддержкой переменных, if и for.
    // Возвращает массив строк вывода; ошибки команд пишутся в поток ошибок скрипта.
    function runScript(session, src, args, onOut) {
        session.scriptVars = { '$': args[0] || 'script.sh' };
        args.forEach((a, i) => { session.scriptVars[String(i + 1)] = a; });
        const lines = src.split('\n');
        const ctx = { lastCode: 0, exitCode: null };
        execBlock(session, lines, 0, lines.length, onOut, ctx);
        return ctx.exitCode !== null ? ctx.exitCode : ctx.lastCode;
    }

    function execBlock(session, lines, start, end, onOut, ctx) {
        let i = start;
        while (i < end && ctx.exitCode === null) {
            const raw = lines[i];
            const line = raw.replace(/\s+#.*$/, '').trim();
            i++;
            if (!line || line.startsWith('#')) continue;

            // if [ условие ]; then ... [elif ...] [else ...] fi
            const ifM = line.match(/^if\s+(.*?);?\s*then\s*$/) || line.match(/^if\s+(.*)$/);
            if (ifM) {
                const cond = ifM[1].trim();
                const blocks = [{ cond, lines: [] }];
                let depth = 1;
                while (i < end && depth > 0) {
                    const l = lines[i].trim();
                    if (/^if\b/.test(l)) depth++;
                    if (l === 'fi') { depth--; if (depth === 0) { i++; break; } }
                    if (depth === 1 && l === 'else') { blocks.push({ cond: '__else__', lines: [] }); i++; continue; }
                    const elifM = depth === 1 ? l.match(/^elif\s+(.*?);?\s*then\s*$/) : null;
                    if (elifM) { blocks.push({ cond: elifM[1].trim(), lines: [] }); i++; continue; }
                    blocks[blocks.length - 1].lines.push(lines[i]);
                    i++;
                }
                let executed = false;
                for (const b of blocks) {
                    if (b.cond === '__else__' || evalCondition(session, b.cond)) {
                        execSub(session, b.lines, onOut, ctx);
                        executed = true;
                        break;
                    }
                }
                continue;
            }

            // for var in список; do ... done
            const forM = line.match(/^for\s+(\w+)\s+in\s+(.*?);?\s*do\s*$/);
            if (forM) {
                const [, varName, listRaw] = forM;
                const body = [];
                let depth = 1;
                while (i < end && depth > 0) {
                    const l = lines[i].trim();
                    if (/^for\b/.test(l)) depth++;
                    if (l === 'done') { depth--; if (depth === 0) { i++; break; } }
                    body.push(lines[i]);
                    i++;
                }
                // Список: значения через пробел, $(команда), кавычки, {1..N}.
                let items = expandList(session, listRaw);
                for (const item of items) {
                    session.scriptVars[varName] = item;
                    execSub(session, body, onOut, ctx);
                    if (ctx.exitCode !== null) break;
                }
                continue;
            }

            // while read line; do ... done < file — упрощённо: пропустить
            if (/^while\b/.test(line)) {
                while (i < end && lines[i].trim() !== 'done') i++;
                i++;
                onOut('(while-цикл пропущен: тренажёр поддерживает for и if)');
                continue;
            }

            // Присваивание переменной: VAR=value или VAR="value" или VAR=$(cmd)
            const asM = line.match(/^(\w+)=(.*)$/);
            if (asM) {
                let val = expandVars(session, asM[2]).trim();
                if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
                    val = val.slice(1, -1);
                }
                session.scriptVars[asM[1]] = val;
                continue;
            }

            if (line === 'exit' || line.startsWith('exit ')) {
                const code = line.split(/\s+/)[1];
                ctx.exitCode = code !== undefined ? parseInt(code, 10) : 0;
                return;
            }

            if (line === 'true') { ctx.lastCode = 0; continue; }
            if (line === 'false') { ctx.lastCode = 1; continue; }

            // Обычная команда: подставить переменные и выполнить.
            const expanded = expandVars(session, line);
            const tokens = tokenize(expanded);
            const res = runTokens(session, tokens, null);
            ctx.lastCode = res.code || 0;
            (res.out || []).forEach((l) => onOut(l));
            (res.err || []).forEach((l) => onOut(l, true));
        }
    }

    function execSub(session, lines, onOut, ctx) {
        const subCtx = { lastCode: ctx.lastCode, exitCode: null };
        execBlock(session, lines, 0, lines.length, onOut, subCtx);
        if (subCtx.exitCode !== null) ctx.exitCode = subCtx.exitCode;
        ctx.lastCode = subCtx.lastCode;
    }

    // Развернуть список после "in": $(команда), {1..N}, кавычки, слова.
    function expandList(session, raw) {
        let src = raw.trim();
        const cmdM = src.match(/^\$\((.*)\)$/);
        if (cmdM) {
            const res = runTokens(session, tokenize(cmdM[1]), null);
            return (res.out || []).join(' ').split(/\s+/).filter(Boolean);
        }
        src = expandVars(session, src);
        const rangeM = src.match(/^\{(\d+)\.\.(\d+)\}$/);
        if (rangeM) {
            const out = [];
            for (let n = parseInt(rangeM[1], 10); n <= parseInt(rangeM[2], 10); n++) out.push(String(n));
            return out;
        }
        return src.replace(/^"|"$/g, '').split(/\s+/).filter(Boolean);
    }

    // Подстановка переменных и $(команд) в строку скрипта.
    function expandVars(session, text) {
        let t = text;
        // $(команда) — до 3 уровней вложенности не требуется, хватает одного прохода.
        t = t.replace(/\$\((.*?)\)/g, (_, cmd) => {
            const res = runTokens(session, tokenize(cmd.trim()), null);
            return (res.out || []).join(' ').replace(/\n/g, ' ').trim();
        });
        // ${VAR} и $VAR
        t = t.replace(/\$\{(\w+)\}/g, (_, name) => varValue(session, name));
        t = t.replace(/\$(\w+)/g, (_, name) => varValue(session, name));
        return t;
    }

    function varValue(session, name) {
        if (session.scriptVars[name] !== undefined) return session.scriptVars[name];
        if (name === 'HOME') return '/home/student';
        if (name === 'USER') return session.user;
        if (name === 'HOSTNAME') return session.host;
        if (name === 'PATH') return '/usr/local/bin:/usr/bin:/bin';
        if (name === 'DATE') return new Date().toISOString().slice(0, 10);
        if (session.env[name] !== undefined) return session.env[name];
        return '';
    }

    // Проверка условия [ ... ]: -f, -d, -z, -n, =, !=, -eq/-ne/-gt/-lt, ! -f.
    function evalCondition(session, condRaw) {
        let cond = condRaw.trim().replace(/^\[\s*|\s*\]$/g, '');
        cond = expandVars(session, cond).trim();
        if (cond.startsWith('!')) {
            return !evalCondition(session, cond.slice(1).trim());
        }
        const negFile = cond.match(/^(-[fde])\s+(.+)$/);
        if (negFile) {
            const node = FS.get(session.fs, FS.resolve(session.cwd, negFile[2].replace(/^"|"$/g, '')));
            if (negFile[1] === '-f') return !!node && node.type === 'file';
            if (negFile[1] === '-d') return !!node && node.type === 'dir';
            if (negFile[1] === '-e') return !!node;
        }
        const zM = cond.match(/^-z\s+(.*)$/);
        if (zM) return zM[1].replace(/^"|"$/g, '') === '';
        const nM = cond.match(/^-n\s+(.*)$/);
        if (nM) return nM[1].replace(/^"|"$/g, '') !== '';
        const cmp = cond.match(/^(.*?)\s*(==|!=|=|-eq|-ne|-gt|-lt|-ge|-le)\s*(.*)$/);
        if (cmp) {
            const left = cmp[1].replace(/^"|"$/g, '').trim();
            let right = cmp[3].replace(/^"|"$/g, '').trim();
            if (cmp[2] === '=' || cmp[2] === '==') return left === right;
            if (cmp[2] === '!=') return left !== right;
            const ln = parseFloat(left);
            const rn = parseFloat(right);
            if (isNaN(ln) || isNaN(rn)) return false;
            switch (cmp[2]) {
                case '-eq': return ln === rn;
                case '-ne': return ln !== rn;
                case '-gt': return ln > rn;
                case '-lt': return ln < rn;
                case '-ge': return ln >= rn;
                case '-le': return ln <= rn;
            }
        }
        return false;
    }

    // Запуск файла-скрипта: bash script.sh, sh script.sh, ./script.sh
    CMDS.bash = (s, args) => {
        const file = args.filter((a) => !a.startsWith('-'))[0];
        if (!file) return { err: ['bash: укажите файл скрипта'], code: 1 };
        const abs = FS.resolve(s.cwd, file);
        const node = FS.get(s.fs, abs);
        if (!node || node.type !== 'file') return { err: [`bash: ${file}: No such file or directory`], code: 127 };
        const out = [];
        const errOut = [];
        const code = runScript(s, node.content, [file], (l, isErr) => { (isErr ? errOut : out).push(l); });
        return { out: [...out, ...errOut], code };
    };
    CMDS.sh = CMDS.bash;

    // ./*.sh — исполнение исполняемого файла напрямую.
    function runExecutable(s, cmdToken, args) {
        const abs = FS.resolve(s.cwd, cmdToken);
        const node = FS.get(s.fs, abs);
        if (!node || node.type !== 'file') return null;
        if (!'7531'.includes(node.mode[0])) return { out: [], err: [`bash: ${cmdToken}: Permission denied`], code: 126 };
        const out = [];
        const errOut = [];
        const code = runScript(s, node.content, [cmdToken], (l, isErr) => { (isErr ? errOut : out).push(l); });
        return { out: [...out, ...errOut], err: [], code };
    }



    const MAN = {
        ls: 'ls [-l] [-a] [путь] — список файлов. -l подробно, -a включая скрытые.',
        cd: 'cd [путь] — перейти в каталог. cd без аргументов — в домашний.',
        grep: 'grep [-i] [-v] шаблон [файл] — поиск строк. Работает с пайпом: cat f | grep error.',
        find: 'find путь -name "шаблон" — рекурсивный поиск файлов по имени.',
        systemctl: 'systemctl status|start|stop|restart|enable|is-active [unit] — управление сервисами.',
        journalctl: 'journalctl [-u unit] [-n N] — просмотр журнала systemd.',
        docker: 'docker ps [-a] | images | logs <c> | inspect <c> | stats | compose up|down|ps',
        df: 'df -h — размер файловых систем.',
        du: 'du -sh путь — сколько занимает каталог.',
        free: 'free -h — использование памяти.',
        ss: 'ss -lntp — открытые порты и слушающие процессы.',
        ps: 'ps aux — все процессы. Пример: ps aux | grep nginx',
        chmod: 'chmod 755 файл | chmod +x файл — изменить права.',
        curl: 'curl [-i] URL — HTTP-запрос. -i показать заголовки ответа.',
        sort: 'sort [-n] [-r] [-u] [файл] — сортировка строк. -n числовая, -r обратная, -u уникальные.',
        uniq: 'uniq [-c] — убрать соседние дубликаты. -c с счётчиком. Обычно: sort f | uniq -c',
        cut: 'cut -d":" -f1 файл — вырезать поля. -d разделитель, -f номера полей (1,3).',
        awk: 'awk [-F разделитель] \'условие { print $1, $2 }\' файл — разбор колонок.',
        sed: 'sed \'s/старое/новое/g\' файл — замена. -i записывает изменения в файл.',
        tar: 'tar -czf archive.tar.gz путь — создать; -tzf — список; -xzf — распаковать.',
        rsync: 'rsync -av источник назначение — инкрементальная копия с выводом файлов.',
        ufw: 'ufw status | allow 22 | deny 3000 | enable — управление файрволом.',
        crontab: 'crontab -l — показать; crontab -r — очистить; echo "0 3 * * * cmd" | crontab - — заменить.',
        useradd: 'useradd -m имя — создать пользователя с домашним каталогом.',
        usermod: 'usermod -aG группа пользователь — добавить в группу.',
        bash: 'bash script.sh — выполнить скрипт (поддержаны переменные, if, for, $(cmd)).',
        ssh: 'ssh user@host — подключиться. В тренажёре имитация.'
    };

    CMDS.man = (s, args) => {
        const cmd = args[0];
        if (!cmd) return { err: ['What manual page do you want?'], code: 1 };
        if (MAN[cmd]) return { out: MAN[cmd].split('\n') };
        return { out: [`${cmd}: краткая справка в тренажёре отсутствует. Попробуйте: help`] };
    };

    CMDS.which = (s, args) => {
        const cmd = args[0];
        if (!cmd) return { err: ['which: missing argument'], code: 1 };
        if (CMDS[cmd]) return { out: [`/usr/bin/${cmd}`] };
        return { err: [`which: no ${cmd} in (/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin)`], code: 1 };
    };

    CMDS.clear = () => ({ clear: true, out: [] });

    CMDS.reset = () => ({ reset: true, out: ['Машина сброшена к исходному состоянию.'] });

    CMDS.exit = () => ({ out: ['Выход из тренажёра не требуется — это веб-эмулятор. Можно закрыть вкладку.'] });

    // ---------- Исполнение ----------

    // Выполнить один сегмент (после разбиения по пайпам).
    function runTokens(session, tokens, stdin) {
        if (!tokens.length) return { out: [], err: [], code: 0 };
        let cmd = tokens[0];
        let args = tokens.slice(1);

        // crontab -: подставить stdin как содержимое таблицы.
        if (cmd === 'crontab' && (args[0] === '-' || args[0] === undefined) && stdin) {
            session.crontab = stdin.slice();
            return { out: [], err: [], code: 0 };
        }

        // ./script.sh и /абсолютный/путь — запуск исполняемого файла.
        if (cmd.startsWith('./') || cmd.startsWith('/')) {
            const ran = runExecutable(session, cmd, args);
            if (ran) return ran;
        }

        if (ALIASES[cmd]) {
            args = ALIASES[cmd].slice(1).concat(args);
            cmd = ALIASES[cmd][0];
        }
        const fn = CMDS[cmd];
        if (!fn) {
            return { out: [], err: [`${cmd}: command not found. Введите help — список доступных команд.`], code: 127 };
        }
        const res = fn(session, args, stdin);
        return { out: res.out || [], err: res.err || [], code: res.code || 0, clear: res.clear, reset: res.reset };
    }

    // Разбить строку на команды по && и ; с учётом кавычек.
    function splitChains(line) {
        const parts = [];
        let cur = '';
        let quote = null;
        for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (quote) {
                cur += ch;
                if (ch === quote) quote = null;
                continue;
            }
            if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
            if (ch === '&' && line[i + 1] === '&') {
                parts.push({ cmd: cur, op: '&&' });
                cur = '';
                i++;
                continue;
            }
            if (ch === '|' && line[i + 1] === '|') {
                parts.push({ cmd: cur, op: '||' });
                cur = '';
                i++;
                continue;
            }
            if (ch === ';') {
                parts.push({ cmd: cur, op: ';' });
                cur = '';
                continue;
            }
            cur += ch;
        }
        if (cur.trim()) parts.push({ cmd: cur, op: ';' });
        return parts;
    }

    // Выполнить полную строку: цепочки &&/;, пайпы, редиректы, история.
    function run(session, line) {
        const trimmed = line.trim();
        if (!trimmed) return { lines: [], code: 0 };
        session.history.push(trimmed);

        const chains = splitChains(trimmed);
        const allLines = [];
        let lastCode = 0;
        let clear = false;
        let reset = false;

        for (const part of chains) {
            if (part.op === '&&' && lastCode !== 0) break;
            if (part.op === '||' && lastCode === 0) continue;
            const res = runSingle(session, part.cmd.trim());
            allLines.push(...res.lines);
            lastCode = res.code;
            if (res.clear) { clear = true; break; }
            if (res.reset) { reset = true; break; }
        }

        return { lines: allLines, code: lastCode, clear, reset };
    }

    // Выполнить одну команду: пайпы и редирект.
    function runSingle(session, trimmed) {
        if (!trimmed) return { lines: [], code: 0 };

        // Редирект '>' или '>>': пишем stdout в файл.
        let redirect = null;
        const redirMatch = trimmed.match(/\s(>>|>)\s?([^\s|]+)\s*$/);
        let effective = trimmed;
        if (redirMatch) {
            redirect = { append: redirMatch[1] === '>>', file: redirMatch[2] };
            effective = trimmed.slice(0, redirMatch.index).trim();
        }

        const segments = effective.split('|').map((seg) => tokenize(seg.trim()));
        let stdin = null;
        let last = { out: [], err: [], code: 0 };
        for (const toks of segments) {
            last = runTokens(session, toks, stdin);
            if (last.clear || last.reset) {
                return { lines: last.err.concat(last.out), code: 0, clear: !!last.clear || !!last.reset, reset: !!last.reset };
            }
            stdin = last.out;
            if (last.code !== 0) break;
        }

        if (redirect) {
            const target = FS.resolve(session.cwd, redirect.file);
            FS.writeFile(session.fs, target, last.out.join('\n') + '\n', redirect.append);
            return { lines: [], code: last.code };
        }

        return { lines: [...last.err.map((e) => ({ text: e, err: true })), ...last.out].map((x) => (typeof x === 'string' ? { text: x } : x)), code: last.code, clear: false };
    }

    // Автодополнение по Tab: команды и имена файлов.
    function complete(session, input) {
        const tokens = input.split(/\s+/);
        const lastTok = tokens[tokens.length - 1];
        if (tokens.length === 1) {
            const matches = Object.keys(CMDS).filter((c) => c.startsWith(lastTok));
            return matches.length === 1 ? matches[0] + ' ' : (matches.length ? matches.join('  ') : null);
        }
        const path = lastTok.includes('/') ? lastTok.slice(0, lastTok.lastIndexOf('/') + 1) : '';
        const name = lastTok.slice(path.length);
        const dir = FS.get(session.fs, FS.resolve(session.cwd, path || '.'));
        if (!dir || dir.type !== 'dir') return null;
        const matches = Object.keys(dir.children).filter((n) => n.startsWith(name));
        if (matches.length === 1) {
            const node = dir.children[matches[0]];
            return path + matches[0] + (node.type === 'dir' ? '/' : '');
        }
        return matches.length ? matches.join('  ') : null;
    }

    return { createSession, run, complete, prompt, addJournal };
})();
