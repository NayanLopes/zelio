PRAGMA foreign_keys = ON;

DROP TABLE IF EXISTS registros;
DROP TABLE IF EXISTS sessoes;
DROP TABLE IF EXISTS usuarios;
DROP TABLE IF EXISTS avisos;
DROP TABLE IF EXISTS avaliacoes;
DROP TABLE IF EXISTS plantoes;
DROP TABLE IF EXISTS idosos;
DROP TABLE IF EXISTS familias;
DROP TABLE IF EXISTS documentos;
DROP TABLE IF EXISTS cuidador_especialidades;
DROP TABLE IF EXISTS cuidadores;
DROP TABLE IF EXISTS especialidades;

CREATE TABLE especialidades (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT    NOT NULL UNIQUE
);

CREATE TABLE cuidadores (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  nome               TEXT    NOT NULL,
  email              TEXT    NOT NULL UNIQUE,
  telefone           TEXT    NOT NULL,
  cidade             TEXT    NOT NULL,
  bairro             TEXT    NOT NULL,
  anos_experiencia   INTEGER NOT NULL DEFAULT 0,
  valor_diaria       REAL    NOT NULL,
  valor_hora         REAL    NOT NULL,
  status_verificacao TEXT    NOT NULL DEFAULT 'pendente'
                     CHECK (status_verificacao IN ('pendente','aprovado','reprovado')),
  criado_em          TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE cuidador_especialidades (
  cuidador_id      INTEGER NOT NULL REFERENCES cuidadores(id)    ON DELETE CASCADE,
  especialidade_id INTEGER NOT NULL REFERENCES especialidades(id) ON DELETE CASCADE,
  PRIMARY KEY (cuidador_id, especialidade_id)
);

CREATE TABLE documentos (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  cuidador_id  INTEGER NOT NULL REFERENCES cuidadores(id) ON DELETE CASCADE,
  tipo         TEXT    NOT NULL CHECK (tipo IN ('antecedentes','certificado','identidade')),
  status       TEXT    NOT NULL DEFAULT 'em_analise'
               CHECK (status IN ('em_analise','aprovado','reprovado')),
  enviado_em   TEXT    NOT NULL DEFAULT (datetime('now')),
  conferido_em TEXT
);

CREATE TABLE familias (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  responsavel TEXT    NOT NULL,
  email       TEXT    NOT NULL UNIQUE,
  telefone    TEXT    NOT NULL,
  cidade      TEXT    NOT NULL,
  bairro      TEXT    NOT NULL,
  moradores   TEXT,
  status_verificacao   TEXT NOT NULL DEFAULT 'pendente'
                       CHECK (status_verificacao IN ('pendente','aprovado','reprovado')),
  documento_enviado_em TEXT,
  criado_em   TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE idosos (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  familia_id INTEGER NOT NULL REFERENCES familias(id) ON DELETE CASCADE,
  nome       TEXT    NOT NULL,
  idade      INTEGER NOT NULL CHECK (idade BETWEEN 40 AND 120),
  condicao   TEXT
);

CREATE TABLE plantoes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  cuidador_id INTEGER NOT NULL REFERENCES cuidadores(id),
  idoso_id    INTEGER NOT NULL REFERENCES idosos(id),
  modalidade  TEXT    NOT NULL CHECK (modalidade IN ('horista','diaria','mensal')),
  data_inicio TEXT    NOT NULL,
  data_fim    TEXT    NOT NULL,
  hora_inicio TEXT    NOT NULL,
  hora_fim    TEXT    NOT NULL,
  valor_total REAL    NOT NULL CHECK (valor_total >= 0),
  status      TEXT    NOT NULL DEFAULT 'solicitado'
              CHECK (status IN ('solicitado','aceito','recusado','concluido','cancelado')),
  criado_em   TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE avaliacoes (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  plantao_id INTEGER NOT NULL REFERENCES plantoes(id) ON DELETE CASCADE,
  autor      TEXT    NOT NULL CHECK (autor IN ('familia','cuidador')),
  nota       INTEGER NOT NULL CHECK (nota BETWEEN 1 AND 5),
  comentario TEXT,
  criado_em  TEXT    NOT NULL DEFAULT (datetime('now')),
  UNIQUE (plantao_id, autor)
);

CREATE TABLE avisos (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  plantao_id     INTEGER NOT NULL REFERENCES plantoes(id) ON DELETE CASCADE,
  tipo           TEXT    NOT NULL CHECK (tipo IN ('atraso','cancelamento')),
  minutos_atraso INTEGER CHECK (minutos_atraso IS NULL OR minutos_atraso BETWEEN 1 AND 720),
  mensagem       TEXT,
  criado_em      TEXT    NOT NULL DEFAULT (datetime('now')),
  CHECK ((tipo = 'atraso' AND minutos_atraso IS NOT NULL)
      OR (tipo = 'cancelamento' AND minutos_atraso IS NULL))
);

CREATE INDEX idx_avisos_plantao ON avisos (plantao_id, criado_em);

CREATE TABLE registros (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  plantao_id    INTEGER NOT NULL REFERENCES plantoes(id) ON DELETE CASCADE,
  parte         TEXT    NOT NULL CHECK (parte IN ('familia','cuidador')),
  tipo          TEXT    NOT NULL CHECK (tipo IN ('inicio','fim')),
  registrado_em TEXT    NOT NULL,
  UNIQUE (plantao_id, parte, tipo)
);

CREATE TABLE usuarios (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  email       TEXT    NOT NULL UNIQUE,
  senha_hash  TEXT    NOT NULL,
  papel       TEXT    NOT NULL CHECK (papel IN ('familia','cuidador','admin')),
  familia_id  INTEGER REFERENCES familias(id)   ON DELETE CASCADE,
  cuidador_id INTEGER REFERENCES cuidadores(id) ON DELETE CASCADE,
  criado_em   TEXT    NOT NULL DEFAULT (datetime('now')),
  CHECK ((papel = 'familia'  AND familia_id  IS NOT NULL AND cuidador_id IS NULL)
      OR (papel = 'cuidador' AND cuidador_id IS NOT NULL AND familia_id  IS NULL)
      OR (papel = 'admin'    AND familia_id  IS NULL     AND cuidador_id IS NULL))
);

CREATE TABLE sessoes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  token_hash  TEXT    NOT NULL UNIQUE,
  criado_em   TEXT    NOT NULL DEFAULT (datetime('now')),
  expira_em   TEXT    NOT NULL
);

CREATE INDEX idx_sessoes_token ON sessoes (token_hash);

CREATE INDEX idx_cuidadores_busca  ON cuidadores (status_verificacao, cidade, bairro);
CREATE INDEX idx_plantoes_cuidador ON plantoes (cuidador_id, status);
CREATE INDEX idx_plantoes_idoso    ON plantoes (idoso_id, status);
