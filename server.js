const express = require('express');
const session = require('express-session');
const os = require('os');
const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: 'lab07-secret-key',
  resave: false,
  saveUninitialized: false
}));
app.use(express.static('public'));

// Base de datos en memoria (simple para el lab)
const usuarios = [
  { usuario: 'admin', password: '1234' },
  { usuario: 'tecsup', password: 'tecsup' }
];

let productos = [
  { id: 1, nombre: 'Laptop', precio: 1500, stock: 10 },
  { id: 2, nombre: 'Mouse',  precio: 25,   stock: 50 },
  { id: 3, nombre: 'Teclado',precio: 45,   stock: 30 }
];
let nextId = 4;

// Middleware: verificar sesion
function requireAuth(req, res, next) {
  if (req.session && req.session.loggedIn) return next();
  res.status(401).json({ error: 'No autorizado. Inicia sesión.' });
}

// ───── RUTAS AUTH ─────
app.post('/login', (req, res) => {
  const { usuario, password } = req.body;
  const user = usuarios.find(u => u.usuario === usuario && u.password === password);
  if (user) {
    req.session.loggedIn = true;
    req.session.usuario  = usuario;
    res.json({ ok: true, mensaje: `Bienvenido ${usuario}` });
  } else {
    res.status(401).json({ ok: false, mensaje: 'Credenciales incorrectas' });
  }
});

app.post('/logout', (req, res) => {
  req.session.destroy();
  res.json({ ok: true, mensaje: 'Sesión cerrada' });
});

// ───── RUTAS CRUD ─────
// Listar todos
app.get('/productos', requireAuth, (req, res) => {
  res.json(productos);
});

// Crear
app.post('/productos', requireAuth, (req, res) => {
  const { nombre, precio, stock } = req.body;
  if (!nombre || !precio) return res.status(400).json({ error: 'nombre y precio requeridos' });
  const nuevo = { id: nextId++, nombre, precio: parseFloat(precio), stock: parseInt(stock) || 0 };
  productos.push(nuevo);
  res.status(201).json(nuevo);
});

// Actualizar
app.put('/productos/:id', requireAuth, (req, res) => {
  const id = parseInt(req.params.id);
  const idx = productos.findIndex(p => p.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Producto no encontrado' });
  productos[idx] = { ...productos[idx], ...req.body, id };
  res.json(productos[idx]);
});

// Eliminar
app.delete('/productos/:id', requireAuth, (req, res) => {
  const id = parseInt(req.params.id);
  const idx = productos.findIndex(p => p.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Producto no encontrado' });
  productos.splice(idx, 1);
  res.json({ mensaje: 'Eliminado correctamente' });
});

// ───── HEALTH CHECK (para el ALB) ─────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', instancia: os.hostname() });
});

app.listen(PORT, () => {
  console.log(`Servidor en puerto ${PORT} | instancia: ${os.hostname()}`);
});
