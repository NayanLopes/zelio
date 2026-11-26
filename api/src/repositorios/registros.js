'use strict';
const { db } = require('../db');

const doPlantao = (plantaoId) => db.prepare(`
  SELECT id, parte, tipo, registrado_em FROM registros WHERE plantao_id = ? ORDER BY registrado_em, id
`).all(plantaoId);

const existe = (plantaoId, parte, tipo) =>
  Boolean(db.prepare('SELECT 1 FROM registros WHERE plantao_id = ? AND parte = ? AND tipo = ?')
    .get(plantaoId, parte, tipo));

function inserir(plantaoId, parte, tipo, quando) {
  const info = db.prepare('INSERT INTO registros (plantao_id, parte, tipo, registrado_em) VALUES (?, ?, ?, ?)')
    .run(plantaoId, parte, tipo, quando);
  return db.prepare('SELECT id, parte, tipo, registrado_em FROM registros WHERE id = ?')
    .get(Number(info.lastInsertRowid));
}

module.exports = { doPlantao, existe, inserir };
