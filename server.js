import express from 'express';
import session from 'express-session';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3456;

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: process.env.SESSION_SECRET || 'chow-sang-sang-2026-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true
  }
}));

// Data file
const DATA_FILE = path.join(__dirname, 'data.json');

// Password - set via env var on Render, fallback to default
const ACCESS_PASSWORD = process.env.ACCESS_PASSWORD || 'css2026';

// Auth middleware
function requireAuth(req, res, next) {
  if (req.session && req.session.authenticated) return next();
  if (req.path.startsWith('/api/')) return res.status(401).json({ error: 'Not authenticated' });
  res.redirect('/login.html');
}

// === Routes ===

// Login page
app.get('/login.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// Login API
app.post('/api/login', (req, res) => {
  const { password } = req.body;
  if (password === ACCESS_PASSWORD) {
    req.session.authenticated = true;
    res.json({ success: true });
  } else {
    res.status(401).json({ error: '密码错误' });
  }
});

// Check auth status
app.get('/api/auth-check', (req, res) => {
  res.json({ authenticated: !!(req.session && req.session.authenticated) });
});

// Logout
app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

// Protect main app
app.get('/', (req, res) => {
  if (!(req.session && req.session.authenticated)) return res.redirect('/login.html');
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// === Data API ===

// Get all data
app.get('/api/data', requireAuth, (req, res) => {
  try {
    const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
    res.json(data);
  } catch(e) {
    res.status(500).json({ error: 'Failed to read data' });
  }
});

// Save all data
app.post('/api/data', requireAuth, (req, res) => {
  try {
    const data = req.body;
    if (!data.updates || !data.projects) {
      return res.status(400).json({ error: 'Invalid data format' });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    res.json({ success: true, timestamp: Date.now() });
  } catch(e) {
    res.status(500).json({ error: 'Failed to save data' });
  }
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n========================================`);
  console.log(`  周生生项目进度看板服务已启动`);
  console.log(`  访问地址: http://localhost:${PORT}`);
  console.log(`  登录密码: ${ACCESS_PASSWORD}`);
  console.log(`========================================\n`);
});
