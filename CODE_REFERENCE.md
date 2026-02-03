# 📝 Справочник кода Nikigram

## 1. server.js - Node.js + Express сервер

```javascript
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// SQLite Database
const db = new sqlite3.Database('./nikigram.db', (err) => {
  if (err) console.error(err.message);
  else console.log('Connected to SQLite database');
});

// Create tables
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    status TEXT DEFAULT 'offline'
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender TEXT NOT NULL,
    receiver TEXT NOT NULL,
    text TEXT NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Insert default contacts if empty
  db.get('SELECT COUNT(*) as count FROM contacts', (err, row) => {
    if (row.count === 0) {
      db.run("INSERT INTO contacts (name) VALUES ('Alice')");
      db.run("INSERT INTO contacts (name) VALUES ('Bob')");
      db.run("INSERT INTO contacts (name) VALUES ('Charlie')");
    }
  });
});

// API Routes
app.get('/messages', (req, res) => {
  const { sender, receiver } = req.query;
  db.all(
    `SELECT * FROM messages 
     WHERE (sender = ? AND receiver = ?) OR (sender = ? AND receiver = ?)
     ORDER BY timestamp ASC`,
    [sender, receiver, receiver, sender],
    (err, rows) => {
      if (err) res.status(500).json({ error: err.message });
      else res.json(rows);
    }
  );
});

app.post('/messages', (req, res) => {
  const { sender, receiver, text } = req.body;
  db.run(
    'INSERT INTO messages (sender, receiver, text) VALUES (?, ?, ?)',
    [sender, receiver, text],
    function(err) {
      if (err) res.status(500).json({ error: err.message });
      else {
        const message = { id: this.lastID, sender, receiver, text, timestamp: new Date() };
        res.json(message);
        io.emit('new_message', message);
      }
    }
  );
});

app.get('/contacts', (req, res) => {
  db.all('SELECT * FROM contacts', (err, rows) => {
    if (err) res.status(500).json({ error: err.message });
    else res.json(rows);
  });
});

// Socket.io Events
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('user_online', (username) => {
    db.run('UPDATE contacts SET status = ? WHERE name = ?', ['online', username]);
    io.emit('user_status', { username, status: 'online' });
  });

  socket.on('send_message', (data) => {
    db.run(
      'INSERT INTO messages (sender, receiver, text) VALUES (?, ?, ?)',
      [data.sender, data.receiver, data.text],
      function(err) {
        if (!err) {
          const message = { 
            id: this.lastID, 
            sender: data.sender, 
            receiver: data.receiver, 
            text: data.text, 
            timestamp: new Date().toISOString() 
          };
          io.emit('new_message', message);
        }
      }
    );
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Nikigram server running on http://localhost:${PORT}`);
});
```

---

## 2. public/index.html - HTML интерфейс

```html
<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Nikigram - Messenger</title>
  <link rel="icon" type="image/png" href="icon.png">
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="container">
    <!-- Left Sidebar - Contacts -->
    <div class="sidebar">
      <div class="sidebar-header">
        <h1>Nikigram</h1>
        <div class="user-status">
          <input type="text" id="username" placeholder="Ваше имя" maxlength="20">
          <button id="connectBtn">Подключиться</button>
        </div>
      </div>
      <div class="contacts-list" id="contactsList"></div>
    </div>

    <!-- Right Chat Area -->
    <div class="chat-area">
      <div class="chat-header">
        <h2 id="chatTitle">Выберите контакт</h2>
        <span id="contactStatus" class="status-indicator"></span>
      </div>

      <div class="messages-container" id="messagesContainer"></div>

      <div class="message-input-area">
        <input 
          type="text" 
          id="messageInput" 
          placeholder="Введите сообщение..." 
          disabled
        >
        <button id="sendBtn" disabled>Отправить</button>
      </div>
    </div>
  </div>

  <script src="https://cdn.socket.io/4.5.4/socket.io.min.js"></script>
  <script src="script.js"></script>
</body>
</html>
```

---

## 3. public/style.css - Стили (темная тема)

Файл содержит полные стили для темной темы в стиле Telegram с:
- Левой колонкой контактов
- Правым полем чата
- Пузырями сообщений
- Адаптивным дизайном
- Плавными анимациями

---

## 4. public/script.js - JavaScript логика

Файл содержит:
- Подключение к Socket.io
- Загрузку контактов
- Отправку/получение сообщений
- Real-time обновления
- Управление UI

---

## 📊 API Endpoints

### GET /messages
Получить историю сообщений между двумя пользователями
```
GET /messages?sender=Alice&receiver=Bob
```

### POST /messages
Отправить новое сообщение
```
POST /messages
Content-Type: application/json

{
  "sender": "Alice",
  "receiver": "Bob",
  "text": "Hello!"
}
```

### GET /contacts
Получить список всех контактов
```
GET /contacts
```

---

## 🔌 Socket.io Events

### user_online
Отправить при подключении пользователя
```javascript
socket.emit('user_online', 'Alice');
```

### send_message
Отправить сообщение через Socket.io
```javascript
socket.emit('send_message', {
  sender: 'Alice',
  receiver: 'Bob',
  text: 'Hello!'
});
```

### new_message (слушать)
Получить новое сообщение
```javascript
socket.on('new_message', (message) => {
  console.log(message);
});
```

### user_status (слушать)
Получить обновление статуса пользователя
```javascript
socket.on('user_status', (data) => {
  console.log(data.username, data.status);
});
```

---

## 🗄️ SQLite Schema

### Таблица contacts
```sql
CREATE TABLE contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  status TEXT DEFAULT 'offline'
);
```

### Таблица messages
```sql
CREATE TABLE messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sender TEXT NOT NULL,
  receiver TEXT NOT NULL,
  text TEXT NOT NULL,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

---

## 📦 Зависимости

```json
{
  "dependencies": {
    "express": "^4.x.x",
    "socket.io": "^4.x.x",
    "sqlite3": "^5.x.x",
    "cors": "^2.x.x"
  }
}
```

---

## 🚀 Команды

```bash
# Установка
npm install

# Запуск
npm start

# Или напрямую
node server.js
```

---

**Все файлы готовы к использованию! 🎉**
