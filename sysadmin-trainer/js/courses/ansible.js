// Курс «Ansible: автоматизация и IaC»: от ad-hoc до ролей и Vault.
// Закрывает требования вакансий: конфигурация серверов кодом, идемпотентность.

const ANSIBLE_LESSONS = [
    {
        id: 1,
        title: 'Зачем Ansible',
        goal: 'Понять инфраструктуру как код и почему Ansible популярен у админов.',
        steps: [
            {
                title: 'IaC и агентless',
                theory: '<p><b>Infrastructure as Code</b> — описываешь состояние серверов в файлах, хранишь в git, применяешь автоматически.</p><p><b>Ansible</b> работает без агентов: подключается по <b>SSH</b>, копирует модули, выполняет и удаляет. Инвентарь — список хостов; playbook — сценарий.</p><p>Главное свойство — <b>идемпотентность</b>: повторный запуск не меняет систему, если она уже в нужном состоянии. Это отличает Ansible от «скрипта из десятикоманд».</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что значит идемпотентность?', options: ['Повторный запуск не меняет систему, если она уже в нужном состоянии', 'Скрипт выполняется только один раз', 'Скрипт работает без интернета', 'Автоматический откат'], answer: 0 },
                    { type: 'choice', prompt: 'Как Ansible подключается к серверам?', options: ['По SSH, без агентов', 'Через установленный агент', 'Только через Windows RDP'], answer: 0 },
                    { type: 'input', prompt: 'Файл со списком хостов называется… (одно слово)', answer: 'inventory', accept: ['inventory', 'инвентарь'] },
                ],
            },
            {
                title: 'Ad-hoc команды',
                theory: '<p>Разовое действие: <code>ansible all -i hosts.ini -m ping</code> — проверка связи. Модуль <code>command</code> запускает команду, <code>shell</code> — с пайпами и переменными оболочки.</p><p>Флаг <code>-b</code> — выполнять от root (become). <code>-m</code> задаёт модуль, <code>-a</code> — аргументы.</p>',
                exercises: [
                    { type: 'input', prompt: 'Проверь связь со всеми хостами из hosts.ini модулем ping:', answer: 'ansible all -i hosts.ini -m ping', accept: ['ansible all -i hosts.ini -m ping'] },
                    { type: 'choice', prompt: 'Когда нужен shell, а не command?', options: ['Когда нужны пайпы и переменные оболочки', 'Когда нужна идемпотентность', 'Всегда'], answer: 0 },
                    { type: 'input', prompt: 'Флаг «выполнять от root» одной буквой?', answer: '-b', accept: ['-b', '-b/--become', '--become'], explain: 'become/--become, коротко -b.' },
                ],
            },
        ],
    },
    {
        id: 2,
        title: 'Инвентарь',
        goal: 'Организовать хосты: группы, переменные, YAML-инвентарь.',
        steps: [
            {
                title: 'Группы и переменные хостов',
                theory: '<p>Инвентарь можно писать в INI или YAML. Группы: <code>[web]</code>, <code>[db]</code>, группа групп <code>[prod:children]</code>.</p><p>Переменные хостов: <code>ansible_host</code>, <code>ansible_user</code>, <code>ansible_port</code>. Пути к директориям инвентаря и ролей задаёт <code>ansible.cfg</code>.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Как задать пользователя SSH для группы?', options: ['ansible_user в переменных группы', 'user в playbook', 'SSH_KEY'], answer: 0 },
                    { type: 'input', prompt: 'Проверь инвентарь: сколько хостов в каждой группе (команда):', answer: 'ansible-inventory --list', accept: ['ansible-inventory --list', 'ansible-inventory -i hosts.ini --list'] },
                    { type: 'choice', prompt: 'Что такое группа групп?', options: ['Группа, объединяющая другие группы (children)', 'Список пользователей', 'Права sudo'], answer: 0 },
                ],
            },
            {
                title: 'Проверки и ограничения',
                theory: '<p>Перед запуском: <code>ansible-playbook --syntax-check playbook.yml</code>, «примерка» без изменений: <code>--check</code>, показать разницу: <code>--diff</code>. Ограничить хосты: <code>--limit web</code>.</p><p>Это стандартный вежливый подход к продакшну: сначала проверка, потом применение.</p>',
                exercises: [
                    { type: 'input', prompt: 'Проверь синтаксис плейбука site.yml:', answer: 'ansible-playbook --syntax-check site.yml', accept: ['ansible-playbook --syntax-check site.yml'] },
                    { type: 'input', prompt: 'Запусти site.yml в режиме «примерки» (без изменений):', answer: 'ansible-playbook --check site.yml', accept: ['ansible-playbook --check site.yml', 'ansible-playbook -C site.yml'] },
                    { type: 'choice', prompt: 'Что делает --limit web?', options: ['Применяет плейбук только к группе web', 'Ограничивает время', 'Запрещает изменения'], answer: 0 },
                ],
            },
        ],
    },
    {
        id: 3,
        title: 'Playbook',
        goal: 'Писать сценарии: tasks, модули, handlers, notify.',
        steps: [
            {
                title: 'Структура playbook',
                theory: '<p>Playbook — YAML-список <b>play</b>: «на каких хостах» (<code>hosts</code>), «под каким пользователем» (<code>become</code>), список <b>tasks</b>.</p><p>Каждая задача — вызов <b>модуля</b> с именем и аргументами: <code>apt: name=nginx state=present</code>, <code>systemd: name=nginx state=started enabled=yes</code>, <code>copy: src=… dest=…</code>.</p><p>Модули описывают <b>состояние</b> («nginx установлен и запущен»), а не действия — поэтому повторный прогон безопасен.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Как правильно описать задачу установки nginx?', options: ['apt: name=nginx state=present', 'command: apt install nginx', 'shell: bash -c "apt install nginx"'], answer: 0 },
                    { type: 'input', prompt: 'Запусти плейбук site.yml с инвентарём hosts.ini:', answer: 'ansible-playbook -i hosts.ini site.yml', accept: ['ansible-playbook -i hosts.ini site.yml'] },
                    { type: 'choice', prompt: 'Почему модули лучше shell?', options: ['Они идемпотентны и сообщают об изменениях', 'Они быстрее', 'Они не требуют SSH'], answer: 0 },
                ],
            },
            {
                title: 'Handlers и notify',
                theory: '<p><b>Handler</b> — задача, которая запускается только при изменении: например, перезапуск nginx после обновления конфига. Задача помечает изменение через <code>notify: restart nginx</code>.</p><p>Handlers выполняются в конце play — даже если три задачи уведомили один handler, он сработает один раз.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Зачем handler для перезапуска nginx?', options: ['Чтобы рестарт происходил только при изменении конфига', 'Чтобы ускорить установку', 'Чтобы отключить nginx'], answer: 0 },
                    { type: 'input', prompt: 'Ключевое слово, которым задача уведомляет handler:', answer: 'notify' },
                    { type: 'choice', prompt: 'Handler уведомили три задачи. Сколько раз он выполнится?', options: ['Один раз', 'Три раза', 'Ни разу'], answer: 0 },
                ],
            },
        ],
    },
    {
        id: 4,
        title: 'Переменные и шаблоны',
        goal: 'Параметризовать конфиги: vars, facts, Jinja2.',
        steps: [
            {
                title: 'Переменные и facts',
                theory: '<p>Переменные задают в playbook (<code>vars</code>), в файлах <code>group_vars/группа.yml</code> и <code>host_vars/хост.yml</code>. Приоритет: host_vars выше group_vars.</p><p><b>Facts</b> — автоматически собранные данные о хосте: <code>ansible_facts[\'distribution\']</code>, IP, память. Их удобно использовать в условиях.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Где задать переменную для всех хостов группы prod?', options: ['group_vars/prod.yml', 'host_vars/любой.yml', 'в плейбуке обязательно'], answer: 0 },
                    { type: 'choice', prompt: 'Факт ansible_facts.distribution нужен, чтобы…', options: ['выбрать apt или yum по дистрибутиву', 'узнать пароль', 'открыть порт'], answer: 0 },
                    { type: 'input', prompt: 'Запусти playbook и покажи только собранные факты хоста web-1:', answer: 'ansible web-1 -i hosts.ini -m setup', accept: ['ansible web-1 -i hosts.ini -m setup', 'ansible -i hosts.ini web-1 -m setup'] },
                ],
            },
            {
                title: 'Jinja2-шаблоны',
                theory: '<p>Модуль <b>template</b> рендерит файл с подстановками: <code>{{ ansible_hostname }}</code>, <code>{{ db_port }}</code>, условия <code>{% if %}</code>, циклы <code>{% for %}</code>.</p><p>Классика: шаблон <code>nginx.conf.j2</code> → на сервере <code>/etc/nginx/nginx.conf</code> с нужными параметрами окружения.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Чем template отличается от copy?', options: ['template подставляет переменные Jinja2', 'copy шифрует файл', 'template только для бинарников'], answer: 0 },
                    { type: 'input', prompt: 'Вставь подстановку переменной db_port в шаблон (синтаксис Jinja2):', answer: '{{ db_port }}', accept: ['{{ db_port }}', '{{db_port}}'] },
                    { type: 'choice', prompt: 'Какой модуль положит отрендеренный конфиг и перезапустит сервис?', options: ['template + notify', 'command + cron', 'copy + reboot'], answer: 0 },
                ],
            },
        ],
    },
    {
        id: 5,
        title: 'Роли',
        goal: 'Структурировать автоматизацию переиспользуемыми ролями.',
        steps: [
            {
                title: 'Структура роли',
                theory: '<p><b>Роль</b> — стандартная папка: <code>tasks/</code> (что делать), <code>handlers/</code>, <code>templates/</code>, <code>files/</code>, <code>defaults/</code> (переменные по умолчанию), <code>vars/</code>, <code>meta/</code> (зависимости).</p><p>Подключение: <code>roles: [nginx, monitoring]</code> или <code>include_role</code>. Так одна роль ставится на сто серверов одинаково.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Где переменные роли со значениями по умолчанию (легко переопределяются)?', options: ['defaults/main.yml', 'vars/main.yml', 'meta/main.yml'], answer: 0 },
                    { type: 'input', prompt: 'Создай каркас роли nginx командой ansible-galaxy:', answer: 'ansible-galaxy init nginx', accept: ['ansible-galaxy init nginx', 'ansible-galaxy role init nginx'] },
                    { type: 'choice', prompt: 'Что лежит в tasks/main.yml?', options: ['Основные задачи роли', 'Зависимости', 'Шаблоны'], answer: 0 },
                ],
            },
            {
                title: 'Роли в плейбуке и коллекции',
                theory: '<p>Плейбук становится коротким: перечисление ролей + переменные. Зависимости ролей описывают в <code>meta/main.yml</code>.</p><p>Готовые роли берут из <b>Ansible Galaxy</b> или коллекций: <code>ansible-galaxy collection install community.general</code>.</p>',
                exercises: [
                    { type: 'input', prompt: 'Поставь коллекцию community.general:', answer: 'ansible-galaxy collection install community.general', accept: ['ansible-galaxy collection install community.general'] },
                    { type: 'choice', prompt: 'Где описать зависимость роли от другой роли?', options: ['meta/main.yml', 'tasks/main.yml', 'templates/'], answer: 0 },
                    { type: 'translate', prompt: 'Переведи: «идемпотентная задача».', answer: 'idempotent task', keywords: ['idempotent', 'task'] },
                ],
            },
        ],
    },
    {
        id: 6,
        title: 'Vault и безопасность',
        goal: 'Хранить секреты в репозитории безопасно и проверять изменения.',
        steps: [
            {
                title: 'ansible-vault',
                theory: '<p><b>Ansible Vault</b> шифрует файлы и отдельные значения: <code>ansible-vault encrypt vars/secrets.yml</code>, редактирование <code>ansible-vault edit</code>, запуск с паролем <code>--ask-vault-pass</code> или файлом <code>--vault-password-file</code>.</p><p>Правило: пароль vault не коммитят; файлы с секретами — только в зашифрованном виде.</p>',
                exercises: [
                    { type: 'input', prompt: 'Зашифруй файл secrets.yml:', answer: 'ansible-vault encrypt secrets.yml', accept: ['ansible-vault encrypt secrets.yml'] },
                    { type: 'input', prompt: 'Запусти плейбук, спросив пароль vault:', answer: 'ansible-playbook site.yml --ask-vault-pass', accept: ['ansible-playbook site.yml --ask-vault-pass'] },
                    { type: 'choice', prompt: 'Можно ли коммитить пароль vault в репозиторий?', options: ['Нет, никогда', 'Да, если репозиторий приватный', 'Да, если зашифровать его base64'], answer: 0 },
                ],
            },
            {
                title: 'Теги, роли в CI и порядок работы',
                theory: '<p><b>Теги</b> позволяют запускать часть задач: <code>--tags deploy</code>, <code>--skip-tags debug</code>.</p><p>В CI пайплайне Ansible обычно работает так: <code>--syntax-check</code> → <code>ansible-lint</code> → <code>--check --diff --limit stage</code> → применение на stage → ручной апрув → прод с <code>--limit prod</code>.</p>',
                exercises: [
                    { type: 'input', prompt: 'Запусти только задачи с тегом deploy:', answer: 'ansible-playbook site.yml --tags deploy', accept: ['ansible-playbook site.yml --tags deploy'] },
                    { type: 'choice', prompt: 'Зачем ansible-lint в пайплайне?', options: ['Проверяет стиль и типовые ошибки плейбуков', 'Шифрует секреты', 'Ставит роли'], answer: 0 },
                    { type: 'choice', prompt: 'Правильный порядок внедрения изменений?', options: ['syntax-check → check --diff → stage → прод', 'сразу прод', 'только бэкап'], answer: 0 },
                ],
            },
        ],
    },
];

const ANSIBLE_EXAM = {
    title: 'Экзамен по Ansible',
    intro: 'Четыре секции: основы и инвентарь, playbook и handlers, переменные и роли, Vault и безопасность.',
    passScore: 60,
    sections: [
        {
            id: 'basics',
            title: 'Секция 1. Основы и инвентарь',
            instructions: 'Модель работы и первые команды.',
            questions: [
                { type: 'choice', prompt: 'Ansible работает…', options: ['без агентов, по SSH', 'через установленный агент', 'только локально'], answer: 0 },
                { type: 'input', prompt: 'Проверь связь со всеми хостами из hosts.ini:', answer: 'ansible all -i hosts.ini -m ping', accept: ['ansible all -i hosts.ini -m ping'] },
                { type: 'input', prompt: 'Проверь синтаксис site.yml:', answer: 'ansible-playbook --syntax-check site.yml', accept: ['ansible-playbook --syntax-check site.yml'] },
                { type: 'choice', prompt: 'Идемпотентность означает…', options: ['повторный запуск не меняет уже настроенное', 'запуск только один раз', 'автоматический откат'], answer: 0 },
            ],
        },
        {
            id: 'playbook',
            title: 'Секция 2. Playbook',
            instructions: 'Задачи, модули, handlers.',
            questions: [
                { type: 'input', prompt: 'Запусти site.yml с инвентарём hosts.ini:', answer: 'ansible-playbook -i hosts.ini site.yml', accept: ['ansible-playbook -i hosts.ini site.yml'] },
                { type: 'input', prompt: 'Запусти site.yml в режиме примерки:', answer: 'ansible-playbook --check site.yml', accept: ['ansible-playbook --check site.yml', 'ansible-playbook -C site.yml'] },
                { type: 'choice', prompt: 'Зачем нужен notify?', options: ['Уведомить handler, который сработает при изменениях', 'Отправить письмо админу', 'Остановить плейбук'], answer: 0 },
                { type: 'choice', prompt: 'Как описать «nginx установлен» идемпотентно?', options: ['apt: name=nginx state=present', 'shell: apt install nginx'], answer: 0 },
            ],
        },
        {
            id: 'vars',
            title: 'Секция 3. Переменные, шаблоны, роли',
            instructions: 'Параметризация и структура.',
            questions: [
                { type: 'choice', prompt: 'Куда класть значения по умолчанию для роли?', options: ['defaults/main.yml', 'vars/main.yml', 'meta/main.yml'], answer: 0 },
                { type: 'input', prompt: 'Создай каркас роли web:', answer: 'ansible-galaxy init web', accept: ['ansible-galaxy init web', 'ansible-galaxy role init web'] },
                { type: 'input', prompt: 'Вставь переменную port в шаблон (Jinja2):', answer: '{{ port }}', accept: ['{{ port }}', '{{port}}'] },
                { type: 'choice', prompt: 'Чем template лучше copy для конфига?', options: ['Подставляет переменные', 'Сжимает файл', 'Ставит пакеты'], answer: 0 },
            ],
        },
        {
            id: 'vault',
            title: 'Секция 4. Vault и практика',
            instructions: 'Секреты, теги, порядок внедрения.',
            questions: [
                { type: 'input', prompt: 'Зашифруй файл secrets.yml:', answer: 'ansible-vault encrypt secrets.yml', accept: ['ansible-vault encrypt secrets.yml'] },
                { type: 'input', prompt: 'Запусти site.yml с запросом пароля vault:', answer: 'ansible-playbook site.yml --ask-vault-pass', accept: ['ansible-playbook site.yml --ask-vault-pass'] },
                { type: 'input', prompt: 'Запусти только задачи с тегом deploy:', answer: 'ansible-playbook site.yml --tags deploy', accept: ['ansible-playbook site.yml --tags deploy'] },
                { type: 'choice', prompt: 'Что проверяет ansible-lint?', options: ['Стиль и типовые ошибки плейбуков', 'Секреты в git', 'Уязвимости ОС'], answer: 0 },
            ],
        },
    ],
};

const ANSIBLE_PLACEMENT = {
    title: 'Входное тестирование по Ansible',
    intro: '10 вопросов: модель работы, инвентарь, playbook, роли, Vault. Определим стартовый урок.',
    levels: [
        { min: 0, name: 'С нуля', startLesson: 1, comment: 'Начнём с модели «инфраструктура как код» и ad-hoc команд.' },
        { min: 40, name: 'База есть', startLesson: 3, comment: 'Инвентарь знаком — переходи к playbook, задачам и handlers.' },
        { min: 70, name: 'Уверенный уровень', startLesson: 5, comment: 'Хорошая база: сосредоточься на ролях и структуре проекта.' },
        { min: 90, name: 'Продвинутый', startLesson: 6, comment: 'Сильный уровень: сразу к Vault, тегам и порядку внедрения в CI.' },
    ],
    questions: [
        { type: 'choice', prompt: 'Ansible подключается…', options: ['по SSH без агентов', 'через агент на каждом хосте', 'только к Windows'], answer: 0 },
        { type: 'input', prompt: 'Проверь связь со всеми хостами (модуль ping):', answer: 'ansible all -i hosts.ini -m ping', accept: ['ansible all -i hosts.ini -m ping'] },
        { type: 'choice', prompt: 'Идемпотентность — это…', options: ['повторный запуск не меняет настроенное', 'запуск один раз', 'шифрование'], answer: 0 },
        { type: 'input', prompt: 'Запусти плейбук site.yml с инвентарём hosts.ini:', answer: 'ansible-playbook -i hosts.ini site.yml', accept: ['ansible-playbook -i hosts.ini site.yml'] },
        { type: 'choice', prompt: 'Модуль для установки пакета в Debian-сериях?', options: ['apt', 'yum', 'pip'], answer: 0 },
        { type: 'input', prompt: 'Ключ уведомления handler-а (одно слово):', answer: 'notify' },
        { type: 'input', prompt: 'Проверь синтаксис site.yml:', answer: 'ansible-playbook --syntax-check site.yml', accept: ['ansible-playbook --syntax-check site.yml'] },
        { type: 'choice', prompt: 'Где переменные роли по умолчанию?', options: ['defaults/main.yml', 'tasks/main.yml'], answer: 0 },
        { type: 'input', prompt: 'Зашифруй файл secrets.yml:', answer: 'ansible-vault encrypt secrets.yml', accept: ['ansible-vault encrypt secrets.yml'] },
        { type: 'choice', prompt: 'Порядок внедрения изменений?', options: ['check --diff на stage, потом прод', 'сразу прод', 'без проверок'], answer: 0 },
    ],
};
