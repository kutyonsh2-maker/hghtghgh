const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');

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
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    status TEXT DEFAULT 'offline',
    last_seen DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender TEXT NOT NULL,
    receiver TEXT NOT NULL,
    text TEXT NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
});

// API Routes - Auth
app.post('/register', (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }
  
  db.run(
    'INSERT INTO users (username, password) VALUES (?, ?)',
    [username, password],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE')) {
          res.status(400).json({ error: 'Username already exists' });
        } else {
          res.status(500).json({ error: err.message });
        }
      } else {
        res.json({ id: this.lastID, username });
      }
    }
  );
});

app.post('/login', (req, res) => {
  const { username, password } = req.body;
  
  db.get(
    'SELECT * FROM users WHERE username = ? AND password = ?',
    [username, password],
    (err, user) => {
      if (err) {
        res.status(500).json({ error: err.message });
      } else if (!user) {
        res.status(401).json({ error: 'Invalid credentials' });
      } else {
        res.json({ id: user.id, username: user.username });
      }
    }
  );
});

// Get user contacts (users they've messaged)
app.get('/contacts/:username', (req, res) => {
  const { username } = req.params;
  
  db.all(
    `SELECT DISTINCT 
      CASE 
        WHEN sender = ? THEN receiver 
        ELSE sender 
      END as username,
      MAX(timestamp) as last_message
    FROM messages 
    WHERE sender = ? OR receiver = ?
    GROUP BY username
    ORDER BY last_message DESC`,
    [username, username, username],
    (err, rows) => {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        // Get status and last_seen for each contact
        if (!rows || rows.length === 0) {
          res.json([]);
          return;
        }
        
        const contacts = rows.map(row => row.username);
        const placeholders = contacts.map(() => '?').join(',');
        
        db.all(
          `SELECT username, status, last_seen FROM users WHERE username IN (${placeholders})`,
          contacts,
          (err, users) => {
            if (err) {
              res.status(500).json({ error: err.message });
            } else {
              const userMap = {};
              users.forEach(u => {
                userMap[u.username] = { status: u.status, last_seen: u.last_seen };
              });
              
              const result = rows.map(row => ({
                username: row.username,
                last_message: row.last_message,
                status: userMap[row.username]?.status || 'offline',
                last_seen: userMap[row.username]?.last_seen
              }));
              
              res.json(result);
            }
          }
        );
      }
    }
  );
});

// Get messages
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

// Send message
app.post('/messages', (req, res) => {
  const { sender, receiver, text } = req.body;
  
  if (!sender || !receiver || !text) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  console.log('Saving message:', { sender, receiver, text });
  
  db.run(
    'INSERT INTO messages (sender, receiver, text) VALUES (?, ?, ?)',
    [sender, receiver, text],
    function(err) {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ error: err.message });
      } else {
        const message = { 
          id: this.lastID, 
          sender, 
          receiver, 
          text, 
          timestamp: new Date().toISOString() 
        };
        console.log('Message saved:', message);
        res.json(message);
        // Broadcast to all connected clients
        io.emit('new_message', message);
      }
    }
  );
});

// Socket.io Events
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('user_online', (username) => {
    db.run('UPDATE users SET status = ?, last_seen = CURRENT_TIMESTAMP WHERE username = ?', ['online', username]);
    io.emit('user_status', { username, status: 'online', last_seen: new Date().toISOString() });
  });

  socket.on('user_offline', (username) => {
    db.run('UPDATE users SET status = ?, last_seen = CURRENT_TIMESTAMP WHERE username = ?', ['offline', username]);
    io.emit('user_status', { username, status: 'offline', last_seen: new Date().toISOString() });
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = 3001;
server.listen(PORT, () => {
  console.log(`Nikigram server running on http://localhost:${PORT}`);
});
