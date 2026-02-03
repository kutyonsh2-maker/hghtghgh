const socket = io();

let currentUser = '';
let selectedContact = null;
let contacts = [];

// DOM Elements - Auth
const loginScreen = document.getElementById('loginScreen');
const registerScreen = document.getElementById('registerScreen');
const chatScreen = document.getElementById('chatScreen');

// Login elements
const loginUsername = document.getElementById('loginUsername');
const loginPassword = document.getElementById('loginPassword');
const loginBtn = document.getElementById('loginBtn');
const loginError = document.getElementById('loginError');
const toRegisterBtn = document.getElementById('toRegisterBtn');

// Register elements
const registerUsername = document.getElementById('registerUsername');
const registerPassword = document.getElementById('registerPassword');
const registerPasswordConfirm = document.getElementById('registerPasswordConfirm');
const registerBtn = document.getElementById('registerBtn');
const registerError = document.getElementById('registerError');
const toLoginBtn = document.getElementById('toLoginBtn');

// Chat elements
const currentUsername = document.getElementById('currentUsername');
const logoutBtn = document.getElementById('logoutBtn');
const contactsList = document.getElementById('contactsList');
const messagesContainer = document.getElementById('messagesContainer');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const chatTitle = document.getElementById('chatTitle');
const contactStatus = document.getElementById('contactStatus');
const newContactInput = document.getElementById('newContactInput');
const addContactBtn = document.getElementById('addContactBtn');

// Screen switching
function showLoginScreen() {
  loginScreen.style.display = 'flex';
  registerScreen.style.display = 'none';
  chatScreen.style.display = 'none';
  loginUsername.value = '';
  loginPassword.value = '';
  loginError.textContent = '';
  loginUsername.focus();
}

function showRegisterScreen() {
  loginScreen.style.display = 'none';
  registerScreen.style.display = 'flex';
  chatScreen.style.display = 'none';
  registerUsername.value = '';
  registerPassword.value = '';
  registerPasswordConfirm.value = '';
  registerError.textContent = '';
  registerUsername.focus();
}

function showChatScreen() {
  loginScreen.style.display = 'none';
  registerScreen.style.display = 'none';
  chatScreen.style.display = 'block';
  currentUsername.textContent = currentUser;
  // Сохраняем сессию в sessionStorage (отдельно для каждой вкладки)
  sessionStorage.setItem('nikigram_user', currentUser);
  loadContacts();
  
  // Обновляем статусы контактов каждые 5 секунд
  if (!window.statusRefreshInterval) {
    window.statusRefreshInterval = setInterval(refreshContactsStatus, 5000);
  }
}

// Auth Functions
async function login() {
  const username = loginUsername.value.trim();
  const password = loginPassword.value.trim();
  
  if (!username || !password) {
    showLoginError('Заполните все поля');
    return;
  }
  
  try {
    const response = await fetch('/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    
    if (response.ok) {
      const user = await response.json();
      currentUser = user.username;
      socket.emit('user_online', currentUser);
      showChatScreen();
    } else {
      const error = await response.json();
      showLoginError(error.error || 'Неверные учетные данные');
    }
  } catch (error) {
    showLoginError('Ошибка подключения');
    console.error(error);
  }
}

async function register() {
  const username = registerUsername.value.trim();
  const password = registerPassword.value.trim();
  const passwordConfirm = registerPasswordConfirm.value.trim();
  
  if (!username || !password || !passwordConfirm) {
    showRegisterError('Заполните все поля');
    return;
  }
  
  if (password.length < 3) {
    showRegisterError('Пароль должен быть минимум 3 символа');
    return;
  }
  
  if (password !== passwordConfirm) {
    showRegisterError('Пароли не совпадают');
    return;
  }
  
  try {
    const response = await fetch('/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    
    if (response.ok) {
      showRegisterError('');
      registerUsername.value = '';
      registerPassword.value = '';
      registerPasswordConfirm.value = '';
      showRegisterError('Регистрация успешна! Переходим на вход...');
      registerError.style.color = '#31a24c';
      setTimeout(() => {
        showLoginScreen();
      }, 1500);
    } else {
      const error = await response.json();
      showRegisterError(error.error || 'Ошибка регистрации');
    }
  } catch (error) {
    showRegisterError('Ошибка подключения');
    console.error(error);
  }
}

function showLoginError(message) {
  loginError.textContent = message;
  loginError.style.color = '#ff4757';
}

function showRegisterError(message) {
  registerError.textContent = message;
  registerError.style.color = '#ff4757';
}

function logout() {
  socket.emit('user_offline', currentUser);
  currentUser = '';
  selectedContact = null;
  contacts = [];
  messagesContainer.innerHTML = '';
  contactsList.innerHTML = '';
  // Удаляем сессию из sessionStorage
  sessionStorage.removeItem('nikigram_user');
  showLoginScreen();
}

// Load contacts
async function loadContacts() {
  if (!currentUser) return;
  
  try {
    const response = await fetch(`/contacts/${currentUser}`);
    if (!response.ok) {
      console.error('Error loading contacts:', response.status);
      return;
    }
    contacts = await response.json();
    renderContacts();
  } catch (error) {
    console.error('Error loading contacts:', error);
  }
}

// Refresh contacts status
async function refreshContactsStatus() {
  if (!currentUser) return;
  
  try {
    const response = await fetch(`/contacts/${currentUser}`);
    if (!response.ok) return;
    
    const updatedContacts = await response.json();
    
    // Обновляем статусы существующих контактов
    updatedContacts.forEach(updated => {
      const existing = contacts.find(c => c.username === updated.username);
      if (existing) {
        existing.status = updated.status;
        existing.last_seen = updated.last_seen;
      }
    });
    
    renderContacts();
  } catch (error) {
    console.error('Error refreshing contacts:', error);
  }
}

// Render contacts
function renderContacts() {
  contactsList.innerHTML = '';
  
  if (contacts.length === 0) {
    contactsList.innerHTML = '<div style="padding: 16px; color: #6a7a9a; text-align: center; font-size: 12px;">Нет контактов. Добавьте контакт выше.</div>';
    return;
  }
  
  contacts.forEach((contact, index) => {
    const contactEl = document.createElement('div');
    contactEl.className = `contact-item ${selectedContact === contact.username ? 'active' : ''}`;
    contactEl.style.animationDelay = `${index * 0.05}s`;
    
    const isOnline = contact.status === 'online';
    const statusText = isOnline ? 'В сети' : formatLastSeen(contact.last_seen);
    
    contactEl.innerHTML = `
      <div class="contact-avatar">${contact.username.charAt(0).toUpperCase()}</div>
      <div class="contact-info">
        <div class="contact-name">${contact.username}</div>
        <div class="contact-status">${statusText}</div>
      </div>
      <div class="status-dot ${isOnline ? 'online' : ''}"></div>
    `;
    
    contactEl.addEventListener('click', () => selectContact(contact.username));
    contactsList.appendChild(contactEl);
  });
}

// Format last seen time
function formatLastSeen(lastSeen) {
  if (!lastSeen) return 'Не в сети';
  
  const date = new Date(lastSeen);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  
  if (diffMins < 1) return 'Только что';
  if (diffMins < 60) return `${diffMins} мин назад`;
  if (diffHours < 24) return `${diffHours} ч назад`;
  if (diffDays < 7) return `${diffDays} дн назад`;
  
  return date.toLocaleDateString('ru-RU');
}

// Select contact
async function selectContact(contactName) {
  selectedContact = contactName;
  chatTitle.textContent = contactName;
  
  // Update active state
  document.querySelectorAll('.contact-item').forEach(el => {
    el.classList.remove('active');
  });
  event.target.closest('.contact-item').classList.add('active');
  
  // Update contact status
  contactStatus.className = 'status-indicator';
  
  // Enable message input
  messageInput.disabled = false;
  sendBtn.disabled = false;
  messageInput.focus();
  
  // Load messages
  await loadMessages();
}

// Load messages
async function loadMessages() {
  if (!currentUser || !selectedContact) return;
  
  try {
    const response = await fetch(`/messages?sender=${currentUser}&receiver=${selectedContact}`);
    const messages = await response.json();
    renderMessages(messages);
  } catch (error) {
    console.error('Error loading messages:', error);
  }
}

// Render messages
function renderMessages(messages) {
  messagesContainer.innerHTML = '';
  
  if (messages.length === 0) {
    messagesContainer.innerHTML = '<div class="empty-state">Нет сообщений. Начните разговор!</div>';
    return;
  }
  
  messages.forEach((msg, index) => {
    const messageEl = document.createElement('div');
    const isSent = msg.sender === currentUser;
    messageEl.className = `message ${isSent ? 'sent' : 'received'}`;
    
    const time = new Date(msg.timestamp).toLocaleTimeString('ru-RU', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
    
    messageEl.innerHTML = `
      <div>
        <div class="message-bubble">${escapeHtml(msg.text)}</div>
        <div class="message-time">${time}</div>
      </div>
    `;
    
    messageEl.style.animationDelay = `${index * 0.05}s`;
    messagesContainer.appendChild(messageEl);
  });
  
  setTimeout(() => {
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }, 100);
}

// Send message
async function sendMessage() {
  const text = messageInput.value.trim();
  
  if (!text || !currentUser || !selectedContact) {
    console.log('Cannot send: text=' + text + ', user=' + currentUser + ', contact=' + selectedContact);
    return;
  }
  
  console.log('Sending message:', { sender: currentUser, receiver: selectedContact, text });
  
  try {
    const response = await fetch('/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sender: currentUser,
        receiver: selectedContact,
        text: text
      })
    });
    
    if (response.ok) {
      const result = await response.json();
      console.log('Message sent:', result);
      messageInput.value = '';
      messageInput.focus();
      await loadMessages();
    } else {
      const error = await response.json();
      console.error('Error response:', error);
    }
  } catch (error) {
    console.error('Error sending message:', error);
  }
}

// Add contact
async function addContact() {
  const contactName = newContactInput.value.trim();
  
  if (!contactName) {
    alert('Введите имя контакта');
    return;
  }
  
  if (contactName === currentUser) {
    alert('Нельзя добавить самого себя');
    return;
  }
  
  // Check if contact already exists
  if (contacts.some(c => c.username === contactName)) {
    alert('Этот контакт уже добавлен');
    return;
  }
  
  // Add contact by selecting it
  newContactInput.value = '';
  selectedContact = contactName;
  chatTitle.textContent = contactName;
  messageInput.disabled = false;
  sendBtn.disabled = false;
  messageInput.focus();
  messagesContainer.innerHTML = '<div class="empty-state">Начните разговор с новым контактом!</div>';
  
  // Add to contacts list
  contacts.push({ username: contactName, last_message: null });
  renderContacts();
  
  // Select the new contact
  document.querySelectorAll('.contact-item').forEach(el => {
    el.classList.remove('active');
  });
  document.querySelector('.contact-item:last-child').classList.add('active');
}

// Socket events
socket.on('new_message', (message) => {
  console.log('New message received:', message);
  
  // Если это сообщение для текущего чата, обновляем
  if (selectedContact && 
      ((message.sender === currentUser && message.receiver === selectedContact) ||
       (message.receiver === currentUser && message.sender === selectedContact))) {
    loadMessages();
  }
  
  // Если это входящее сообщение от нового контакта, добавляем его
  if (message.receiver === currentUser && !contacts.some(c => c.username === message.sender)) {
    contacts.push({ 
      username: message.sender, 
      last_message: message.timestamp,
      status: 'online',
      last_seen: new Date().toISOString()
    });
    renderContacts();
  }
});

socket.on('user_status', (data) => {
  console.log('User status changed:', data);
  
  // Обновляем статус контакта в списке
  const contact = contacts.find(c => c.username === data.username);
  if (contact) {
    contact.status = data.status;
    contact.last_seen = data.last_seen;
    renderContacts();
  }
  
  // Обновляем индикатор если это текущий контакт
  if (selectedContact === data.username) {
    contactStatus.className = `status-indicator ${data.status === 'online' ? 'online' : ''}`;
  }
});

// Event listeners - Auth
loginBtn.addEventListener('click', login);
registerBtn.addEventListener('click', register);
toRegisterBtn.addEventListener('click', showRegisterScreen);
toLoginBtn.addEventListener('click', showLoginScreen);

loginUsername.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') loginPassword.focus();
});
loginPassword.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') login();
});

registerUsername.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') registerPassword.focus();
});
registerPassword.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') registerPasswordConfirm.focus();
});
registerPasswordConfirm.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') register();
});

// Event listeners - Chat
logoutBtn.addEventListener('click', logout);
sendBtn.addEventListener('click', sendMessage);
messageInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});
addContactBtn.addEventListener('click', addContact);
newContactInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') addContact();
});

// Utility function
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Handle page unload
window.addEventListener('beforeunload', () => {
  if (currentUser) {
    socket.emit('user_offline', currentUser);
  }
});

// Check for saved session on load
socket.on('connect', () => {
  console.log('Socket connected');
  const savedUser = sessionStorage.getItem('nikigram_user');
  if (savedUser) {
    console.log('Restoring session for:', savedUser);
    currentUser = savedUser;
    socket.emit('user_online', currentUser);
    showChatScreen();
    
    // Обновляем статусы контактов каждые 5 секунд
    setInterval(refreshContactsStatus, 5000);
  } else {
    showLoginScreen();
  }
});
