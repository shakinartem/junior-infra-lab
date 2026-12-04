// Курс «Git и CI/CD»: от первого коммита до пайплайна GitLab CI.
// Прямая цель — закрыть требования вакансий: ветки, ревью, пайплайны, артефакты.

const GIT_LESSONS = [
    {
        id: 1,
        title: 'Основы Git',
        goal: 'Инициализировать репозиторий, фиксировать изменения, смотреть историю.',
        steps: [
            {
                title: 'Репозиторий: init, clone, status',
                theory: '<p><b>Git</b> — распределённая система контроля версий: каждое изменение можно зафиксировать и вернуть.</p><p><code>git init</code> — создать репозиторий в текущей папке. <code>git clone URL</code> — скопировать существующий.</p><p><code>git status</code> — главная команда: какие файлы изменены, что готово к коммиту. Если не знаешь, что делать — начни с <code>git status</code>.</p>',
                exercises: [
                    { type: 'input', prompt: 'Создай git-репозиторий в текущей папке:', answer: 'git init' },
                    { type: 'input', prompt: 'Посмотри состояние рабочей директории:', answer: 'git status' },
                    { type: 'input', prompt: 'Склонируй репозиторий https://github.com/artem/infra-lab.git:', answer: 'git clone https://github.com/artem/infra-lab.git', accept: ['git clone https://github.com/artem/infra-lab.git'] },
                ],
            },
            {
                title: 'add, commit, log',
                theory: '<p>Рабочий цикл: <b>изменить файлы → git add → git commit</b>.</p><p><code>git add .</code> добавляет все изменения в <b>индекс</b> (staging area). <code>git commit -m "сообщение"</code> фиксирует их в истории.</p><p><code>git log --oneline</code> — история в одну строку на коммит: хеш + сообщение. Сообщения пишут в повелительном наклонении: «fix login», «add monitoring».</p>',
                exercises: [
                    { type: 'input', prompt: 'Добавь все изменения в индекс:', answer: 'git add .', accept: ['git add .', 'git add -a', 'git add -A'] },
                    { type: 'input', prompt: 'Зафиксируй изменения с сообщением fix login:', answer: 'git commit -m "fix login"', accept: ['git commit -m "fix login"', "git commit -m 'fix login'", 'git commit -m fix login'] },
                    { type: 'input', prompt: 'Покажи историю коммитов одной строкой:', answer: 'git log --oneline', accept: ['git log --oneline'] },
                ],
            },
        ],
    },
    {
        id: 2,
        title: 'Ветки и слияние',
        goal: 'Работать в ветках и вливать изменения.',
        steps: [
            {
                title: 'branch, switch, merge',
                theory: '<p><b>Ветка</b> — отдельная линия разработки. <code>git branch</code> — список веток, <code>git switch -c feature/login</code> — создать и переключиться (старый вариант: <code>git checkout -b feature/login</code>).</p><p><code>git merge feature/login</code> — влить ветку в текущую. Если main не двигался — слияние <b>fast-forward</b> (просто переставляет указатель).</p>',
                exercises: [
                    { type: 'input', prompt: 'Создай ветку feature/login и переключись в неё:', answer: 'git switch -c feature/login', accept: ['git switch -c feature/login', 'git checkout -b feature/login'] },
                    { type: 'input', prompt: 'Посмотри список веток:', answer: 'git branch' },
                    { type: 'input', prompt: 'Влей ветку feature/login в текущую:', answer: 'git merge feature/login', accept: ['git merge feature/login'] },
                    { type: 'choice', prompt: 'Что такое fast-forward слияние?', options: ['Перестановка указателя ветки без отдельного merge-коммита', 'Удаление ветки', 'Перезапись истории', 'Слияние с конфликтом'], answer: 0 },
                ],
            },
            {
                title: 'Стратегии ветвления',
                theory: '<p>Рабочие схемы: <b>feature branches</b> (одна задача — одна ветка + Pull Request), <b>trunk-based</b> (короткие ветки, частые слияния в main).</p><p>Правило продакшна: main всегда рабочая, прямые коммиты в main — через ревью (защищённая ветка).</p><p>Именование: <code>feature/*</code>, <code>fix/*</code>, <code>hotfix/*</code>, <code>chore/*</code>.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Ветка hotfix/* нужна для…', options: ['срочного исправления в продакшне', 'экспериментов с дизайном', 'документации'], answer: 0 },
                    { type: 'choice', prompt: 'Почему main делают защищённой?', options: ['Чтобы изменения проходили только через ревью и CI', 'Чтобы она работала быстрее', 'Чтобы её нельзя было клонировать'], answer: 0 },
                    { type: 'choice', prompt: 'Trunk-based development — это…', options: ['короткие ветки и частые слияния в main', 'долгие месячные ветки', 'разработка без веток вообще'], answer: 0 },
                ],
            },
        ],
    },
    {
        id: 3,
        title: 'Удалённые репозитории',
        goal: 'Push, pull, fetch — синхронизация с сервером.',
        steps: [
            {
                title: 'origin: push и pull',
                theory: '<p><b>origin</b> — имя удалённого репозитория по умолчанию. <code>git remote -v</code> показывает связи.</p><p><code>git push origin main</code> отправляет коммиты на сервер. <code>git pull</code> забирает чужие изменения и сразу вливает в текущую ветку.</p><p><code>git fetch</code> — только скачать изменения без слияния; так можно посмотреть, что изменилось, и решить, вливать ли.</p>',
                exercises: [
                    { type: 'input', prompt: 'Отправь ветку main на origin:', answer: 'git push origin main', accept: ['git push origin main', 'git push -u origin main'] },
                    { type: 'input', prompt: 'Забери изменения с сервера и влей в текущую ветку:', answer: 'git pull', accept: ['git pull', 'git pull origin main'] },
                    { type: 'choice', prompt: 'Чем fetch отличается от pull?', options: ['fetch только скачивает, pull скачивает и вливает', 'Ничем', 'fetch удаляет изменения'], answer: 0 },
                ],
            },
            {
                title: 'Pull Request и код-ревью',
                theory: '<p><b>Pull Request (Merge Request)</b> — предложение влить ветку: код просматривает команда, запускается CI, потом merge.</p><p>Ревьюер смотрит: логику, безопасность, секреты в коде, тесты. Автор — держит PR маленьким: большие PR ревьюят плохо.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что происходит с PR в нормальном процессе?', options: ['Ревью + CI, затем merge', 'Сразу merge', 'Удаление ветки без ревью'], answer: 0 },
                    { type: 'choice', prompt: 'Что из этого — типичный блокер для merge PR?', options: ['Проваленные тесты CI', 'Длинное сообщение коммита', 'Много файлов в .gitignore'], answer: 0 },
                    { type: 'choice', prompt: 'Почему маленькие PR лучше больших?', options: ['Их быстрее и качественнее ревьюят', 'Они весят меньше в байтах', 'Их проще забыть'], answer: 0 },
                ],
            },
        ],
    },
    {
        id: 4,
        title: 'Конфликты, rebase и reset',
        goal: 'Разрешать конфликты и безопасно управлять историей.',
        steps: [
            {
                title: 'Конфликты слияния',
                theory: '<p>Конфликт возникает, когда две ветки изменили одно место. Git вставляет маркеры:</p><p><code>&lt;&lt;&lt;&lt;&lt;&lt;&lt; HEAD</code> … <code>=======</code> … <code>&gt;&gt;&gt;&gt;&gt;&gt;&gt; feature</code> — «наше» и «их» версии.</p><p>Разрешение: отредактировать файл, оставить нужный код, удалить маркеры → <code>git add файл</code> → <code>git commit</code> (завершает merge).</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что означают маркеры <<<<<<< ======= >>>>>>>?', options: ['Версии кода из двух веток при конфликте', 'Комментарии Git', 'Ошибку синтаксиса'], answer: 0 },
                    { type: 'input', prompt: 'Файл app.py разрешён после конфликта. Добавь его в индекс:', answer: 'git add app.py', accept: ['git add app.py'] },
                    { type: 'input', prompt: 'Какая команда завершает merge после разрешения конфликта (зафиксировать):', answer: 'git commit', accept: ['git commit', 'git commit -m merge'] },
                ],
            },
            {
                title: 'rebase, reset и осторожность',
                theory: '<p><code>git rebase main</code> переносит коммиты ветки поверх main — история становится линейной. <b>Правило:</b> не делай rebase в ветках, которые уже ушли в main (кроме своих feature-веток) — это переписывает историю.</p><p><code>git reset --hard</code> — сбросить рабочую директорию к коммиту, <b>потеряв</b> изменения. Опасная команда, особенно с force-push.</p><p>Восстановление: <code>git reflog</code> — журнал всех перемещений HEAD, спасает после ошибочного reset.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Когда rebase безопасен?', options: ['В своей feature-ветке до слияния', 'В main после релиза', 'В любой ветке всегда'], answer: 0 },
                    { type: 'choice', prompt: 'Что делает git reset --hard?', options: ['Сбрасывает состояние к коммиту, теряя незакоммиченные изменения', 'Безопасно отменяет последний коммит', 'Создаёт ветку'], answer: 0 },
                    { type: 'input', prompt: 'Какая команда показывает журнал перемещений HEAD (спасает после ошибок):', answer: 'git reflog', accept: ['git reflog'] },
                ],
            },
        ],
    },
    {
        id: 5,
        title: 'CI/CD: концепции',
        goal: 'Понять пайплайн: стадии, задания, артефакты, качество.',
        steps: [
            {
                title: 'Pipeline, stages, jobs',
                theory: '<p><b>CI</b> (continuous integration) — каждое изменение автоматически собирается и тестируется. <b>CD</b> — автоматическая доставка/деплой.</p><p><b>Pipeline</b> состоит из <b>stages</b> (этапов: lint → test → build → deploy), этапы — из <b>jobs</b> (заданий на <b>runners</b> — машинах-исполнителях).</p><p>Pipeline запускается на push и на Pull Request. Красный pipeline блокирует merge — это и есть quality gate.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что такое runner в CI/CD?', options: ['Машина-исполнитель, на которой запускаются задания', 'Разработчик, который деплоит', 'Вид базы данных'], answer: 0 },
                    { type: 'choice', prompt: 'Quality gate в пайплайне — это…', options: ['Проверки, которые блокируют merge при провале', 'Забор вокруг дата-центра', 'Тестовый сервер'], answer: 0 },
                    { type: 'choice', prompt: 'Типичный порядок стадий?', options: ['lint → test → build → deploy', 'deploy → test → lint', 'build → lint → deploy → test'], answer: 0 },
                ],
            },
            {
                title: 'Артефакты, кэш и секреты',
                theory: '<p><b>Артефакты</b> — файлы, которые job сохраняет для следующих этапов и пользователя: собранный образ, отчёт тестов, coverage.</p><p><b>Кэш</b> — ускорение: зависимости не скачиваются заново от job к job.</p><p><b>Секреты</b> хранят в переменных CI (masked/protected), никогда — в репозитории. Секрет в коде — это утечка, даже в истории коммитов.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Где хранят секреты в CI/CD?', options: ['В защищённых переменных CI/CD', 'В репозитории в файле .env', 'В README'], answer: 0 },
                    { type: 'choice', prompt: 'Зачем нужен кэш в пайплайне?', options: ['Ускорять повторные сборки', 'Скрывать ошибки', 'Хранить секреты'], answer: 0 },
                    { type: 'choice', prompt: 'Отчёт о покрытии тестами — это…', options: ['артефакт пайплайна', 'секрет', 'runner'], answer: 0 },
                ],
            },
        ],
    },
    {
        id: 6,
        title: 'Практика: .gitlab-ci.yml',
        goal: 'Прочитать и написать минимальный pipeline для проекта.',
        steps: [
            {
                title: 'Структура .gitlab-ci.yml',
                theory: '<p>Pipeline описывают файлом <code>.gitlab-ci.yml</code> в корне репозитория. Ключевые блоки: <b>stages</b> — этапы; <b>job</b> — задание с указанием stage и script.</p><p>Минимальный пример: <code>stages: [test]</code> и задание <code>test:&#10;  stage: test&#10;  script:&#10;    - pytest -q</code>.</p><p><code>rules</code> задают условия запуска (например, только для merge request). <code>image</code> задаёт образ, в котором выполняется job.</p>',
                exercises: [
                    { type: 'input', prompt: 'Как называется ключевой блок, перечисляющий этапы пайплайна? (одно слово)', answer: 'stages', accept: ['stages'] },
                    { type: 'choice', prompt: 'Что делает ключ image в job?', options: ['Задаёт Docker-образ для выполнения задачи', 'Скачивает картинку проекта', 'Делает скриншот'], answer: 0 },
                    { type: 'choice', prompt: 'Что описывает ключ script в job?', options: ['Команды, которые выполняются в задаче', 'Документацию', 'Название ветки'], answer: 0 },
                ],
            },
            {
                title: 'Собираем реальный пайплайн',
                theory: '<p>Пайплайн для инфраструктурного проекта: <b>lint</b> (yamllint, ansible-lint), <b>test</b> (pytest, проверка compose config), <b>build</b> (docker build), <b>security</b> (trivy, gitleaks).</p><p>Failure logs и артефакты должны быть читаемы: коллега по красному пайплайну должен понять проблему без вопросов.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Какой инструмент ищет секреты в репозитории?', options: ['gitleaks', 'trivy', 'yamllint'], answer: 0 },
                    { type: 'choice', prompt: 'Какой инструмент сканирует образы на уязвимости?', options: ['trivy', 'gitleaks', 'pytest'], answer: 0 },
                    { type: 'input', prompt: 'Какая команда git показывает, что изменено в рабочей директории:', answer: 'git status', accept: ['git status'] },
                ],
            },
        ],
    },
];

const GIT_EXAM = {
    title: 'Экзамен по Git и CI/CD',
    intro: 'Четыре секции: основы Git, ветки и слияния, удалённые репозитории и конфликты, CI/CD и пайплайны.',
    passScore: 60,
    sections: [
        {
            id: 'basics',
            title: 'Секция 1. Основы',
            instructions: 'Команды и понятия.',
            questions: [
                { type: 'input', prompt: 'Посмотри состояние репозитория:', answer: 'git status' },
                { type: 'input', prompt: 'Добавь все изменения в индекс:', answer: 'git add .', accept: ['git add .', 'git add -a', 'git add -A'] },
                { type: 'input', prompt: 'Зафиксируй изменения с сообщением add monitoring:', answer: 'git commit -m "add monitoring"', accept: ['git commit -m "add monitoring"', "git commit -m 'add monitoring'", 'git commit -m add monitoring'] },
                { type: 'choice', prompt: 'Что такое индекс (staging area)?', options: ['Область подготовленных к коммиту изменений', 'Папка с кодом', 'Журнал ошибок'], answer: 0 },
            ],
        },
        {
            id: 'branches',
            title: 'Секция 2. Ветки и слияния',
            instructions: 'branch/switch/merge.',
            questions: [
                { type: 'input', prompt: 'Список веток:', answer: 'git branch' },
                { type: 'input', prompt: 'Создай и переключись на ветку fix/disk-full:', answer: 'git switch -c fix/disk-full', accept: ['git switch -c fix/disk-full', 'git checkout -b fix/disk-full'] },
                { type: 'input', prompt: 'Влей ветку fix/disk-full в текущую:', answer: 'git merge fix/disk-full', accept: ['git merge fix/disk-full'] },
                { type: 'choice', prompt: 'Fast-forward — это…', options: ['перестановка указателя без merge-коммита', 'конфликт', 'удаление ветки'], answer: 0 },
            ],
        },
        {
            id: 'remote',
            title: 'Секция 3. Удалённое и конфликты',
            instructions: 'origin, push/pull, конфликты.',
            questions: [
                { type: 'input', prompt: 'Отправь main на origin:', answer: 'git push origin main', accept: ['git push origin main', 'git push -u origin main'] },
                { type: 'input', prompt: 'Забери и влей изменения с сервера:', answer: 'git pull', accept: ['git pull', 'git pull origin main'] },
                { type: 'choice', prompt: 'Чем fetch отличается от pull?', options: ['fetch только скачивает, pull ещё и вливает', 'Ничем', 'fetch вливает, pull скачивает'], answer: 0 },
                { type: 'choice', prompt: 'После правки конфликта нужно выполнить: git add файл и…', options: ['git commit', 'git rebase --abort', 'git rm файл'], answer: 0 },
            ],
        },
        {
            id: 'cicd',
            title: 'Секция 4. CI/CD',
            instructions: 'Пайплайны и безопасность.',
            questions: [
                { type: 'input', prompt: 'Ключ .gitlab-ci.yml со списком этапов (одно слово):', answer: 'stages', accept: ['stages'] },
                { type: 'choice', prompt: 'Где хранят секреты в CI?', options: ['в защищённых переменных', 'в репозитории', 'в логах пайплайна'], answer: 0 },
                { type: 'choice', prompt: 'Красный пайплайн на PR означает…', options: ['merge заблокирован до исправления', 'ничего страшного', 'нужно сразу деплоить'], answer: 0 },
                { type: 'choice', prompt: 'Инструмент поиска секретов в репозитории:', options: ['gitleaks', 'trivy', 'ansible-lint'], answer: 0 },
            ],
        },
    ],
};

const GIT_PLACEMENT = {
    title: 'Входное тестирование по Git и CI/CD',
    intro: '10 вопросов: команды Git, ветки, удалённый репозиторий, пайплайны. Определим стартовый урок.',
    levels: [
        { min: 0, name: 'С нуля', startLesson: 1, comment: 'Начинаем с базовых команд — это фундамент всей работы с кодом.' },
        { min: 40, name: 'База есть', startLesson: 2, comment: 'Основы знакомы — переходи к веткам и слияниям, там же живая практика.' },
        { min: 70, name: 'Уверенный уровень', startLesson: 4, comment: 'Хорошая база: закрепи rebase/reset и добери CI/CD.' },
        { min: 90, name: 'Продвинутый', startLesson: 6, comment: 'Сильный уровень: сразу переходи к практике .gitlab-ci.yml и пайплайнам.' },
    ],
    questions: [
        { type: 'input', prompt: 'Создай репозиторий в текущей папке:', answer: 'git init' },
        { type: 'input', prompt: 'Посмотри состояние репозитория:', answer: 'git status' },
        { type: 'input', prompt: 'Зафиксируй с сообщением first commit:', answer: 'git commit -m "first commit"', accept: ['git commit -m "first commit"', "git commit -m 'first commit'", 'git commit -m first commit'] },
        { type: 'input', prompt: 'Список веток:', answer: 'git branch' },
        { type: 'input', prompt: 'Влей ветку feature/api в текущую:', answer: 'git merge feature/api', accept: ['git merge feature/api'] },
        { type: 'input', prompt: 'Отправь main на origin:', answer: 'git push origin main', accept: ['git push origin main', 'git push -u origin main'] },
        { type: 'input', prompt: 'Забери и влей изменения с сервера:', answer: 'git pull', accept: ['git pull', 'git pull origin main'] },
        { type: 'choice', prompt: 'Что такое Pull Request?', options: ['Предложение влить ветку с ревью и CI', 'Команда удаления ветки', 'Вид merge-конфликта'], answer: 0 },
        { type: 'choice', prompt: 'Когда rebase безопасен?', options: ['В своей feature-ветке до слияния', 'В main', 'Всегда'], answer: 0 },
        { type: 'choice', prompt: 'Где хранят секреты в CI?', options: ['в защищённых переменных CI/CD', 'в .env в репозитории', 'в README'], answer: 0 },
    ],
};
