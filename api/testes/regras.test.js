'use strict';
const { test, before } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');

process.env.DB_ARQUIVO = ':memory:';

const { aplicarSchema, db } = require('../src/db');
const cuidadores = require('../src/servicos/cuidadores');
const familias = require('../src/servicos/familias');
const plantoes = require('../src/servicos/plantoes');
const avaliacoes = require('../src/servicos/avaliacoes');
const avisos = require('../src/servicos/avisos');
const registros = require('../src/servicos/registros');

let aprovado, pendente, idoso;

before(() => {
  aplicarSchema();
  db.prepare('INSERT INTO especialidades (nome) VALUES (?)').run('Alzheimer');

  aprovado = cuidadores.criar({ nome: 'Rosangela Farias', email: 'r@e.com', telefone: '9999',
    cidade: 'Quixada', bairro: 'Campo Velho', anos_experiencia: 8,
    valor_diaria: 140, valor_hora: 22, especialidades: [1] });
  cuidadores.definirVerificacao(aprovado.id, 'aprovado');

  pendente = cuidadores.criar({ nome: 'Joana Bezerra', email: 'j@e.com', telefone: '8888',
    cidade: 'Quixada', bairro: 'Centro', valor_diaria: 110, valor_hora: 18 });

  const fam = familias.criar({ responsavel: 'Marcia', email: 'm@e.com', telefone: '7777',
    cidade: 'Quixada', bairro: 'Centro', moradores: 'Marcia e o pai' });
  familias.enviarDocumento(fam.id);
  familias.definirVerificacao(fam.id, 'aprovado');
  idoso = familias.adicionarIdoso(fam.id, { nome: 'Antonio', idade: 82, condicao: 'Alzheimer inicial' });
});

const plantaoBase = (extra = {}) => ({
  cuidador_id: aprovado.id, idoso_id: idoso.id, modalidade: 'diaria',
  data_inicio: '2026-11-02', data_fim: '2026-11-06', hora_inicio: '07:00', hora_fim: '19:00', ...extra,
});

test('RN01: a busca publica so devolve cuidadores aprovados', () => {
  const nomes = cuidadores.listar().map((c) => c.nome);
  assert.ok(nomes.includes('Rosangela Farias'));
  assert.ok(!nomes.includes('Joana Bezerra'), 'cuidador pendente nao pode aparecer');
  assert.equal(cuidadores.listar({ incluir_nao_aprovados: true }).length, 2);
});

test('RN01: nao se contrata cuidador nao aprovado', () => {
  assert.throws(() => plantoes.criar(plantaoBase({ cuidador_id: pendente.id })),
    (e) => e.status === 409 && /nao foi aprovado/.test(e.message));
});

test('RN02: o plantao nasce solicitado', () => {
  const p = plantoes.criar(plantaoBase({ data_inicio: '2026-11-02', data_fim: '2026-11-06' }));
  assert.equal(p.status, 'solicitado');
  assert.deepEqual(p.proximos_status, ['aceito', 'recusado', 'cancelado']);
  plantoes.remover(p.id);
});

test('RN02: nao da para pular de solicitado direto para concluido', () => {
  const p = plantoes.criar(plantaoBase({ data_inicio: '2026-11-09', data_fim: '2026-11-13' }));
  assert.throws(() => plantoes.mudarStatus(p.id, 'concluido'),
    (e) => e.status === 409 && /solicitado.*concluido/.test(e.message));
  plantoes.remover(p.id);
});

test('RN02: aceito pelo cuidador e depois concluido', () => {
  const p = plantoes.criar(plantaoBase({ data_inicio: '2026-11-16', data_fim: '2026-11-20' }));
  assert.equal(plantoes.mudarStatus(p.id, 'aceito').status, 'aceito');
  assert.equal(plantoes.mudarStatus(p.id, 'concluido').status, 'concluido');
  assert.throws(() => plantoes.mudarStatus(p.id, 'cancelado'), (e) => e.status === 409);
});

test('RN03: nao se avalia plantao que nao foi concluido', () => {
  const p = plantoes.criar(plantaoBase({ data_inicio: '2026-12-01', data_fim: '2026-12-03' }));
  assert.throws(() => avaliacoes.criar(p.id, { autor: 'familia', nota: 5 }),
    (e) => e.status === 409 && /concluido/.test(e.message));
  plantoes.remover(p.id);
});

test('RN03: cada lado avalia uma vez so, e a nota media acompanha', () => {
  const p = plantoes.criar(plantaoBase({ data_inicio: '2026-12-07', data_fim: '2026-12-11' }));
  plantoes.mudarStatus(p.id, 'aceito');
  plantoes.mudarStatus(p.id, 'concluido');

  avaliacoes.criar(p.id, { autor: 'familia', nota: 4, comentario: 'Boa' });
  assert.throws(() => avaliacoes.criar(p.id, { autor: 'familia', nota: 5 }),
    (e) => e.status === 409 && /ja avaliou/.test(e.message));
  avaliacoes.criar(p.id, { autor: 'cuidador', nota: 5 });

  const c = cuidadores.buscarPorId(aprovado.id);
  assert.equal(c.total_avaliacoes, 1, 'so a avaliacao da familia conta para a nota do cuidador');
  assert.equal(c.nota_media, 4);
});

test('agenda: cuidador nao aceita dois plantoes no mesmo periodo', () => {
  const p = plantoes.criar(plantaoBase({ data_inicio: '2027-01-04', data_fim: '2027-01-08' }));
  assert.throws(() => plantoes.criar(plantaoBase({ data_inicio: '2027-01-06', data_fim: '2027-01-10' })),
    (e) => e.status === 409 && /ja tem plantao/.test(e.message));
  plantoes.remover(p.id);
});

test('o valor total e calculado no servidor, nao enviado pelo cliente', () => {
  const p = plantoes.criar(plantaoBase({ data_inicio: '2027-02-01', data_fim: '2027-02-05', valor_total: 1 }));
  assert.equal(p.valor_total, 5 * 140, '5 diarias a 140');
  const h = plantoes.criar(plantaoBase({ modalidade: 'horista',
    data_inicio: '2027-03-01', data_fim: '2027-03-01', hora_inicio: '08:00', hora_fim: '12:00' }));
  assert.equal(h.valor_total, 4 * 22, '4 horas a 22');
  plantoes.remover(p.id); plantoes.remover(h.id);
});

test('datas e horas incoerentes sao recusadas', () => {
  assert.throws(() => plantoes.criar(plantaoBase({ data_inicio: '2027-04-10', data_fim: '2027-04-01' })),
    (e) => e.status === 400);
  assert.throws(() => plantoes.criar(plantaoBase({ data_inicio: '2027-05-03', data_fim: '2027-05-03',
    hora_inicio: '19:00', hora_fim: '07:00' })), (e) => e.status === 400);
});

test('filtro por especialidade e por nota minima', () => {
  assert.equal(cuidadores.listar({ especialidade: 'Alzheimer' }).length, 1);
  assert.equal(cuidadores.listar({ especialidade: 'Inexistente' }).length, 0);
  assert.equal(cuidadores.listar({ nota_minima: 4.5 }).length, 0, 'a nota media e 4');
  assert.equal(cuidadores.listar({ nota_minima: 3 }).length, 1);
});

test('404 em recurso que nao existe', () => {
  assert.throws(() => cuidadores.buscarPorId(9999), (e) => e.status === 404);
  assert.throws(() => plantoes.buscarPorId(9999), (e) => e.status === 404);
});

test('nao se remove cuidador com plantao em aberto', () => {
  const p = plantoes.criar(plantaoBase({ data_inicio: '2027-06-01', data_fim: '2027-06-05' }));
  assert.throws(() => cuidadores.remover(aprovado.id), (e) => e.status === 409);
  plantoes.remover(p.id);
});

test('RN05: so plantao aceito aceita aviso', () => {
  const p = plantoes.criar(plantaoBase({ data_inicio: '2027-07-01', data_fim: '2027-07-03' }));

  assert.throws(() => avisos.criar(p.id, { tipo: 'atraso', minutos_atraso: 30 }),
    (e) => e.status === 409, 'plantao solicitado ainda nao tem compromisso a quebrar');

  plantoes.mudarStatus(p.id, 'aceito');
  const r = avisos.criar(p.id, { tipo: 'atraso', minutos_atraso: 40, mensagem: 'Chego mais tarde' });
  assert.equal(r.aviso.minutos_atraso, 40);
  assert.equal(r.plantao.status, 'aceito', 'aviso de atraso nao muda o estado');

  plantoes.mudarStatus(p.id, 'concluido');
  assert.throws(() => avisos.criar(p.id, { tipo: 'atraso', minutos_atraso: 10 }),
    (e) => e.status === 409, 'plantao encerrado nao recebe aviso');
});

test('RF10: cancelamento avisado encerra o plantao pela maquina de estados', () => {
  const p = plantoes.criar(plantaoBase({ data_inicio: '2027-08-01', data_fim: '2027-08-02' }));
  plantoes.mudarStatus(p.id, 'aceito');

  const r = avisos.criar(p.id, { tipo: 'cancelamento', mensagem: 'Fiquei doente' });
  assert.equal(r.aviso.tipo, 'cancelamento');
  assert.equal(r.plantao.status, 'cancelado');
  assert.deepEqual(r.plantao.proximos_status, [], 'cancelado e estado final');
});

test('RF10: a forma do aviso depende do tipo', () => {
  const p = plantoes.criar(plantaoBase({ data_inicio: '2027-09-01', data_fim: '2027-09-02' }));
  plantoes.mudarStatus(p.id, 'aceito');

  assert.throws(() => avisos.criar(p.id, { tipo: 'atraso' }),
    (e) => e.status === 400 && 'minutos_atraso' in e.detalhes, 'atraso sem minutos');
  assert.throws(() => avisos.criar(p.id, { tipo: 'cancelamento', minutos_atraso: 20 }),
    (e) => e.status === 400 && 'minutos_atraso' in e.detalhes, 'cancelamento com minutos');

  plantoes.mudarStatus(p.id, 'cancelado');
});

test('RF10: o aviso chega junto do plantao, sem segunda requisicao', () => {
  const p = plantoes.criar(plantaoBase({ data_inicio: '2027-10-01', data_fim: '2027-10-02' }));
  plantoes.mudarStatus(p.id, 'aceito');
  avisos.criar(p.id, { tipo: 'atraso', minutos_atraso: 15 });

  const naLista = plantoes.listar({ status: 'aceito' }).find((x) => x.id === p.id);
  assert.equal(naLista.avisos.length, 1);
  assert.equal(naLista.avisos[0].minutos_atraso, 15);

  plantoes.mudarStatus(p.id, 'cancelado');
});

const autenticacao = require('../src/servicos/autenticacao');

test('autenticacao: senha nao volta, e senha errada responde 401', () => {
  const fam = familias.criar({ responsavel: 'Rita', email: 'rita@e.com', telefone: '1',
    cidade: 'Quixada', bairro: 'Centro' });
  const u = autenticacao.registrar({ email: 'rita@e.com', senha: 'segredo123',
    papel: 'familia', familia_id: fam.id });

  assert.equal(u.senha_hash, undefined, 'o hash nunca sai do servico');
  assert.throws(() => autenticacao.entrar('rita@e.com', 'errada'), (e) => e.status === 401);
  assert.throws(() => autenticacao.entrar('naoexiste@e.com', 'segredo123'), (e) => e.status === 401);
  assert.throws(() => autenticacao.registrar({ email: 'rita@e.com', senha: 'outra123',
    papel: 'familia', familia_id: fam.id }), (e) => e.status === 409);
});

test('autenticacao: a mesma senha gera hashes diferentes', () => {
  const a = autenticacao.cifrar('mesmasenha');
  const b = autenticacao.cifrar('mesmasenha');
  assert.notEqual(a, b, 'o sal tem que ser sorteado por usuario');
  assert.ok(!a.includes('mesmasenha'), 'a senha nao aparece no hash');
});

test('sessao: o token resolve o usuario e morre ao sair', () => {
  const fam = familias.criar({ responsavel: 'Joana', email: 'joana@e.com', telefone: '1',
    cidade: 'Quixada', bairro: 'Centro' });
  autenticacao.registrar({ email: 'joana@e.com', senha: 'segredo123',
    papel: 'familia', familia_id: fam.id });

  const s = autenticacao.entrar('joana@e.com', 'segredo123');
  assert.equal(s.token.length, 64);
  assert.equal(s.usuario.familia_id, fam.id);
  assert.equal(s.usuario.papel, 'familia');

  assert.equal(autenticacao.porToken(s.token).id, s.usuario.id);
  autenticacao.sair(s.token);
  assert.equal(autenticacao.porToken(s.token), null, 'token revogado nao resolve mais');
  assert.equal(autenticacao.porToken('token que nunca existiu'), null);
});

test('sessao: duas entradas geram tokens distintos e independentes', () => {
  const fam = familias.criar({ responsavel: 'Clara', email: 'clara@e.com', telefone: '1',
    cidade: 'Quixada', bairro: 'Centro' });
  autenticacao.registrar({ email: 'clara@e.com', senha: 'segredo123',
    papel: 'familia', familia_id: fam.id });

  const a = autenticacao.entrar('clara@e.com', 'segredo123');
  const b = autenticacao.entrar('clara@e.com', 'segredo123');
  assert.notEqual(a.token, b.token);

  autenticacao.sair(a.token);
  assert.equal(autenticacao.porToken(a.token), null);
  assert.ok(autenticacao.porToken(b.token), 'sair de um aparelho nao derruba o outro');
});

test('idoso: a familia edita os dados de quem cuida', () => {
  const fam = familias.criar({ responsavel: 'Lucia', email: 'lucia@e.com', telefone: '1',
    cidade: 'Quixada', bairro: 'Centro' });
  const i = familias.adicionarIdoso(fam.id, { nome: 'Jose', idade: 77 });

  const editado = familias.atualizarIdoso(fam.id, i.id, { idade: 78, condicao: 'Diabetes' });
  assert.equal(editado.nome, 'Jose');
  assert.equal(editado.idade, 78);
  assert.equal(editado.condicao, 'Diabetes');

  assert.throws(() => familias.atualizarIdoso(fam.id, i.id, {}), (e) => e.status === 400);
});

test('idoso: uma familia nao alcanca o idoso de outra', () => {
  const outra = familias.criar({ responsavel: 'Paulo', email: 'paulo@e.com', telefone: '1',
    cidade: 'Quixada', bairro: 'Centro' });
  assert.throws(() => familias.atualizarIdoso(outra.id, idoso.id, { idade: 90 }),
    (e) => e.status === 404);
  assert.throws(() => familias.removerIdoso(outra.id, idoso.id), (e) => e.status === 404);
  assert.equal(familias.buscarIdoso(idoso.id).idade, 82);
});

test('idoso: so sai do cadastro quem nunca teve plantao', () => {
  const fam = familias.criar({ responsavel: 'Socorro', email: 'socorro@e.com', telefone: '1',
    cidade: 'Quixada', bairro: 'Centro' });
  familias.enviarDocumento(fam.id);
  familias.definirVerificacao(fam.id, 'aprovado');
  const semPlantao = familias.adicionarIdoso(fam.id, { nome: 'Maria', idade: 80 });
  const comPlantao = familias.adicionarIdoso(fam.id, { nome: 'Joao', idade: 85 });
  const p = plantoes.criar(plantaoBase({ idoso_id: comPlantao.id,
    data_inicio: '2027-03-01', data_fim: '2027-03-02' }));

  familias.removerIdoso(fam.id, semPlantao.id);
  assert.equal(familias.listarIdosos(fam.id).length, 1);

  assert.throws(() => familias.removerIdoso(fam.id, comPlantao.id),
    (e) => e.status === 409 && /plantoes registrados/.test(e.message));
  plantoes.remover(p.id);
});

test('plantao: a resposta traz a familia para o lado do cuidador', () => {
  const p = plantoes.criar(plantaoBase({ data_inicio: '2027-04-01', data_fim: '2027-04-02' }));
  assert.equal(p.familia.responsavel, 'Marcia');
  assert.equal(p.familia.id, p.idoso.familia_id);
  assert.equal(p.familia.email, undefined, 'contato da familia nao vaza no resumo');
  plantoes.remover(p.id);
});

test('RF13: familia sem verificacao nao solicita plantao', () => {
  const fam = familias.criar({ responsavel: 'Ines', email: 'ines@e.com', telefone: '1',
    cidade: 'Quixada', bairro: 'Centro' });
  const i = familias.adicionarIdoso(fam.id, { nome: 'Raimundo', idade: 88 });
  const pedido = plantaoBase({ idoso_id: i.id, data_inicio: '2027-05-01', data_fim: '2027-05-01' });

  assert.equal(fam.status_verificacao, 'pendente');
  assert.throws(() => plantoes.criar(pedido), (e) => e.status === 409 && /nao foi verificada/.test(e.message));

  assert.throws(() => familias.definirVerificacao(fam.id, 'aprovado'),
    (e) => e.status === 409 && /documento com foto/.test(e.message), 'sem documento nao ha o que aprovar');

  familias.enviarDocumento(fam.id);
  familias.definirVerificacao(fam.id, 'reprovado');
  assert.throws(() => plantoes.criar(pedido), (e) => e.status === 409);

  const reenviada = familias.enviarDocumento(fam.id);
  assert.equal(reenviada.status_verificacao, 'pendente', 'documento novo volta para a fila');
  familias.definirVerificacao(fam.id, 'aprovado');
  const p = plantoes.criar(pedido);
  assert.equal(p.status, 'solicitado');
  plantoes.remover(p.id);
});

test('RF14: o cuidador ve quem e a familia antes de aceitar', () => {
  const p = plantoes.criar(plantaoBase({ data_inicio: '2027-06-01', data_fim: '2027-06-01' }));
  assert.equal(p.status, 'solicitado');
  assert.equal(p.familia.responsavel, 'Marcia');
  assert.equal(p.familia.bairro, 'Centro');
  assert.equal(p.familia.moradores, 'Marcia e o pai');
  assert.equal(p.familia.status_verificacao, 'aprovado');
  assert.ok('nota_media' in p.familia && 'total_avaliacoes' in p.familia);
  assert.equal(p.familia.telefone, undefined, 'contato so depois do aceite, fora do resumo');
  plantoes.remover(p.id);
});

test('RF14: a reputacao da familia vem das avaliacoes feitas pelos cuidadores', () => {
  const fam = familias.criar({ responsavel: 'Helena', email: 'helena@e.com', telefone: '1',
    cidade: 'Quixada', bairro: 'Centro' });
  familias.enviarDocumento(fam.id);
  familias.definirVerificacao(fam.id, 'aprovado');
  const i = familias.adicionarIdoso(fam.id, { nome: 'Otacilio', idade: 90 });
  const p = plantoes.criar(plantaoBase({ idoso_id: i.id, data_inicio: '2027-07-01', data_fim: '2027-07-01' }));
  plantoes.mudarStatus(p.id, 'aceito');
  plantoes.mudarStatus(p.id, 'concluido');
  avaliacoes.criar(p.id, { autor: 'familia', nota: 2 });
  avaliacoes.criar(p.id, { autor: 'cuidador', nota: 4 });

  const vista = plantoes.buscarPorId(p.id).familia;
  assert.equal(vista.nota_media, 4, 'so a nota dada pelo cuidador conta para a familia');
  assert.equal(vista.total_avaliacoes, 1);
});

test('RF15: inicio e fim registrados pelas duas partes no plantao aceito', () => {
  const p = plantoes.criar(plantaoBase({ data_inicio: '2027-08-01', data_fim: '2027-08-01' }));

  assert.throws(() => registros.criar(p.id, 'cuidador', 'inicio'),
    (e) => e.status === 409 && /plantao 'aceito'/.test(e.message), 'antes do aceite nao ha registro');

  plantoes.mudarStatus(p.id, 'aceito');
  assert.throws(() => registros.criar(p.id, 'cuidador', 'fim'),
    (e) => e.status === 409 && /inicio antes do fim/.test(e.message));

  registros.criar(p.id, 'cuidador', 'inicio');
  assert.throws(() => registros.criar(p.id, 'cuidador', 'inicio'),
    (e) => e.status === 409 && /ja registrou/.test(e.message));
  registros.criar(p.id, 'familia', 'inicio');
  registros.criar(p.id, 'cuidador', 'fim');
  const final = registros.criar(p.id, 'familia', 'fim');

  assert.deepEqual(final.registros.map((r) => `${r.parte}:${r.tipo}`).sort(),
    ['cuidador:fim', 'cuidador:inicio', 'familia:fim', 'familia:inicio']);
  assert.ok(final.registros.every((r) => !Number.isNaN(Date.parse(r.registrado_em))));

  plantoes.mudarStatus(p.id, 'concluido');
  assert.throws(() => registros.criar(p.id, 'familia', 'inicio'), (e) => e.status === 409);
});
