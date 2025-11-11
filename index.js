const express = require('express');
const app = express();
const cors = require('cors');
require('dotenv').config();

// Middleware
app.use(cors());
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Root - entrega la interfaz HTML del boilerplate
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/views/index.html');
});

// Almacenamiento en memoria (sin base de datos)
const users = [];

// Helper: generar un id simple (string)
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// 1) POST /api/users  → crear usuario
app.post('/api/users', (req, res) => {
  const username = req.body.username;
  if (!username) {
    return res.status(400).json({ error: 'username required' });
  }

  const newUser = {
    username,
    _id: generateId(),
    log: []
  };
  users.push(newUser);

  res.json({ username: newUser.username, _id: newUser._id });
});

// 2) GET /api/users → devuelve todos los usuarios
app.get('/api/users', (req, res) => {
  const out = users.map(u => ({ username: u.username, _id: u._id }));
  res.json(out);
});

// 3) POST /api/users/:_id/exercises → agrega ejercicio
app.post('/api/users/:_id/exercises', (req, res) => {
  const userId = req.params._id;
  const description = req.body.description;
  const duration = Number(req.body.duration);
  const dateStr = req.body.date;

  const user = users.find(u => u._id === userId);
  if (!user) return res.status(400).json({ error: 'User not found' });

  if (!description || !req.body.duration) {
    return res.status(400).json({ error: 'description and duration required' });
  }
  if (isNaN(duration)) {
    return res.status(400).json({ error: 'duration must be a number' });
  }

  let dateObj;
  if (!dateStr) {
    dateObj = new Date();
  } else {
    dateObj = new Date(dateStr);
    if (dateObj.toString() === 'Invalid Date') {
      return res.status(400).json({ error: 'Invalid Date' });
    }
  }

  const exercise = {
    description: description,
    duration: duration,
    date: dateObj
  };
  user.log.push(exercise);

  res.json({
    username: user.username,
    description: exercise.description,
    duration: exercise.duration,
    date: exercise.date.toDateString(),
    _id: user._id
  });
});

// 4) GET /api/users/:_id/logs → lista ejercicios (con filtros)
app.get('/api/users/:_id/logs', (req, res) => {
  const userId = req.params._id;
  const { from, to, limit } = req.query;

  const user = users.find(u => u._id === userId);
  if (!user) return res.status(400).json({ error: 'User not found' });

  let log = user.log;

  // Filtros con los objetos Date originales
  if (from) {
    const fromDate = new Date(from);
    if (fromDate.toString() === 'Invalid Date') {
      return res.status(400).json({ error: 'Invalid from date' });
    }
    log = log.filter(item => item.date >= fromDate);
  }

  if (to) {
    const toDate = new Date(to);
    if (toDate.toString() === 'Invalid Date') {
      return res.status(400).json({ error: 'Invalid to date' });
    }
    log = log.filter(item => item.date <= toDate);
  }

  if (limit) {
    const n = Number(limit);
    if (!isNaN(n) && n >= 0) {
      log = log.slice(0, n);
    }
  }

  // Convertir fechas a string solo al final
  const formattedLog = log.map(item => ({
    description: item.description,
    duration: item.duration,
    date: item.date.toDateString()
  }));

  res.json({
    username: user.username,
    count: formattedLog.length,
    _id: user._id,
    log: formattedLog
  });
});

// Servidor
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});