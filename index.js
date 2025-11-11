const express = require('express')
const app = express()
const cors = require('cors')
require('dotenv').config()

app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Root - entrega la interfaz HTML del boilerplate
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/views/index.html');
});


const users = [];

// Helper: generar un id simple (string)
function generateId() {
  return (Date.now().toString(36) + Math.random().toString(36).slice(2,8));
}

app.post('/api/users', (req, res) => {
  const username = req.body.username;
  if (!username) {
    return res.status(400).json({ error: 'username required' });
  }

  // Crear usuario
  const newUser = {
    username,
    _id: generateId(),
    log: []
  };
  users.push(newUser);

  // Respuesta: solo username y _id
  res.json({ username: newUser.username, _id: newUser._id });
});

/* 3) GET /api/users
   Devuelve array con todos los usuarios en forma [{ username, _id }, ...] */
app.get('/api/users', (req, res) => {
  const out = users.map(u => ({ username: u.username, _id: u._id }));
  res.json(out);
});


app.post('/api/users/:_id/exercises', (req, res) => {
  const userId = req.params._id;
  const description = req.body.description;
  const duration = Number(req.body.duration);
  const dateStr = req.body.date;

   const user = users.find(u => u._id === userId);
  if (!user) return res.status(400).json({ error: 'User not found' });

  // Validaciones básicas
  if (!description || !req.body.duration) {
    return res.status(400).json({ error: 'description and duration required' });
  }
  if (isNaN(duration)) {
    return res.status(400).json({ error: 'duration must be a number' });
  }

  // Parsear fecha
  let dateObj;
  if (!dateStr) {
    dateObj = new Date();
  } else {
    dateObj = new Date(dateStr);
    if (dateObj.toString() === 'Invalid Date') {
      return res.status(400).json({ error: 'Invalid Date' });
    }
  }

  // Crear el ejercicio y guardarlo (guardar date como Date internamente)
  const exercise = {
    description: description,
    duration: duration,
    date: dateObj
  };
  user.log.push(exercise);

  // Responder con objeto esperado: username, description, duration, date (toDateString), _id
  res.json({
    username: user.username,
    description: exercise.description,
    duration: exercise.duration,
    date: exercise.date.toDateString(),
    _id: user._id
  });
});

app.get('/api/users/:_id/logs', (req, res) => {
  const userId = req.params._id;
  const { from, to, limit } = req.query;

  const user = users.find(u => u._id === userId);
  if (!user) return res.status(400).json({ error: 'User not found' });

  // Copiar y transformar log: cada item tendrá description, duration, dateString
  let log = user.log.map(item => ({
    description: item.description,
    duration: item.duration,
    date: item.date.toDateString()
  }));

  // Filtrar por from / to si vienen
  if (from) {
    const fromDate = new Date(from);
    if (fromDate.toString() === 'Invalid Date') {
      return res.status(400).json({ error: 'Invalid from date' });
    }
    log = log.filter(item => new Date(item.date) >= fromDate);
  }
  if (to) {
    const toDate = new Date(to);
    if (toDate.toString() === 'Invalid Date') {
      return res.status(400).json({ error: 'Invalid to date' });
    }
    log = log.filter(item => new Date(item.date) <= toDate);
  }

  // Aplicar limit si viene
  if (limit) {
    const n = Number(limit);
    if (!isNaN(n) && n >= 0) {
      log = log.slice(0, n);
    }
  }

  res.json({
    username: user.username,
    count: log.length,
    _id: user._id,
    log: log
  });
});





const listener = app.listen(process.env.PORT || 3000, () => {
  console.log('Your app is listening on port ' + listener.address().port)
})
