// Курс Python: 8 уроков от print до файлов и классов.
// Упражнения — чтение кода (без запуска), ответы выбором и вводом.

const PYTHON_LESSONS = [
    {
        id: 1,
        title: 'Первая программа и print',
        goal: 'Запустить понимание вывода: строки, кавычки, print.',
        steps: [
            {
                title: 'Что печатает код',
                theory: '<p><code>print("Hello")</code> выводит текст без кавычек. Кавычки могут быть одинарными или двойными — разницы нет.</p><p>Несколько аргументов разделяются пробелом: <code>print("a", "b")</code> → <code>a b</code>.</p><p>В Python важны отступы, но в однострочной программе их нет.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что выведет: print("Hello, world!")', options: ['Hello, world!', '"Hello, world!"', 'print', 'Ошибка'], answer: 0 },
                    { type: 'choice', prompt: 'Что выведет: print("a", "b")', options: ['ab', 'a b', 'a, b', 'Ошибка'], answer: 1, explain: 'Аргументы print разделяются пробелом.' },
                    { type: 'input', prompt: 'Напиши код, который выводит слово OK (без кавычек в выводе):', answer: 'print("ok")', accept: ['print("ok")', "print('ok')", 'print("OK")', "print('OK')"], explain: 'print("OK")' },
                ],
            },
        ],
    },
    {
        id: 2,
        title: 'Переменные и типы',
        goal: 'Хранить данные: числа, строки, булевы значения.',
        steps: [
            {
                title: 'Присваивание',
                theory: '<p>Переменная создаётся присваиванием: <code>x = 5</code>, <code>name = "Artem"</code>. Регистр важен: <code>Name</code> и <code>name</code> — разные переменные.</p><p>Типы: <b>int</b> (5), <b>float</b> (3.14), <b>str</b> ("text"), <b>bool</b> (True/False).</p><p>Узнать тип: <code>type(x)</code>.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что выведет: x = 5; print(x + 3)', options: ['53', '8', '5 + 3', 'Ошибка'], answer: 1 },
                    { type: 'choice', prompt: 'Что выведет: print(type(3.14))', options: ["<class 'int'>", "<class 'float'>", "<class 'str'>", '3.14'], answer: 1 },
                    { type: 'input', prompt: 'Создай переменную name со значением "srv-lab":', answer: 'name = "srv-lab"', accept: ['name = "srv-lab"', "name = 'srv-lab'"] },
                ],
            },
            {
                title: 'Строки и f-строки',
                theory: '<p>Склеивание строк: <code>"a" + "b"</code> → <code>ab</code>. Повтор: <code>"ab" * 2</code> → <code>abab</code>.</p><p>f-строки вставляют переменные: <code>f"user {name}"</code>. Это самый читаемый способ форматирования.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что выведет: name = "Artem"; print(f"Hi, {name}")', options: ['Hi, {name}', 'Hi, Artem', 'Hi, name', 'Ошибка'], answer: 1 },
                    { type: 'choice', prompt: 'Что выведет: print("ab" * 3)', options: ['ababab', 'ab3', 'ab ab ab', 'Ошибка'], answer: 0 },
                ],
            },
        ],
    },
    {
        id: 3,
        title: 'Условия if / elif / else',
        goal: 'Ветвить логику программы.',
        steps: [
            {
                title: 'Синтаксис и сравнения',
                theory: '<p><code>if x &gt; 5:</code> — двоеточие обязательно, тело — с отступом (4 пробела).</p><p>Сравнения: <code>==</code> (равно), <code>!=</code> (не равно), <code>&gt;</code>, <code>&lt;</code>, <code>&gt;=</code>, <code>&lt;=</code>.</p><p><code>else</code> — иначе; <code>elif</code> — иначе если. Логика: <code>and</code>, <code>or</code>, <code>not</code>.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что выведет?\nx = 10\nif x > 5:\n    print("big")\nelse:\n    print("small")', options: ['big', 'small', 'ничего', 'Ошибка'], answer: 0 },
                    { type: 'choice', prompt: 'Что выведет?\nx = 3\nif x > 5:\n    print("big")\nelif x > 2:\n    print("mid")\nelse:\n    print("small")', options: ['big', 'mid', 'small', 'Ошибка'], answer: 1 },
                    { type: 'input', prompt: 'Допиши условие: проверить, что x равно 0 → if x ___ 0:', answer: '==', explain: 'Сравнение — ==, не =.' },
                ],
            },
        ],
    },
    {
        id: 4,
        title: 'Списки и циклы',
        goal: 'Обходить коллекции: for, списки, len.',
        steps: [
            {
                title: 'Списки',
                theory: '<p>Список: <code>servers = ["web", "db", "cache"]</code>. Элементы индексируются с нуля: <code>servers[0]</code> → "web".</p><p><code>len(servers)</code> — длина. Добавить: <code>servers.append("proxy")</code>. Срез: <code>servers[1:3]</code>.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что выведет?\nservers = ["web", "db"]\nprint(servers[1])', options: ['web', 'db', '1', 'Ошибка'], answer: 1, explain: 'Индекс 1 — второй элемент.' },
                    { type: 'choice', prompt: 'Что выведет: print(len(["a", "b", "c"]))', options: ['2', '3', 'abc', 'Ошибка'], answer: 1 },
                ],
            },
            {
                title: 'Цикл for',
                theory: '<p><code>for s in servers:</code> проходит по всем элементам. Тело — с отступом.</p><p><code>range(3)</code> даёт 0, 1, 2. <code>range(1, 4)</code> даёт 1, 2, 3.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что выведет?\nfor i in range(3):\n    print(i)', options: ['1 2 3', '0 1 2', '0 1 2 3', '3'], answer: 1, explain: 'range(3) — от 0 до 2.' },
                    { type: 'input', prompt: 'Напиши цикл, который печатает каждый сервер из списка servers:', answer: 'for s in servers: print(s)', accept: ['for s in servers: print(s)', 'for s in servers:\n    print(s)'], explain: 'for <переменная> in <список>:' },
                ],
            },
        ],
    },
    {
        id: 5,
        title: 'Словари',
        goal: 'Хранить пары «ключ: значение» — конфиги и метрики.',
        steps: [
            {
                title: 'dict',
                theory: '<p><code>cfg = {"host": "localhost", "port": 8080}</code>. Доступ: <code>cfg["port"]</code> → 8080.</p><p>Методы: <code>cfg.get("port")</code> (не падает, если ключа нет), <code>cfg.keys()</code>, <code>cfg.values()</code>.</p><p>Добавить/изменить: <code>cfg["debug"] = True</code>.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что выведет?\ncfg = {"port": 8080}\nprint(cfg["port"])', options: ['port', '8080', 'cfg', 'Ошибка'], answer: 1 },
                    { type: 'choice', prompt: 'Что вернёт cfg.get("missing") для {"port": 8080}?', options: ['Ошибку', 'None', '0', 'missing'], answer: 1, explain: 'get без значения по умолчанию возвращает None.' },
                ],
            },
        ],
    },
    {
        id: 6,
        title: 'Функции',
        goal: 'Выносить логику в переиспользуемые блоки.',
        steps: [
            {
                title: 'def и return',
                theory: '<p><code>def greet(name):</code> — объявление. Тело — с отступом. <code>return</code> возвращает результат.</p><p>Без return функция вернёт <b>None</b>. Параметры по умолчанию: <code>def f(x, y=10)</code>.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что выведет?\ndef add(a, b):\n    return a + b\n\nprint(add(2, 3))', options: ['23', '5', 'a + b', 'Ошибка'], answer: 1 },
                    { type: 'choice', prompt: 'Что вернёт функция без return?', options: ['0', 'None', 'Ошибку', 'False'], answer: 1 },
                    { type: 'input', prompt: 'Допиши объявление функции с параметром name:', answer: 'def greet(name):', accept: ['def greet(name):'], explain: 'def имя(параметр):' },
                ],
            },
        ],
    },
    {
        id: 7,
        title: 'Работа с файлами и исключения',
        goal: 'Читать конфиги и не падать на ошибках.',
        steps: [
            {
                title: 'with open',
                theory: '<p><code>with open("file.txt") as f:</code> — открыть файл и гарантированно закрыть его. Чтение: <code>f.read()</code> (весь текст), <code>f.readlines()</code> (список строк).</p><p>Запись: <code>with open("f.txt", "w") as f: f.write("text")</code>.</p><p>Ошибки ловят: <code>try: ... except FileNotFoundError: ...</code>.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Какой режим открывает файл для записи?', options: ['"r"', '"w"', '"a"', '"x"'], answer: 1, explain: '"w" — write (перезапись), "a" — append.' },
                    { type: 'choice', prompt: 'Что вернёт f.read()?', options: ['Список строк', 'Всю строку файла', 'Число строк', 'Ошибку'], answer: 1 },
                    { type: 'input', prompt: 'Открой файл config.txt для чтения через with:', answer: 'with open("config.txt") as f:', accept: ['with open("config.txt") as f:', "with open('config.txt') as f:"] },
                ],
            },
        ],
    },
    {
        id: 8,
        title: 'Модули и стандартная библиотека',
        goal: 'Пользоваться готовым: os, sys, json, subprocess.',
        steps: [
            {
                title: 'Импорт и полезные модули',
                theory: '<p><code>import os</code> → <code>os.getcwd()</code>, <code>os.environ</code> (переменные окружения).</p><p><code>import json</code> → <code>json.loads(text)</code>, <code>json.dumps(obj)</code>.</p><p><code>import subprocess</code> → <code>subprocess.run(["ls", "-l"])</code> — запуск внешних команд.</p>',
                exercises: [
                    { type: 'choice', prompt: 'Что делает os.environ?', options: ['Даёт доступ к переменным окружения', 'Открывает файлы', 'Запускает команды', 'Печатает текст'], answer: 0 },
                    { type: 'choice', prompt: 'Что вернёт json.loads(\'{"a": 1}\')?', options: ['Строку', 'Словарь {"a": 1}', 'Число 1', 'Ошибку'], answer: 1 },
                    { type: 'input', prompt: 'Импортируй модуль json:', answer: 'import json' },
                ],
            },
        ],
    },
];

const PYTHON_EXAM = {
    title: 'Экзамен по Python: чтение кода, типы, циклы, функции',
    intro: 'Четыре секции. Код не запускается — проверяется понимание синтаксиса и результата.',
    passScore: 60,
    sections: [
        {
            id: 'basics',
            title: 'Секция 1. Основы и вывод',
            instructions: 'Что выведет код?',
            questions: [
                { type: 'choice', prompt: 'print("a", "b")', options: ['ab', 'a b', 'a, b', 'Ошибка'], answer: 1 },
                { type: 'choice', prompt: 'x = 7; print(x * 2)', options: ['77', '14', 'x * 2', 'Ошибка'], answer: 1 },
                { type: 'choice', prompt: 'print("ab" * 2)', options: ['abab', 'ab2', 'aabb', 'Ошибка'], answer: 0 },
            ],
        },
        {
            id: 'types',
            title: 'Секция 2. Типы и структуры',
            instructions: 'Списки, словари, строки.',
            questions: [
                { type: 'choice', prompt: 'print(len({"a": 1, "b": 2}))', options: ['1', '2', '3', 'Ошибка'], answer: 1 },
                { type: 'choice', prompt: 'Что вернёт cfg.get("x") для {}?', options: ['None', 'Ошибку', '0', '""'], answer: 0 },
                { type: 'choice', prompt: 'servers = ["web", "db"]; print(servers[0])', options: ['web', 'db', '1', 'Ошибка'], answer: 0 },
                { type: 'input', prompt: 'Создай список из двух строк: "web" и "db":', answer: '["web", "db"]', accept: ['["web", "db"]', "['web', 'db']"] },
            ],
        },
        {
            id: 'control',
            title: 'Секция 3. Условия и циклы',
            instructions: 'Что выведет код?',
            questions: [
                { type: 'choice', prompt: 'for i in range(2):\n    print(i)', options: ['1 2', '0 1', '0 1 2', '2'], answer: 1 },
                { type: 'choice', prompt: 'x = 4\nif x > 5: print("A")\nelif x > 3: print("B")\nelse: print("C")', options: ['A', 'B', 'C', 'Ошибка'], answer: 1 },
                { type: 'choice', prompt: 'Сколько раз выполнится тело цикла: for s in ["a", "b", "c"]:', options: ['1', '2', '3', '0'], answer: 2 },
            ],
        },
        {
            id: 'functions',
            title: 'Секция 4. Функции и файлы',
            instructions: 'Возврат значений, открытие файлов.',
            questions: [
                { type: 'choice', prompt: 'def f():\n    print("hi")\n\nprint(f())', options: ['hi', 'hi и None', 'None', 'Ошибка'], answer: 1, explain: 'Сначала печатается hi, затем печатается None (f вернула None).' },
                { type: 'input', prompt: 'Режим open для перезаписи файла (одна буква в кавычках):', answer: '"w"', accept: ['"w"', "'w'"] },
                { type: 'choice', prompt: 'Что гарантирует конструкция with open(...) as f?', options: ['Закрытие файла после блока', 'Ускорение чтения', 'Шифрование', 'Создание файла'], answer: 0 },
            ],
        },
    ],
};

// Входное тестирование по Python: 12 заданий от print до функций.
const PYTHON_PLACEMENT = {
    title: 'Входное тестирование по Python',
    intro: '12 заданий: вывод, типы, условия, списки, словари, функции. Определим стартовый урок.',
    levels: [
        { min: 0, name: 'С нуля', startLesson: 1, comment: 'Начинаем с print — за 8 уроков дойдёшь до файлов и модулей.' },
        { min: 35, name: 'База есть', startLesson: 3, comment: 'Основы знакомы — переходи к условиям и циклам, они откроют остальное.' },
        { min: 65, name: 'Уверенный уровень', startLesson: 6, comment: 'Хорошая база: закрепи словари и функции, потом файлы.' },
        { min: 90, name: 'Продвинутый', startLesson: 8, comment: 'Сильный уровень: сразу модули и работа с файлами — и переходи к практике в терминале.' },
    ],
    questions: [
        { type: 'choice', prompt: 'Что выведет print("a", "b")?', options: ['a b', 'ab', 'a, b'], answer: 0 },
        { type: 'input', prompt: 'Выведи слово OK:', answer: 'print("ok")', accept: ['print("ok")', "print('ok')", 'print("OK")', "print('OK')"] },
        { type: 'input', prompt: 'x = 5. Чему равно x + 3? (число)', answer: '8' },
        { type: 'choice', prompt: 'Какой тип у значения 3.14?', options: ['float', 'int', 'str'], answer: 0 },
        { type: 'input', prompt: 'Импортируй модуль json:', answer: 'import json', accept: ['import json'] },
        { type: 'input', prompt: 'Функция диапазона от 0 до 4 в цикле for i in ___(4): — введи имя функции:', answer: 'range' },
        { type: 'choice', prompt: 'servers = ["web", "db"]. Что вернёт servers[1]?', options: ['"db"', '"web"', '1'], answer: 0 },
        { type: 'input', prompt: 'Функция длины списка: ___(servers)', answer: 'len' },
        { type: 'choice', prompt: 'Что вернёт {"a": 1}.get("b")?', options: ['None', 'Ошибку', '0'], answer: 0 },
        { type: 'input', prompt: 'Объяви функцию greet с параметром name (полная строка):', answer: 'def greet(name):', accept: ['def greet(name):'] },
        { type: 'choice', prompt: 'Что вернёт функция без return?', options: ['None', '0', 'Ошибку'], answer: 0 },
        { type: 'choice', prompt: 'Какой режим open перезаписывает файл?', options: ['"w"', '"r"', '"a"'], answer: 0 },
    ],
};
