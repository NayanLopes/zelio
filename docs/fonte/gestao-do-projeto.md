# Gestão de tempo, escopo e cronograma

**Projeto:** Zelio, marketplace de cuidadores de idosos
**Disciplina:** Projeto Integrado em Engenharia de Software III
**Professora:** Leonara Braz (2026.2, UFC Campus Quixadá)
**Aluno:** Vitor Nayan
**Data:** 26/11/2026, Review Sprint 5

---

## 1. Escopo

O Zelio é um marketplace de contratação: a família busca um cuidador, conversa,
solicita o plantão e avalia depois. O serviço acontece fora do aplicativo. Esse
é o escopo desde a redução de setembro, quando saíram o acompanhamento diário
(RF08), o botão de emergência (RF09) e o histórico de plantões (RF12).

Na sprint 3 entraram três requisitos de segurança do cuidador (RF13, RF14 e
RF15). Os três foram entregues na sprint 5.

### 1.1 Planejado e entregue na sprint 5

| Item planejado | Situação |
|---|---|
| RF13: verificação da família antes de solicitar plantão | Entregue na API e no aplicativo |
| RF14: o cuidador vê a família antes de aceitar | Entregue na API e no aplicativo |
| RF15: registro de início e fim pelas duas partes | Entregue na API e no aplicativo |
| Teste do chat entre dois aparelhos | Preparado: o aplicativo roda no navegador do computador como segundo aparelho |

### 1.2 Mudanças não planejadas

| Mudança | Sprint | Motivo |
|---|---|---|
| Aplicativo mobile | 4 | Antecipado da sprint 5. A Etapa 2 de Programação para Dispositivos Móveis pede o mesmo aplicativo, com entrega em 01/12 |
| Edição e exclusão de idoso na API | 4 | Necessário para a tela de cadastro de idosos |
| Correção de acesso em `GET /plantoes` | 4 | Uma família conseguia listar os plantões de outra |
| API no Render e APK Android | 4 | Demonstração no celular |
| Versão web do aplicativo e CORS na API | 5 | Testar o chat com um celular só |
| Correção da atualização em tempo real | 5 | A lista de plantões deixava de receber avisos depois de uma troca de filtro |

---

## 2. Cronograma

### 2.1 Planejado e realizado

| Data | Entregável | Situação |
|---|---|---|
| 20/08 | Roteiro de coleta de dados | Entregue |
| 27/08 | V1 do documento de arquitetura | Entregue |
| 03/09 | V1 do documento de requisitos | Entregue |
| 10/09 | Protótipo de alta fidelidade | Entregue |
| 24/09 | Sprint Review 1 | Apresentada |
| 08/10 | Sprint Review 2 | Não apresentada |
| 22/10 | V2 de arquitetura, requisitos e protótipo | Entregue em 28/10 |
| 29/10 | Sprint Review 3 | Não apresentada |
| 19/11 | Sprint Review 4, remarcada de 12/11 | Entregue |
| 26/11 | Sprint Review 5 | Entregue |

### 2.2 Atrasos

De 24/09 a 28/10 o projeto ficou parado, porque o tempo foi para a Etapa 1 de
Programação para Dispositivos Móveis. A V2 dos documentos saiu com 6 dias de
atraso e a Sprint Review 2 não foi apresentada.

A Sprint Review 3 não foi apresentada. O incremento dela, a V2 dos documentos, o
RF10 e a separação da API em camadas, está no repositório desde 29/10.

Na sprint 4, de 05/11 a 16/11 não houve commit. Na sprint 5 não houve intervalo
maior que três dias.

### 2.3 Tempo na sprint 4

| Data | Trabalho |
|---|---|
| 05/11 | Autenticação, sessão e autorização por papel na API |
| 16/11 | Aplicativo mobile, edição e exclusão de idoso, correção de acesso, dependência opcional |
| 19/11 | Documentação, publicação da API no Render, APK Android e correções da demonstração |

### 2.4 Tempo na sprint 5

| Data | Trabalho |
|---|---|
| 20/11 | Gestão da sprint 4, URL da API no APK e tempo de espera compatível com o Render |
| 23/11 | Versão web do aplicativo e CORS na API |
| 26/11 | RF13, RF14 e RF15 na API e no aplicativo, correção da atualização em tempo real, documentação |

---

## 3. Próxima sprint

| Sprint | Review | Incremento planejado |
|---|---|---|
| 6 | 03/12 | Fluxo completo testado no celular, da busca à avaliação, incluindo verificação da família e registros; chat testado entre dois aparelhos; versão final dos documentos |

As entregas de Programação para Dispositivos Móveis, em 01/12 e 02/12, caem antes
da review. Como o aplicativo é o mesmo, não entram funcionalidades novas: a
última semana fica para testes no celular, correções e documentação.
