// Виртуальная файловая система тренажёра.
// Узлы: каталог {type:'dir', children:{}} или файл {type:'file', content:'...'}.
// Права и владелец хранятся строками для реалистичного вывода ls -l.

const FS = (() => {
    // Разбить абсолютный путь на массив сегментов.
    function splitPath(p) {
        return p.split('/').filter(Boolean);
    }

    // Нормализовать путь: убрать '.', обработать '..', схлопнуть '/'.
    function normalize(path) {
        const parts = [];
        for (const seg of splitPath(path)) {
            if (seg === '.') continue;
            if (seg === '..') parts.pop();
            else parts.push(seg);
        }
        return '/' + parts.join('/');
    }

    // Превратить путь (абсолютный, относительный или с ~) в абсолютный.
    function resolve(cwd, path) {
        if (!path || path === '~') return '/home/student';
        if (path.startsWith('~')) return normalize('/home/student/' + path.slice(1));
        if (path.startsWith('/')) return normalize(path);
        return normalize(cwd + '/' + path);
    }

    // Найти узел по абсолютному пути.
    function get(fs, absPath) {
        const parts = splitPath(absPath);
        let node = fs;
        for (const seg of parts) {
            if (!node || node.type !== 'dir' || !node.children[seg]) return null;
            node = node.children[seg];
        }
        return node;
    }

    // Родительский узел и имя последнего сегмента.
    function parentOf(fs, absPath) {
        const parts = splitPath(absPath);
        const name = parts.pop();
        const parent = get(fs, '/' + parts.join('/'));
        return { parent, name };
    }

    // Создать каталог (с флагом -p при необходимости).
    function mkdir(fs, absPath, recursive) {
        const parts = splitPath(absPath);
        let node = fs;
        for (const seg of parts) {
            if (!node.children[seg]) {
                if (!recursive) {
                    // Без -p создаём только последний уровень.
                    node.children[seg] = newDir();
                } else {
                    node.children[seg] = newDir();
                }
            }
            node = node.children[seg];
            if (node.type !== 'dir') return false;
        }
        return true;
    }

    // Записать файл (append — дописать в конец).
    function writeFile(fs, absPath, content, append) {
        const { parent, name } = parentOf(fs, absPath);
        if (!parent || parent.type !== 'dir') return false;
        const existing = parent.children[name];
        if (existing && existing.type === 'file' && append) {
            existing.content += content;
            existing.mtime = now();
            return true;
        }
        parent.children[name] = newFile(content);
        return true;
    }

    // Удалить узел (с рекурсией для каталогов при -r).
    function remove(fs, absPath, recursive) {
        const { parent, name } = parentOf(fs, absPath);
        if (!parent || !parent.children[name]) return false;
        const node = parent.children[name];
        if (node.type === 'dir' && !recursive) return 'dir';
        delete parent.children[name];
        return true;
    }

    // Скопировать файл или каталог. Если dst — существующий каталог,
    // копия создаётся внутри него под исходным именем.
    function copy(fs, srcAbs, dstAbs) {
        const src = get(fs, srcAbs);
        if (!src) return false;
        const srcName = splitPath(srcAbs).pop();
        const dstNode = get(fs, dstAbs);
        if (dstNode && dstNode.type === 'dir') {
            dstNode.children[srcName] = clone(src);
            return true;
        }
        const { parent, name } = parentOf(fs, dstAbs);
        if (!parent || parent.type !== 'dir') return false;
        parent.children[name] = clone(src);
        return true;
    }

    // Переместить/переименовать.
    function move(fs, srcAbs, dstAbs) {
        const src = get(fs, srcAbs);
        if (!src) return false;
        const srcInfo = parentOf(fs, srcAbs);
        if (!copy(fs, srcAbs, dstAbs)) return false;
        delete srcInfo.parent.children[srcInfo.name];
        return true;
    }

    function now() {
        return new Date().toISOString().slice(0, 16).replace('T', ' ');
    }

    function newDir(mode, owner) {
        return { type: 'dir', children: {}, mode: mode || '755', owner: owner || 'root', mtime: now() };
    }

    function newFile(content, mode, owner) {
        return { type: 'file', content: content || '', mode: mode || '644', owner: owner || 'root', mtime: now() };
    }

    function clone(node) {
        return JSON.parse(JSON.stringify(node));
    }

    // Построить начальное состояние учебного сервера.
    function buildInitial() {
        const root = newDir();

        const mk = (path, node) => {
            const parts = splitPath(path);
            const name = parts.pop();
            let cur = root;
            for (const seg of parts) {
                if (!cur.children[seg]) cur.children[seg] = newDir();
                cur = cur.children[seg];
            }
            cur.children[name] = node;
        };
        const mkf = (path, content, mode, owner) => mk(path, newFile(content, mode, owner));
        const mkd = (path, mode, owner) => mk(path, newDir(mode || '755', owner || 'root'));

        // Базовая структура каталогов Linux.
        ['bin', 'boot', 'dev', 'etc', 'home', 'lib', 'media', 'mnt', 'opt', 'proc', 'root', 'run', 'sbin', 'srv', 'sys', 'tmp', 'usr', 'var'].forEach((d) => mkd('/' + d));
        mkd('/home/student', '755', 'student');
        mkd('/root', '700', 'root');
        mkd('/tmp', '1777', 'root');
        mkd('/etc/nginx', '755');
        mkd('/etc/nginx/conf.d');
        mkd('/etc/systemd');
        mkd('/etc/systemd/system', '755');
        mkd('/var/log', '755');
        mkd('/var/log/nginx');
        mkd('/var/www');
        mkd('/var/www/html');
        mkd('/opt/app');
        mkd('/srv');
        mkd('/srv/docker');
        mkd('/proc');
        mkd('/sys');
        mkd('/dev');

        // Системные файлы.
        mkf('/etc/hostname', 'srv-lab\n');
        mkf('/etc/hosts', '127.0.0.1   localhost\n127.0.1.1   srv-lab\n10.0.10.11  app-lab.local\n');
        mkf('/etc/os-release',
            'NAME="Ubuntu"\nVERSION="22.04.4 LTS (Jammy Jellyfish)"\nID=ubuntu\nID_LIKE=debian\nPRETTY_NAME="Ubuntu 22.04.4 LTS"\nVERSION_ID="22.04"\n');
        mkf('/etc/resolv.conf', 'nameserver 127.0.0.53\noptions edns0 trust-ad\nsearch lan\n');
        mkf('/etc/fstab',
            '# <file system> <mount point> <type> <options> <dump> <pass>\nUUID=1a2b3c4d / ext4 defaults 0 1\nUUID=e5f6a7b8 /boot ext4 defaults 0 2\n');
        mkf('/etc/passwd',
            'root:x:0:0:root:/root:/bin/bash\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\nstudent:x:1000:1000:Student:/home/student:/bin/bash\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\n');
        mkf('/etc/group',
            'root:x:0:\ndaemon:x:1:\nsudo:x:27:student\nwww-data:x:33:\nstudent:x:1000:\n');
        mkf('/etc/shadow',
            'root:*:19000:0:99999:7:::\nstudent:$6$rounds=656000$abcXYZhash:19000:0:99999:7:::\n');
        mkf('/etc/ssh/sshd_config',
            'Port 22\nPermitRootLogin no\nPasswordAuthentication no\nPubkeyAuthentication yes\nAllowUsers student\n');

        // Конфиги приложения.
        mkf('/etc/nginx/nginx.conf',
            'user www-data;\nworker_processes auto;\nevents { worker_connections 768; }\nhttp {\n    include /etc/nginx/conf.d/*.conf;\n    server_tokens off;\n}\n');
        mkf('/etc/nginx/conf.d/app.conf',
            'server {\n    listen 80;\n    server_name app-lab.local;\n    location / {\n        proxy_pass http://127.0.0.1:3000;\n        proxy_set_header Host $host;\n    }\n}\n');
        mkf('/opt/app/docker-compose.yml',
            'services:\n  app:\n    build: ./app\n    ports:\n      - "3000:3000"\n    depends_on:\n      postgres:\n        condition: service_healthy\n  postgres:\n    image: postgres:16-alpine\n    environment:\n      POSTGRES_DB: infra_lab\n');
        mkf('/opt/app/.env.example', 'POSTGRES_DB=infra_lab\nPOSTGRES_USER=infra_app\nPOSTGRES_PASSWORD=change-me-locally\n');
        mkf('/srv/docker/README.md', '# Docker volumes\n\nЗдесь лежат volume-данные стенда.\n');

        // Логи.
        const access = [];
        for (let i = 0; i < 18; i++) {
            const code = i % 7 === 3 ? 500 : 200;
            access.push(`10.0.0.${40 + i} - - [15/Nov/2026:10:${String(10 + i).padStart(2, '0')}:11 +0300] "GET /api/v1/items HTTP/1.1" ${code} ${code === 200 ? 128 + i : 41} "-" "curl/8.5.0"`);
        }
        mkf('/var/log/nginx/access.log', access.join('\n') + '\n');
        mkf('/var/log/nginx/error.log',
            '2026/11/15 09:58:02 [error] 1451#1451: *512 connect() failed (111: Connection refused) while connecting to upstream, client: 10.0.0.44, server: app-lab.local, request: "GET / HTTP/1.1", upstream: "http://127.0.0.1:3000/", host: "app-lab.local"\n' +
            '2026/11/15 10:02:41 [error] 1451#1451: *530 connect() failed (111: Connection refused) while connecting to upstream, client: 10.0.0.51, server: app-lab.local, request: "GET /api/v1/items HTTP/1.1", upstream: "http://127.0.0.1:3000/", host: "app-lab.local"\n' +
            '2026/11/15 10:14:09 [warn] 1451#1451: *548 an upstream response is buffered to a temporary file /var/lib/nginx/proxy/1/23/0000000032\n');
        mkf('/var/log/syslog',
            'Nov 15 09:30:01 srv-lab systemd[1]: Started Daily apt download activities.\n' +
            'Nov 15 09:41:12 srv-lab systemd[1]: nginx.service: Scheduled restart job, restart counter is at 1.\n' +
            'Nov 15 09:41:12 srv-lab systemd[1]: Stopped A high performance web server and a reverse proxy server.\n' +
            'Nov 15 10:02:44 srv-lab dockerd[1180]: container app-lab-healthcheck: /ready returned 503\n');
        mkf('/var/log/auth.log',
            'Nov 15 08:12:01 srv-lab sshd[980]: Accepted publickey for student from 10.0.0.5 port 51234 ssh2\n' +
            'Nov 15 08:40:22 srv-lab sshd[1032]: Failed password for invalid user admin from 203.0.113.9 port 43122 ssh2\n' +
            'Nov 15 08:40:24 srv-lab sshd[1032]: Failed password for invalid user test from 203.0.113.9 port 43123 ssh2\n');
        mkf('/var/log/app.log',
            '2026-11-15 09:58:01 INFO  service starting\n' +
            '2026-11-15 09:58:02 ERROR database connection refused: dial tcp 127.0.0.1:5432: connect: connection refused\n' +
            '2026-11-15 09:58:02 FATAL service exited with code 1\n');

        // Пользовательские файлы.
        mkf('/home/student/README.txt',
            'Учебный сервер srv-lab\n\nЭто виртуальная машина тренажёра. Можно свободно экспериментировать:\nсоздавать файлы, ломать сервисы, смотреть логи. Кнопка "Сбросить машину" вернёт всё как было.\n', '644', 'student');
        mkf('/home/student/notes.txt', 'TODO:\n- проверить /var/log/nginx/error.log\n- узнать, почему app-lab перезапускается\n', '644', 'student');
        mkf('/home/student/backup.sh',
            '#!/usr/bin/env bash\n# Простой бэкап каталога в архив\ndate_str=$(date +%F)\ntar -czf "/tmp/backup_$date_str.tar.gz" /home/student/notes.txt\necho "Backup done: /tmp/backup_$date_str.tar.gz"\n', '644', 'student');
        mkd('/home/student/projects', '755', 'student');
        mkf('/home/student/projects/todo.md', '# Учебный план\n\n- [x] подключиться к серверу\n- [ ] разобраться с логами\n- [ ] починить сервис\n', '644', 'student');
        mkf('/var/www/html/index.html',
            '<!DOCTYPE html>\n<html><head><title>srv-lab</title></head>\n<body><h1>It works!</h1><p>Учебный сервер тренажёра.</p></body></html>\n');

        return root;
    }

    return { splitPath, normalize, resolve, get, parentOf, mkdir, writeFile, remove, copy, move, buildInitial, newDir, newFile, now };
})();
