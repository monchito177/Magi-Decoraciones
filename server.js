const express = require('express');
const cors    = require('cors');
const path    = require('path');
const db      = require('./database');

const app  = express();
const PORT = 3000;

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ── DOCUMENTOS ────────────────────────────────────────────────

app.get('/api/documentos', (req, res) => {
  const q = `%${req.query.q || ''}%`;
  const rows = db.prepare(`
    SELECT id, numero, tipo, nombre, dni, tipo_evento, fecha_evento, total, creado_en
    FROM documentos
    WHERE nombre LIKE ? OR dni LIKE ? OR tipo_evento LIKE ? OR numero LIKE ?
    ORDER BY id DESC
  `).all(q, q, q, q);
  res.json(rows);
});

app.get('/api/documentos/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM documentos WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'No encontrado' });
  row.datos = JSON.parse(row.datos_json);
  delete row.datos_json;
  res.json(row);
});

app.post('/api/documentos', (req, res) => {
  const d = req.body;
  if (!d.nombre || !d.dni || !d.tipo_evento || !d.numero) {
    return res.status(400).json({ error: 'Faltan campos obligatorios' });
  }
  const result = db.prepare(`
    INSERT INTO documentos (numero, tipo, nombre, dni, tipo_evento, fecha_evento, total, datos_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    d.numero, d.tipo, d.nombre, d.dni,
    d.tipo_evento, d.fecha_evento || null,
    d.total || 0,
    JSON.stringify(d.datos)
  );
  res.json({ id: result.lastInsertRowid, mensaje: 'Guardado correctamente' });
});

app.delete('/api/documentos/:id', (req, res) => {
  db.prepare('DELETE FROM documentos WHERE id = ?').run(req.params.id);
  res.json({ mensaje: 'Eliminado' });
});

app.delete('/api/documentos', (req, res) => {
  db.prepare('DELETE FROM documentos').run();
  res.json({ mensaje: 'Historial limpiado' });
});

app.get('/api/stats', (req, res) => {
  const total = db.prepare('SELECT COUNT(*) as n FROM documentos').get().n;
  const cots  = db.prepare("SELECT COUNT(*) as n FROM documentos WHERE tipo='cotizacion'").get().n;
  const cons  = db.prepare("SELECT COUNT(*) as n FROM documentos WHERE tipo='contrato'").get().n;
  const monto = db.prepare('SELECT COALESCE(SUM(total),0) as s FROM documentos').get().s;
  res.json({ total, cots, cons, monto });
});

// ── CONFIGURACIÓN ─────────────────────────────────────────────

app.get('/api/config', (req, res) => {
  const rows = db.prepare('SELECT clave, valor FROM config').all();
  const cfg  = {};
  rows.forEach(r => cfg[r.clave] = r.valor);
  res.json(cfg);
});

app.put('/api/config', (req, res) => {
  const update = db.prepare('INSERT OR REPLACE INTO config (clave, valor) VALUES (?, ?)');
  const updateMany = db.transaction((data) => {
    for (const [k, v] of Object.entries(data)) {
      update.run(k, v ?? '');
    }
  });
  updateMany(req.body);
  res.json({ mensaje: 'Configuración guardada' });
});

// ── NUMERACIÓN ────────────────────────────────────────────────

app.get('/api/siguiente-numero/:tipo', (req, res) => {
  const prefix = req.params.tipo === 'cotizacion' ? 'COT' : 'CON';
  const row = db.prepare(`
    SELECT numero FROM documentos WHERE tipo = ? ORDER BY id DESC LIMIT 1
  `).get(req.params.tipo);
  let siguiente = 1;
  if (row) {
    const partes = row.numero.split('-');
    siguiente = (parseInt(partes[partes.length - 1]) || 0) + 1;
  }
  res.json({ numero: `${prefix}-2025-${String(siguiente).padStart(3, '0')}` });
});

// ── ARRANQUE ──────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`\n✦ Magi Decoraciones corriendo en http://localhost:${PORT}\n`);
});