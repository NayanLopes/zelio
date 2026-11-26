'use strict';
const AppError = require('../erros/AppError');
const repo = require('../repositorios/registros');
const plantoes = require('./plantoes');

const ESTADO_QUE_ACEITA_REGISTRO = 'aceito';

function criar(plantaoId, parte, tipo) {
  const p = plantoes.buscarPorId(plantaoId);
  if (p.status !== ESTADO_QUE_ACEITA_REGISTRO) {
    throw AppError.conflito(
      `So e possivel registrar inicio ou fim em um plantao '${ESTADO_QUE_ACEITA_REGISTRO}'. Este esta '${p.status}'.`
    );
  }
  if (repo.existe(plantaoId, parte, tipo)) {
    throw AppError.conflito(`O lado '${parte}' ja registrou o ${tipo} deste plantao`);
  }
  if (tipo === 'fim' && !repo.existe(plantaoId, parte, 'inicio')) {
    throw AppError.conflito('Registre o inicio antes do fim');
  }
  repo.inserir(plantaoId, parte, tipo, new Date().toISOString());
  return plantoes.buscarPorId(plantaoId);
}

module.exports = { criar };
