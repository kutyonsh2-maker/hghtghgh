# Быстрый старт Nikigram EXE

## Вариант 1: Запуск Electron приложения (разработка)

### Шаг 1: Откройте два терминала

**Терминал 1 - Запуск сервера:**
```bash
cd nikigram
npm start
```

Должно вывести:
```
Nikigram server running on http://localhost:3001
Connected to SQLite database
```

**Терминал 2 - Запуск Electron:**
```bash
cd nikigram
npm run electron
```

Откроется окно приложения Nikigram!

---

## Вариант 2: Сборка EXE (для распространения)

### Шаг 1: Откройте терминал

```bash
cd nikigram
npm run build
```

### Шаг 2: Дождитесь завершения

Процесс займет 2-5 минут. В папке `dist` появятся:
- `Nikigram Setup 1.0.0.exe` - установщик
- `Nikigram 1.0.0.exe` - портативная версия

### Шаг 3: Распространяйте!

Отправьте EXE файл пользователям. Они смогут:
- Установить приложение (Setup версия)
- Или запустить напрямую (Portable версия)

---

## Структура проекта

```
nikigram/
├── main.js                    ← Electron главный файл
├── server.js                  ← Express сервер
├── public/
│   ├── index.html
│   ├── style.css
│   ├── script.js
│   └── icon.png
├── dist/                      ← EXE файлы (после сборки)
├── package.json
├── build.bat                  ← Быстрая сборка
└── run-electron.bat           ← Быстрый запуск
```

---

## Что происходит при запуске EXE

1. Electron открывает окно приложения
2. Express сервер запускается на фоне (порт 3001)
3. SQLite база данных создается автоматически
4. Приложение готово к использованию

---

## Требования

- Node.js 14+ (https://nodejs.org/)
- npm (идет с Node.js)

---

## Готово! 🚀

Ваше приложение Nikigram готово к использованию и распространению!
