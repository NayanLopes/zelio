'use strict';
const { db } = require('../db');

const buscarPorId = (id) => db.prepare('SELECT * FROM familias WHERE id = ?').get(id);
const listar = () => db.prepare('SELECT * FROM familias ORDER BY responsavel').all();

function inserir(dados) {
  const info = db.prepare(`
    INSERT INTO familias (responsavel, email, telefone, cidade, bairro, moradores) VALUES (?, ?, ?, ?, ?, ?)
  `).run(dados.responsavel, dados.email, dados.telefone, dados.cidade, dados.bairro, dados.moradores ?? null);
  return Number(info.lastInsertRowid);
}

const atualizar = (id, campos, valores) =>
  db.prepare(`UPDATE familias SET ${campos.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`)
    .run(...valores, id);

const remover = (id) => db.prepare('DELETE FROM familias WHERE id = ?').run(id);

const contarPlantoesEmAberto = (familiaId) => db.prepare(`
  SELECT COUNT(*) AS n FROM plantoes p JOIN idosos i ON i.id = p.idoso_id
  WHERE i.familia_id = ? AND p.status IN ('solicitado','aceito')
`).get(familiaId).n;

const listarIdosos = (familiaId) =>
  db.prepare('SELECT * FROM idosos WHERE familia_id = ? ORDER BY nome').all(familiaId);

const buscarIdoso = (idosoId) => db.prepare('SELECT * FROM idosos WHERE id = ?').get(idosoId);

function inserirIdoso(familiaId, dados) {
  const info = db.prepare('INSERT INTO idosos (familia_id, nome, idade, condicao) VALUES (?, ?, ?, ?)')
    .run(familiaId, dados.nome, dados.idade, dados.condicao ?? null);
  return db.prepare('SELECT * FROM idosos WHERE id = ?').get(Number(info.lastInsertRowid));
}

const atualizarIdoso = (idosoId, campos, valores) =>
  db.prepare(`UPDATE idosos SET ${campos.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`)
    .run(...valores, idosoId);

const removerIdoso = (idosoId) => db.prepare('DELETE FROM idosos WHERE id = ?').run(idosoId);

const registrarDocumento = (id, quando) =>
  db.prepare(`UPDATE familias SET documento_enviado_em = ?, status_verificacao = 'pendente' WHERE id = ?`)
    .run(quando, id);

const definirStatusVerificacao = (id, status) =>
  db.prepare('UPDATE familias SET status_verificacao = ? WHERE id = ?').run(status, id);

const reputacaoDe = (familiaId) => db.prepare(`
  SELECT AVG(a.nota) AS media, COUNT(a.id) AS total
  FROM avaliacoes a
  JOIN plantoes p ON p.id = a.plantao_id
  JOIN idosos i ON i.id = p.idoso_id
  WHERE i.familia_id = ? AND a.autor = 'cuidador'
`).get(familiaId);

const contarPlantoesDoIdoso = (idosoId) =>
  db.prepare('SELECT COUNT(*) AS n FROM plantoes WHERE idoso_id = ?').get(idosoId).n;

module.exports = { buscarPorId, listar, inserir, atualizar, remover, contarPlantoesEmAberto,
                   listarIdosos, buscarIdoso, inserirIdoso, atualizarIdoso, removerIdoso,
                   contarPlantoesDoIdoso, registrarDocumento, definirStatusVerificacao, reputacaoDe };
