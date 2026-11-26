# Zelio API

API REST do Zelio, um marketplace que conecta famílias a cuidadores de idosos autônomos.

Projeto da disciplina **Programação para Dispositivos Móveis** — Etapa 1.
Prof. Me. Nator Junior Carvalho da Costa · UFC Campus Quixadá · 2026.2

## Como rodar

```bash
npm install
npm run db:reset    # cria o banco e carrega dados de exemplo
npm start           # http://localhost:3000
```

Para desenvolver com recarga automática: `npm run dev`.
Para rodar os testes das regras de negócio: `npm test`.

O banco é um arquivo SQLite (`zelio.db`), criado na primeira execução do `db:reset`.
Não precisa instalar servidor de banco.

> **Sobre o driver.** O projeto usa `better-sqlite3`, declarado como dependência
> opcional. Quando não há binário pronto para a versão do Node e a compilação
> nativa falha, o `npm install` termina mesmo assim e `src/db/driver.js` usa o
> módulo `node:sqlite`, embutido no Node a partir da versão 22.5. A aplicação
> funciona nos dois casos, e a rota `GET /` informa qual driver está em uso.

## Entidades

```
familias ──< idosos ──< plantoes >── cuidadores ──< documentos
                          │                  │
                          └──< avaliacoes    └──< cuidador_especialidades >── especialidades
```

| Entidade | Papel |
|---|---|
| `cuidadores` | Profissional autônomo. Só aparece na busca depois de aprovado. |
| `especialidades` | Condição clínica atendida. Relacionamento N:N com cuidadores. |
| `documentos` | Comprovantes enviados para verificação. |
| `familias` | Quem contrata. Só solicita plantão depois de verificada pelo administrador. |
| `idosos` | Beneficiário do cuidado. Pertence a uma família. |
| `plantoes` | O serviço contratado. Liga um cuidador a um idoso. |
| `avaliacoes` | Nota e comentário após a conclusão. Uma por lado. |
| `avisos` | Atraso ou cancelamento comunicado pelo cuidador durante um plantão aceito. |
| `registros` | Início e fim do plantão, registrados por cada uma das partes. |
| `usuarios` | Credencial de acesso, ligada a uma família, a um cuidador, ou a ninguém no caso do administrador. |
| `sessoes` | Token ativo. Guarda o resumo do token, nunca o token em si. |

## Autenticação

`POST /sessoes` com e-mail e senha devolve um token. Ele vai em todas as outras
chamadas no cabeçalho `Authorization: Bearer <token>` e vale sete dias.
`DELETE /sessoes` encerra a sessão.

Ficam públicas apenas quatro rotas: a raiz, `GET /especialidades`,
`POST /sessoes` e os dois cadastros, `POST /cuidadores` e `POST /familias`.
Qualquer outra sem token responde 401.

Cada usuário tem um papel: `familia`, `cuidador` ou `admin`. O papel decide o
que a rota aceita:

| Ação | Quem pode |
|---|---|
| Aprovar ou reprovar cadastro de cuidador | `admin` (RF11) |
| Mover plantão para `aceito` ou `recusado` | só o cuidador daquele plantão (RN02) |
| Mover plantão para `concluido` ou `cancelado` | qualquer uma das duas partes |
| Avisar atraso ou cancelamento | só o cuidador daquele plantão (RF10) |
| Criar plantão | `familia` |
| Ler ou avaliar um plantão | só quem é parte dele |
| Listar plantões | cada lado vê os seus; `admin` vê todos |
| Editar ou remover idoso | a família responsável, ou `admin` |
| Alterar um cadastro | o dono dele, ou `admin` |

A senha é guardada com `scrypt` e sal sorteado por usuário, usando o módulo
`crypto` do próprio Node. Não há dependência nova para isso. O token é aleatório
e opaco, e no banco fica apenas o seu resumo SHA-256: um vazamento da tabela
`sessoes` não devolve tokens utilizáveis.

Token opaco em tabela foi escolhido no lugar de JWT por ser revogável. `DELETE
/sessoes` apaga a linha e o token morre na hora, o que um JWT não faz sem uma
lista de bloqueio à parte.

## Endpoints

| Método | Rota | O que faz |
|---|---|---|
| GET | `/` | Informações da API |
| GET | `/especialidades` | Lista as especialidades |
| GET | `/cuidadores` | Busca com filtros: `especialidade`, `cidade`, `bairro`, `nota_minima`, `valor_diaria_max`, `incluir_nao_aprovados` |
| GET | `/cuidadores/:id` | Um cuidador, com especialidades e reputação |
| POST | `/cuidadores` | Cadastra. Devolve 201 e `Location` |
| PATCH | `/cuidadores/:id` | Atualiza dados |
| PATCH | `/cuidadores/:id/verificacao` | Administrador aprova ou reprova |
| DELETE | `/cuidadores/:id` | Remove. 409 se houver plantão em aberto |
| GET | `/cuidadores/:id/documentos` | Documentos enviados |
| POST | `/cuidadores/:id/documentos` | Envia documento |
| GET | `/cuidadores/:id/avaliacoes` | Avaliações recebidas |
| GET | `/familias` | Lista famílias |
| GET | `/familias/:id` | Uma família, com seus idosos |
| POST | `/familias` | Cadastra. Aceita `moradores`, quem mora na casa |
| PATCH | `/familias/:id` | Atualiza |
| DELETE | `/familias/:id` | Remove |
| GET | `/familias/:id/idosos` | Idosos da família |
| POST | `/familias/:id/idosos` | Cadastra idoso |
| POST | `/familias/:id/documento` | Família envia o documento com foto e volta para a fila de análise |
| PATCH | `/familias/:id/verificacao` | Administrador aprova ou reprova. 409 ao aprovar sem documento |
| PATCH | `/familias/:id/idosos/:idosoId` | Atualiza nome, idade ou condição |
| DELETE | `/familias/:id/idosos/:idosoId` | Remove. 409 se o idoso já teve plantão |
| POST | `/sessoes` | Entra e devolve o token |
| DELETE | `/sessoes` | Sai e revoga o token |
| GET | `/eu` | Quem é o dono do token |
| GET | `/plantoes` | Filtros: `status`, `cuidador_id`, `idoso_id`, `familia_id`. Família e cuidador recebem só os próprios |
| GET | `/plantoes/:id` | Um plantão, com as transições possíveis |
| POST | `/plantoes` | Família solicita. Nasce `solicitado` |
| PATCH | `/plantoes/:id/status` | Muda o estado, respeitando as transições |
| DELETE | `/plantoes/:id` | Remove. 409 se já concluído |
| GET | `/plantoes/:id/avaliacoes` | Avaliações do plantão |
| POST | `/plantoes/:id/avaliacoes` | Avalia. 409 se não concluído |
| GET | `/plantoes/:id/avisos` | Avisos do plantão, mais recente primeiro |
| POST | `/plantoes/:id/avisos` | Avisa atraso ou cancelamento. 409 se o plantão não estiver `aceito` |
| POST | `/plantoes/:id/registros` | Registra `inicio` ou `fim` pelo lado de quem chama. 409 fora de `aceito`, repetido ou fim antes do início |

O arquivo `requests.http` tem exemplos prontos de cada caso, inclusive os que devem falhar.

## Regras de negócio

As regras estão nos serviços, não nas rotas, e têm teste automatizado.

**RN01 — verificação antes da vitrine.** `GET /cuidadores` só devolve quem tem
`status_verificacao = 'aprovado'`. Solicitar plantão para alguém não aprovado
responde 409.

**RN02 — aceite das duas partes.** O plantão nasce `solicitado`. As transições
são declaradas numa tabela em `src/servicos/plantoes.js`, e qualquer salto fora
dela responde 409 dizendo quais são os caminhos possíveis:

```
solicitado → aceito, recusado, cancelado
aceito     → concluido, cancelado
recusado, concluido, cancelado → (encerrado)
```

**RN03 — avaliação só depois da conclusão.** Avaliar plantão que não está
`concluido` responde 409. Cada lado avalia uma vez, garantido também por
`UNIQUE (plantao_id, autor)` no banco.

**RN06 — família verificada antes de solicitar.** `POST /plantoes` responde 409
quando a família do idoso não está `aprovado`. O administrador só aprova quem já
enviou o documento com foto, e um documento novo devolve a família para a fila.

**RN07 — registro de início e fim.** Só a família e o cuidador do plantão
registram, só com o plantão `aceito`, uma vez cada tipo, e o fim depois do
próprio início. Os registros das duas partes formam o comprovante de que o
serviço ocorreu (RF15).

**O cuidador vê a família antes de aceitar.** Cada plantão traz, no resumo da
família, o bairro, a cidade, quem mora na casa, o estado da verificação e a
reputação, calculada só com as notas dadas por cuidadores. Telefone e e-mail
ficam fora do resumo (RF14).

**RN05 — aviso só em plantão aceito.** Antes do aceite não existe compromisso a
quebrar, e depois de encerrado não há mais o que avisar. Avisar fora do estado
`aceito` responde 409.

O aviso de cancelamento não é só recado: ele encerra o plantão, e faz isso
chamando a mesma máquina de estados da RN02, em vez de escrever direto na tabela.
A resposta devolve o aviso e o plantão já no novo estado. Avisos de um plantão vêm
junto dele em `GET /plantoes`, para que a lista da família mostre o destaque sem
uma segunda requisição por item.

**O preço é do servidor.** `valor_total` é calculado a partir da tabela do cuidador
e do período. Se o cliente mandar `valor_total`, o campo é ignorado.

**Agenda sem sobreposição.** Um cuidador não recebe duas solicitações para períodos
que se cruzam.

## Códigos de status

| Código | Quando |
|---|---|
| 200 | Consulta ou atualização bem-sucedida |
| 201 | Recurso criado, com cabeçalho `Location` |
| 204 | Remoção bem-sucedida, sem corpo |
| 400 | Dados inválidos. O corpo traz `detalhes` com o problema de cada campo |
| 401 | Sem token, token inválido ou sessão expirada |
| 403 | Autenticado, mas sem direito sobre aquele recurso |
| 404 | Recurso ou rota inexistente |
| 409 | Conflito com uma regra de negócio ou com o estado atual |
| 500 | Erro não previsto |

Erro sempre responde `{ "erro": "..." }`, e `400` acrescenta `detalhes`:

```json
{
  "erro": "Dados invalidos",
  "detalhes": { "email": "deve ser um e-mail valido", "valor_diaria": "e obrigatorio" }
}
```

## Organização

```
src/
  server.js              sobe o servidor
  app.js                 monta o Express e a ordem dos middlewares
  rotas/                 HTTP: lê a requisição, valida a forma, devolve resposta
  servicos/              regras de negócio — nenhuma linha de SQL
  repositorios/          acesso ao banco — todo o SQL do sistema
  middlewares/
    validacao.js         validação declarativa, campo a campo
    autenticacao.js      resolve o token e guarda as rotas por papel
    erros.js             404 e tratador central de erros
  erros/AppError.js      erro com código HTTP
  db/
    driver.js            adaptador entre better-sqlite3 e node:sqlite
    schema.sql           tabelas, chaves estrangeiras e CHECKs
    seed.js              recria o banco com dados de exemplo
testes/regras.test.js    29 testes das regras de negócio
requests.http            exemplos de requisição
```

São três camadas, e cada requisição atravessa as três na mesma ordem:

```
rotas/  →  servicos/  →  repositorios/  →  banco
   ↑           ↑              ↑
 HTTP       regras           SQL
```

O que cada uma pode e não pode fazer:

| Camada | Conhece | Não conhece |
|---|---|---|
| `rotas` | `req`, `res`, códigos de status, quem está chamando | regra de negócio, SQL |
| `servicos` | regras, outros serviços, repositórios | `req`, `res`, SQL |
| `repositorios` | SQL e o formato das tabelas | regra de negócio, HTTP |

Duas consequências práticas:

**Os testes não sobem o servidor.** Eles chamam os serviços diretamente, com o
banco em memória. É por isso que a suíte roda em menos de um segundo.

**Trocar de banco mexe em uma pasta só.** O ADR-09 escolheu SQLite para o MVP
com PostgreSQL como alvo. Essa troca mexe em `repositorios/`, e os testes das
regras continuam valendo sem alteração — é exatamente o que torna a decisão
reversível.

Um detalhe da divisão: **repositório não lança `AppError`**. Quando não encontra,
devolve `undefined`. Transformar ausência em 404 é decisão do serviço, porque
"não encontrado" é resposta de aplicação e não de armazenamento.

## Documentos relacionados

- [`../docs/proposta-mobile.md`](../docs/proposta-mobile.md) — problema, público-alvo,
  funcionalidades e entidades
- [`../docs/telas-e-endpoints.md`](../docs/telas-e-endpoints.md) — telas do aplicativo,
  fluxo de navegação e o endpoint que cada tela chama
- [`../prototipo/index.html`](../prototipo/index.html) — protótipo navegável das telas
