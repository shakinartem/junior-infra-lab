// Курс «Kubernetes»: от пода до диагностики сбоев.
// Следующий слой после Docker — закрывает требования вакансий с Kubernetes/Helm.

const K8S_LESSONS = [
    {
        id: 1,
        title: 'Зачем Kubernetes',
        goal: 'Понять декларативную модель и устройство кластера.',
        steps: [
            {
                title: 'Декларативность и кластер',
                theory: '<p><b>Kubernetes</b> — оркестратор контейнеров. Ты описываешь <b>желаемое состояние</b> (YAML-манифест), а он приводит к нему факт и постоянно «сходится» к нему.</p><p>Кластер: <b>control plane</b> (API-сервер, etcd — хранилище состояния, scheduler, controller-manager) и <b>nodes</b> (рабочие машины с kubelet и runtime).</p><p>Всё общение — через <b>API-сервер</b>; <code>kubectl</code> — просто клиент к API.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что делает Kubernetes, если контейнер упал?', options: ['Запускает его снова, приводя систему к желаемому состоянию', 'Останавливает кластер', 'Ждёт ручного вмешательства', 'Удаляет Deployment'], answer: 0 },
                    { type: 'choice', prompt: 'Где хранится состояние кластера?', options: ['В etcd', 'В Docker', 'В nginx', 'На CDN'], answer: 0 },
                    { type: 'input', prompt: 'Какая команда показывает узлы кластера?', answer: 'kubectl get nodes', accept: ['kubectl get nodes', 'kubectl get node'] },
                ],
            },
            {
                title: 'Объекты Kubernetes',
                theory: '<p>Основные объекты: <b>Pod</b> (минимальная единица — один или несколько контейнеров), <b>Deployment</b> (управляет репликами и обновлениями), <b>Service</b> (стабильный адрес для подов), <b>ConfigMap/Secret</b> (конфигурация), <b>Ingress</b> (входной HTTP-трафик).</p><p>Подов не создают руками — ими управляет Deployment через ReplicaSet.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Минимальная единица запуска в Kubernetes?', options: ['Pod', 'Deployment', 'Container', 'Node'], answer: 0 },
                    { type: 'choice', prompt: 'Кто следит за числом реплик и обновлениями?', options: ['Deployment', 'Service', 'Secret', 'Ingress'], answer: 0 },
                    { type: 'input', prompt: 'Посмотри все поды во всех неймспейсах:', answer: 'kubectl get pods -A', accept: ['kubectl get pods -A', 'kubectl get pods --all-namespaces', 'kubectl get po -A'] },
                ],
            },
        ],
    },
    {
        id: 2,
        title: 'Pod и Deployment',
        goal: 'Читать манифесты, понимать labels/selectors и rolling update.',
        steps: [
            {
                title: 'Манифест: Pod vs Deployment',
                theory: '<p>Манифест — YAML с полями <code>apiVersion</code>, <code>kind</code>, <code>metadata</code> (имя, labels), <code>spec</code> (что запускать).</p><p>В Deployment в <code>spec</code> указывают <b>replicas</b>, <b>selector</b> (по каким labels находить свои поды) и <b>template</b> пода. <code>selector</code> должен совпадать с labels в template — частая ошибка новичка.</p><p>Применение: <code>kubectl apply -f deployment.yaml</code>, просмотр: <code>kubectl get deploy</code>, правка: <code>kubectl edit</code> (в продакшне лучше через git!).</p>',
                exercises: [
                    { type: 'input', prompt: 'Примени манифест app.yaml:', answer: 'kubectl apply -f app.yaml', accept: ['kubectl apply -f app.yaml'] },
                    { type: 'choice', prompt: 'Что произойдёт, если selector не совпадает с labels пода?', options: ['Deployment не увидит поды и создаст свои / будет ругаться', 'Ничего', 'Поды удалятся', 'Service не создастся'], answer: 0 },
                    { type: 'input', prompt: 'Сколько реплик у Deployment задаётся в поле… (напиши имя поля)', answer: 'replicas' },
                ],
            },
            {
                title: 'Rolling update и откат',
                theory: '<p>Обновление образа: меняешь образ в манифесте (или <code>kubectl set image</code>) — Deployment постепенно заменяет поды. Параметры <b>maxSurge</b>/<b>maxUnavailable</b> решают, сколько подов можно держать сверх/выводить из работы.</p><p>Сломали релиз? <code>kubectl rollout undo deploy/имя</code> вернёт прошлую ревизию. История: <code>kubectl rollout history</code>, статус: <code>kubectl rollout status</code>.</p>',
                exercises: [
                    { type: 'input', prompt: 'Посмотри историю ревизий деплоймента app:', answer: 'kubectl rollout history deploy/app', accept: ['kubectl rollout history deploy/app', 'kubectl rollout history deployment/app'] },
                    { type: 'input', prompt: 'Откати деплоймент app к предыдущей версии:', answer: 'kubectl rollout undo deploy/app', accept: ['kubectl rollout undo deploy/app', 'kubectl rollout undo deployment/app'] },
                    { type: 'choice', prompt: 'Зачем maxUnavailable = 0?', options: ['Чтобы во время обновления ни один под не выводился из работы', 'Чтобы ускорить релиз', 'Чтобы снизить память'], answer: 0 },
                ],
            },
        ],
    },
    {
        id: 3,
        title: 'Service и доступ',
        goal: 'Понимать, как поды находят друг друга и как пустить трафик снаружи.',
        steps: [
            {
                title: 'Типы Service',
                theory: '<p><b>Service</b> даёт стабильный виртуальный адрес группе подов по labels. Типы: <b>ClusterIP</b> (внутри кластера, по умолчанию), <b>NodePort</b> (порт на каждом узле), <b>LoadBalancer</b> (внешний балансировщик облака).</p><p>DNS внутри кластера: <code>имя-service.неймспейс.svc.cluster.local</code>. Под за подом ходит по имени сервиса, а не по IP пода.</p><p>Без Service поды недоступны: у них меняются IP при пересоздании.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Как поды обращаются друг к другу в кластере?', options: ['По имени Service через внутренний DNS', 'По IP пода напрямую', 'По MAC-адресу', 'Через файл /etc/hosts'], answer: 0 },
                    { type: 'choice', prompt: 'Какой тип Service открывает порт на всех узлах?', options: ['NodePort', 'ClusterIP', 'Ingress'], answer: 0 },
                    { type: 'input', prompt: 'Посмотри сервисы кластера:', answer: 'kubectl get svc', accept: ['kubectl get svc', 'kubectl get service', 'kubectl get services'] },
                ],
            },
            {
                title: 'Ingress и внешний доступ',
                theory: '<p><b>Ingress</b> — HTTP-роутинг в кластер: домены и пути на сервисы. Работает через <b>Ingress Controller</b> (nginx-ingress, traefik).</p><p>Схема внешнего доступа: пользователь → балансировщик/NodePort → Ingress Controller → Service → Pod.</p><p>Правило диагностики: не работает сайт — идём по этой цепочке сверху вниз и смотрим, где обрывается.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что нужно, чтобы Ingress заработал?', options: ['Установленный Ingress Controller', 'Только YAML Ingress', 'Docker Compose', 'NodePort обязательно'], answer: 0 },
                    { type: 'choice', prompt: 'Трафик «внешний LB → Ingress → Service → Pod». Что проверять первым при 502?', options: ['Готовность подов за сервисом (readiness)', 'Клавиатуру', 'Версию ядра', 'Firewall Azure'], answer: 0 },
                    { type: 'translate', prompt: 'Переведи: «входной трафик».', answer: 'ingress traffic', keywords: ['ingress', 'traffic'] },
                ],
            },
        ],
    },
    {
        id: 4,
        title: 'Конфигурация и секреты',
        goal: 'Передавать настройки и пароли в поды без сборки образов.',
        steps: [
            {
                title: 'ConfigMap',
                theory: '<p><b>ConfigMap</b> — настройки (текст, файлы). Варианты использования: переменные окружения (<code>envFrom</code>) или файл внутри пода через <code>volumeMounts</code>.</p><p>Изменение ConfigMap не перезапускает поды автоматически — при монтировании файла под увидит новый файл, при env — нужен рестарт.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Где правильно хранить строку подключения к БД без пароля?', options: ['В ConfigMap', 'В образе', 'В комментарии кода', 'В Ingress'], answer: 0 },
                    { type: 'input', prompt: 'Посмотри configmap-ы кластера:', answer: 'kubectl get configmap', accept: ['kubectl get configmap', 'kubectl get cm', 'kubectl get configmaps'] },
                    { type: 'choice', prompt: 'Меняешь ConfigMap, подключённый как env. Что нужно поду?', options: ['Пересоздание/рестарт, чтобы подхватить env', 'Ничего', 'Новый неймспейс'], answer: 0 },
                ],
            },
            {
                title: 'Secret и монтирование',
                theory: '<p><b>Secret</b> — пароли, токены, ключи. Данные кодируются в base64 (это не шифрование!) и хранятся в etcd; включённое шифрование etcd и RBAC обязательны в проде.</p><p>Монтирование файлом удобнее для сертификатов: <code>volumes</code> + <code>volumeMounts</code> → в поде появится файл.</p><p>Правило: секреты — только в Secret/vault, никогда в git.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Base64 в Secret — это…', options: ['кодирование, не защита', 'шифрование', 'хеширование'], answer: 0 },
                    { type: 'input', prompt: 'Посмотри секреты кластера (короткое имя ресурса):', answer: 'kubectl get secret', accept: ['kubectl get secret', 'kubectl get secrets', 'kubectl get secret -A'] },
                    { type: 'choice', prompt: 'Где НЕ должно быть пароля?', options: ['В git-репозитории', 'В Secret', 'В vault', 'В переменной CI защищённой'], answer: 0 },
                ],
            },
        ],
    },
    {
        id: 5,
        title: 'Ресурсы и здоровье',
        goal: 'Просить ресурсы, ограничивать их и настраивать проверки живости.',
        steps: [
            {
                title: 'requests, limits и probes',
                theory: '<p><b>requests</b> — сколько ресурсов планировщик резервирует; <b>limits</b> — максимум. Превысил CPU limit — троттлинг; превысил memory limit — <b>OOMKilled</b>.</p><p><b>livenessProbe</b> — жив ли процесс (иначе рестарт), <b>readinessProbe</b> — готов ли принимать трафик (иначе исключат из Service).</p>',
                exercises: [
                    { type: 'choice', prompt: 'Под перезапускается с OOMKilled. Что настроить?', options: ['Поднять memory limit или исправить утечку', 'Больше CPU', 'readinessProbe', 'NodePort'], answer: 0 },
                    { type: 'choice', prompt: 'Чем readiness отличается от liveness?', options: ['readiness убирает из балансировки, liveness рестартит контейнер', 'Ничем', 'readiness рестартит'], answer: 0 },
                    { type: 'input', prompt: 'Посмотри ресурсы и статус пода my-app-abc:', answer: 'kubectl describe pod my-app-abc', accept: ['kubectl describe pod my-app-abc', 'kubectl describe po my-app-abc'] },
                ],
            },
            {
                title: 'Масштабирование и HPA',
                theory: '<p>Ручное: <code>kubectl scale deploy app --replicas=5</code>. Автоматическое: <b>HPA</b> (Horizontal Pod Autoscaler) смотрит на метрики (CPU/память/кастомные) и меняет число реплик в заданных границах.</p><p>Важно: HPA работает только если у подов заданы <b>requests</b> — по ним считается утилизация.</p>',
                exercises: [
                    { type: 'input', prompt: 'Отмасштабируй деплоймент app до 5 реплик:', answer: 'kubectl scale deploy app --replicas=5', accept: ['kubectl scale deploy app --replicas=5', 'kubectl scale deployment app --replicas=5'] },
                    { type: 'choice', prompt: 'Без чего HPA не сможет считать утилизацию?', options: ['Без requests у контейнеров', 'Без Ingress', 'Без NodePort'], answer: 0 },
                    { type: 'choice', prompt: 'Какая метрика чаще всего используется HPA?', options: ['CPU', 'Свободный диск узла', 'Число узлов'], answer: 0 },
                ],
            },
        ],
    },
    {
        id: 6,
        title: 'Диагностика кластера',
        goal: 'Разбирать типовые сбои за минуты, а не часы.',
        steps: [
            {
                title: 'kubectl get/describe/logs',
                theory: '<p>Порядок: <code>kubectl get pods</code> (статус), <code>kubectl describe pod имя</code> (события снизу!), <code>kubectl logs имя</code> (логи приложения), <code>kubectl logs -p</code> (предыдущий контейнер).</p><p>Часто разгадка — в <b>Events</b> внутри describe: «Insufficient memory», «FailedScheduling», «Back-off pulling image».</p>',
                exercises: [
                    { type: 'input', prompt: 'Посмотри логи пода api-7d9f:', answer: 'kubectl logs api-7d9f', accept: ['kubectl logs api-7d9f'] },
                    { type: 'input', prompt: 'Посмотри логи предыдущего запущенного контейнера того же пода:', answer: 'kubectl logs api-7d9f -p', accept: ['kubectl logs api-7d9f -p', 'kubectl logs api-7d9f --previous'] },
                    { type: 'choice', prompt: 'Где чаще всего видно причину Pending?', options: ['В событиях describe pod', 'В логах приложения', 'В Ingress'], answer: 0 },
                ],
            },
            {
                title: 'Типовые сбои',
                theory: '<p><b>CrashLoopBackOff</b> — контейнер падает при старте (смотри логи -p, неверная конфигурация, падение кода). <b>ImagePullBackOff</b> — неверный образ/нет доступа к registry (imagePullSecret). <b>Pending</b> — нет ресурсов или не подходит узел (requests/taints). <b>OOMKilled</b> — мало памяти.</p><p>Ещё: <code>kubectl exec -it pod -- sh</code> зайти внутрь и проверить доступность зависимостей.</p>',
                exercises: [
                    { type: 'choice', prompt: 'ImagePullBackOff означает…', options: ['образ не скачивается: опечатка в имени или нет доступа', 'контейнер упал при старте', 'мало памяти', 'мало CPU'], answer: 0 },
                    { type: 'input', prompt: 'Зайди в под api-7d9f внутрь (shell):', answer: 'kubectl exec -it api-7d9f -- sh', accept: ['kubectl exec -it api-7d9f -- sh', 'kubectl exec -it api-7d9f -- bash'] },
                    { type: 'choice', prompt: 'Под Pending, в событиях Insufficient cpu. Что делать?', options: ['Снизить requests или добавить узел', 'Перезапустить kubelet', 'Сменить образ'], answer: 0 },
                    { type: 'translate', prompt: 'Переведи: «контейнер перезапускается по кругу».', answer: 'The container is crash looping', keywords: ['container', 'crash'] },
                ],
            },
        ],
    },
];

const K8S_EXAM = {
    title: 'Экзамен по Kubernetes',
    intro: 'Четыре секции: объекты и манифесты, Service и доступ, конфигурация и ресурсы, диагностика.',
    passScore: 60,
    sections: [
        {
            id: 'objects',
            title: 'Секция 1. Объекты и манифесты',
            instructions: 'Что за что отвечает.',
            questions: [
                { type: 'choice', prompt: 'Минимальная единица в Kubernetes?', options: ['Pod', 'Container', 'VM', 'Deployment'], answer: 0 },
                { type: 'input', prompt: 'Примени манифест deployment.yaml:', answer: 'kubectl apply -f deployment.yaml', accept: ['kubectl apply -f deployment.yaml'] },
                { type: 'choice', prompt: 'Кто хранит состояние кластера?', options: ['etcd', 'Grafana', 'Docker', 'systemd'], answer: 0 },
                { type: 'input', prompt: 'Поле с числом реплик в Deployment (одно слово):', answer: 'replicas' },
            ],
        },
        {
            id: 'service',
            title: 'Секция 2. Service и доступ',
            instructions: 'Типы сервисов и внешний трафик.',
            questions: [
                { type: 'input', prompt: 'Посмотри сервисы:', answer: 'kubectl get svc', accept: ['kubectl get svc', 'kubectl get service'] },
                { type: 'choice', prompt: 'ClusterIP доступен…', options: ['только внутри кластера', 'из интернета', 'по SSH'], answer: 0 },
                { type: 'choice', prompt: 'Что нужно для работы Ingress?', options: ['Ingress Controller', 'NodePort для каждого сервиса', 'Docker Compose'], answer: 0 },
                { type: 'choice', prompt: 'Поды находят друг друга…', options: ['по DNS-имени Service', 'по IP каждого пода', 'по MAC'], answer: 0 },
            ],
        },
        {
            id: 'config',
            title: 'Секция 3. Конфигурация и ресурсы',
            instructions: 'ConfigMap, Secret, limits, probes.',
            questions: [
                { type: 'choice', prompt: 'Пароли хранят в…', options: ['Secret', 'ConfigMap', 'Образа', 'Ingress'], answer: 0 },
                { type: 'input', prompt: 'Посмотри configmap-ы:', answer: 'kubectl get configmap', accept: ['kubectl get configmap', 'kubectl get cm'] },
                { type: 'choice', prompt: 'OOMKilled лечится…', options: ['поднятием memory limit или исправлением утечки', 'NodePort-ом', 'replicas=1'], answer: 0 },
                { type: 'choice', prompt: 'readinessProbe не проходит. Что произойдёт?', options: ['Под исключат из балансировки, но не рестартнут', 'Под рестартнется', 'Кластер упадёт'], answer: 0 },
            ],
        },
        {
            id: 'troubleshoot',
            title: 'Секция 4. Диагностика',
            instructions: 'Типовые сбои и команды.',
            questions: [
                { type: 'input', prompt: 'Опиши под api-7d9f (события и статус):', answer: 'kubectl describe pod api-7d9f', accept: ['kubectl describe pod api-7d9f', 'kubectl describe po api-7d9f'] },
                { type: 'choice', prompt: 'CrashLoopBackOff — первое действие?', options: ['Смотреть логи предыдущего запуска (-p)', 'Менять кластер', 'Обновлять ядро'], answer: 0 },
                { type: 'choice', prompt: 'Под Pending: Insufficient memory. Решение?', options: ['Снизить requests/добавить узел', 'Перезапустить kubelet', 'Сменить образ'], answer: 0 },
                { type: 'input', prompt: 'Зайди внутрь пода api-7d9f:', answer: 'kubectl exec -it api-7d9f -- sh', accept: ['kubectl exec -it api-7d9f -- sh', 'kubectl exec -it api-7d9f -- bash'] },
            ],
        },
    ],
};

const K8S_PLACEMENT = {
    title: 'Входное тестирование по Kubernetes',
    intro: '10 вопросов: объекты, сервисы, конфигурация, диагностика. Определим стартовый урок.',
    levels: [
        { min: 0, name: 'С нуля', startLesson: 1, comment: 'Начнём с базовой модели — поды, деплойменты и зачем нужен оркестратор.' },
        { min: 40, name: 'База есть', startLesson: 3, comment: 'Объекты знакомы — переходи к сервисам, доступу и конфигурации.' },
        { min: 70, name: 'Уверенный уровень', startLesson: 5, comment: 'Хорошая база: сосредоточься на ресурсах, пробах и диагностике.' },
        { min: 90, name: 'Продвинутый', startLesson: 6, comment: 'Сильный уровень: сразу к разбору типовых сбоев и kubectl-практике.' },
    ],
    questions: [
        { type: 'choice', prompt: 'Под — это…', options: ['минимальная единица запуска', 'узел кластера', 'сервис балансировки'], answer: 0 },
        { type: 'choice', prompt: 'Кто управляет репликами и обновлениями?', options: ['Deployment', 'Ingress', 'Secret'], answer: 0 },
        { type: 'input', prompt: 'Посмотри поды во всех неймспейсах:', answer: 'kubectl get pods -A', accept: ['kubectl get pods -A', 'kubectl get po -A', 'kubectl get pods --all-namespaces'] },
        { type: 'input', prompt: 'Примени манифест pod.yaml:', answer: 'kubectl apply -f pod.yaml', accept: ['kubectl apply -f pod.yaml'] },
        { type: 'choice', prompt: 'Тип Service по умолчанию?', options: ['ClusterIP', 'NodePort', 'LoadBalancer'], answer: 0 },
        { type: 'choice', prompt: 'Пароли — это…', options: ['Secret', 'ConfigMap'], answer: 0 },
        { type: 'input', prompt: 'Посмотри логи пода web-1:', answer: 'kubectl logs web-1', accept: ['kubectl logs web-1'] },
        { type: 'input', prompt: 'Опиши под web-1:', answer: 'kubectl describe pod web-1', accept: ['kubectl describe pod web-1', 'kubectl describe po web-1'] },
        { type: 'choice', prompt: 'OOMKilled — это…', options: ['превышен лимит памяти', 'нет образа', 'нет CPU'], answer: 0 },
        { type: 'input', prompt: 'Откати деплоймент web к прошлой версии:', answer: 'kubectl rollout undo deploy/web', accept: ['kubectl rollout undo deploy/web', 'kubectl rollout undo deployment/web'] },
    ],
};
