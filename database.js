const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'magi.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS documentos (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    numero       TEXT    NOT NULL,
    tipo         TEXT    NOT NULL CHECK(tipo IN ('cotizacion','contrato')),
    nombre       TEXT    NOT NULL,
    dni          TEXT    NOT NULL,
    tipo_evento  TEXT    NOT NULL,
    fecha_evento TEXT,
    total        REAL    NOT NULL DEFAULT 0,
    datos_json   TEXT    NOT NULL,
    creado_en    TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
  );

  CREATE TABLE IF NOT EXISTS config (
    clave TEXT PRIMARY KEY,
    valor TEXT
  );
`);

const insertConfig = db.prepare(`INSERT OR IGNORE INTO config (clave, valor) VALUES (?, ?)`);
insertConfig.run('empresa',  'Magi Decoraciones');
insertConfig.run('ruc',      '');
insertConfig.run('tel',      '');
insertConfig.run('email',    '');
insertConfig.run('dir',      '');
insertConfig.run('ciudad',   'Lima, Perú');
insertConfig.run('logo',     '');
insertConfig.run('cond_cot', 'Esta cotización tiene una vigencia de 15 días calendario desde la fecha de emisión.\nLos precios están expresados en soles (S/) e incluyen IGV.\nPara confirmar el servicio se requiere firmar el contrato correspondiente.\nLos servicios pueden modificarse previa coordinación y nueva cotización.');
insertConfig.run('cond_con', 'El adelanto o separación no es reembolsable en caso de cancelación por parte del cliente.\nCualquier modificación deberá comunicarse con mínimo 15 días de anticipación al evento.\nEl saldo total deberá cancelarse antes o el día del evento, previo al inicio del servicio.\nMagi Decoraciones no se responsabiliza por daños ocasionados por terceros ajenos al contrato.\nLos precios están expresados en soles (S/) e incluyen IGV.\nAl firmar este documento, el cliente acepta todos los términos aquí descritos.');

module.exports = db;