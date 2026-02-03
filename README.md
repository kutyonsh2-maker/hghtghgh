# Nikigram - Messenger

Мессенджер в стиле Telegram с поддержкой real-time сообщений через Socket.io.

## Установка и запуск

### 1. Установка зависимостей
```bash
npm install
```

### 2. Запуск сервера
```bash
npm start
```

Сервер запустится на `http://localhost:3000`

## Структура проекта

```
nikigram/
├── server.js           # Node.js + Express сервер
├── public/
│   ├── index.html      # HTML интерфейс
│   ├── style.css       # Стили (темная тема Telegram)
│   ├── script.js       # JavaScript логика
│   └── icon.png        # Иконка приложения
├── nikigram.db         # SQLite база данных (создается автоматически)
└── package.json        # Зависимости проекта
```

## Функциональность

✅ **Backend (Node.js + Express)**
- SQLite база данных для сообщений и контактов
- REST API для получения и отправки сообщений
- Socket.io для real-time передачи сообщений
- Отслеживание статуса пользователей (online/offline)

✅ **Frontend (HTML + CSS + JS)**
- Темная тема в стиле Telegram
- Левая колонка с контактами
- Правое поле чата с "пузырями" сообщений
- История сообщений загружается при открытии чата
- Real-time обновление сообщений через Socket.io

## Использование

1. Откройте браузер и перейдите на `http://localhost:3000`
2. Введите ваше имя и нажмите "Подключиться"
3. Выберите контакт из списка слева
4. Начните писать сообщения в поле ввода
5. Сообщения будут сохраняться в БД и отправляться в real-time

## API Endpoints

- `GET /messages?sender=name&receiver=name` - Получить историю сообщений
- `POST /messages` - Отправить новое сообщение
- `GET /contacts` - Получить список контактов

## Технологии

- **Backend**: Node.js, Express, Socket.io, SQLite3
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Database**: SQLite3
- **Real-time**: Socket.io

## Примечания

- База данных создается автоматически при первом запуске
- По умолчанию добавлены контакты: Alice, Bob, Charlie
- Все сообщения сохраняются в SQLite базе данных
- Поддерживается real-time синхронизация между вкладками браузера
