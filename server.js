// ===== Imports =====
const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const SECRET_KEY = process.env.SECRET_KEY || 'mysecretkey';

const app = express();
app.use(cors());
app.use(express.json());

// ===== Database Init =====
const db = new sqlite3.Database('./disa.db');

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      username TEXT UNIQUE,
      password TEXT,
      role TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS records (
      id INTEGER PRIMARY KEY,
      operator TEXT,
      quantity INTEGER,
      machine TEXT,
      timestamp TEXT
    )
  `);

  const salt = bcrypt.genSaltSync(10);
  const hashedPassword = bcrypt.hashSync('1234', salt);
  db.run(
    "INSERT OR IGNORE INTO users (id, username, password, role) VALUES (1, 'admin', ?, 'supervisor')",
    [hashedPassword]
  );
});

// ===== Routes =====
app.get('/', (req, res) => {
  res.send('Backend is running');
});

// Register
app.post('/register', (req, res) => {
  const { username, password, role } = req.body;
  if (!username || !password || !role) {
    return res.status(400).json({ message: 'Username, password, and role are required' });
  }
  const salt = bcrypt.genSaltSync(10);
  const hashedPassword = bcrypt.hashSync(password, salt);
  db.run(
    "INSERT INTO users (username, password, role) VALUES (?, ?, ?)",
    [username.trim(), hashedPassword, role],
    function (err) {
      if (err) {
        if (err.message.includes('UNIQUE constraint failed')) {
          return res.status(409).json({ message: 'Username already exists' });
        }
        return res.status(500).json({ message: 'Database error' });
      }
      res.json({ success: true, id: this.lastID });
    }
  );
});

// Login
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  db.get("SELECT * FROM users WHERE username = ?", [username], (err, user) => {
    if (err) return res.status(500).json({ message: 'Database error' });
    if (!user) return res.status(401).json({ message: 'Invalid username or password' });

    const valid = bcrypt.compareSync(password, user.password);
    if (!valid) return res.status(401).json({ message: 'Invalid username or password' });

    const token = jwt.sign({ id: user.id, role: user.role }, SECRET_KEY, { expiresIn: '1h' });
    res.json({ token, role: user.role });
  });
});

// Middleware to check token
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader) return res.status(401).json({ message: 'Missing token' });
  const token = authHeader.split(' ')[1];
  try {
    req.user = jwt.verify(token, SECRET_KEY);
    next();
  } catch {
    return res.status(403).json({ message: 'Invalid or expired token' });
  }
}

// Create record
app.post('/records', authenticateToken, (req, res) => {
  const { operator, quantity, machine } = req.body;
  if (!operator || !quantity || !machine) {
    return res.status(400).json({ message: 'All fields are required' });
  }
  const timestamp = new Date().toISOString();
  db.run(
    `INSERT INTO records (operator, quantity, machine, timestamp) VALUES (?, ?, ?, ?)`,
    [operator.trim(), Number(quantity), machine.trim(), timestamp],
    function (err) {
      if (err) return res.status(500).json({ message: 'Database error' });
      res.json({ success: true, id: this.lastID });
    }
  );
});

// Get all records
app.get('/records', authenticateToken, (req, res) => {
  db.all('SELECT * FROM records ORDER BY timestamp DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ message: 'Database error' });
    res.json(rows);
  });
});

// Update record
app.put('/records/:id', authenticateToken, (req, res) => {
  if (req.user.role !== 'supervisor') {
    return res.status(403).json({ message: 'Forbidden: Insufficient permissions' });
  }
  const { id } = req.params;
  const { operator, quantity, machine } = req.body;
  if (!operator || !quantity || !machine) {
    return res.status(400).json({ message: 'All fields are required' });
  }
  db.run(
    'UPDATE records SET operator = ?, quantity = ?, machine = ? WHERE id = ?',
    [operator.trim(), Number(quantity), machine.trim(), id],
    function (err) {
      if (err) return res.status(500).json({ message: 'Database error' });
      if (this.changes === 0) return res.status(404).json({ message: 'Record not found' });
      res.json({ success: true, id });
    }
  );
});

// Delete record
app.delete('/records/:id', authenticateToken, (req, res) => {
  if (req.user.role !== 'supervisor') {
    return res.status(403).json({ message: 'Forbidden: Insufficient permissions' });
  }
  const { id } = req.params;
  db.run('DELETE FROM records WHERE id = ?', id, function (err) {
    if (err) return res.status(500).json({ message: 'Database error' });
    if (this.changes === 0) return res.status(404).json({ message: 'Record not found' });
    res.json({ success: true, id });
  });
});

app.listen(5000, () => console.log('Server started on port 5000'));
