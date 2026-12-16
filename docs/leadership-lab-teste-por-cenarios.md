# Leadership Lab: o teste por cenários

O teste do Lab é uma **trilha de cenários** de treinamento (3 por padrão), escolhidos pelo servidor a
partir do **público** da conta. Não há IA no caminho de quem responde. O teste de situações A/B/C
conduzido pela IA continua no código, atrás de uma chave, para reverter.

## Modo e configuração

| Variável             | Valor                           | Efeito                                              |
| -------------------- | ------------------------------- | --------------------------------------------------- |
| `LAB_TESTE_MODO`     | `cenarios` (padrão) ou `legado` | `cenarios`: a trilha. `legado`: as situações da IA. |
| `LAB_TESTE_CENARIOS` | inteiro de 1 a 10 (padrão 3)    | Quantos cenários compõem um teste.                  |
| `LAB_TESTE_FORMATO`  | `1` (padrão) ou `2`             | O formato dos cenários servidos (veja abaixo).      |

**Formato dos cenários.** O formato 1 é o dos 40 cenários de `docs/cenarios-lab/` (4 alternativas, cena
animada, acontecimentos e resultados). O formato 2 é o dos 40 cenários de `docs/cenarios-lab-v2/` (3
alternativas, no Palco animado do pacote de cena (a câmera e os objetos reagem ao tom da resposta), 1 aderente por pergunta, ponte pela resposta anterior, encerramento por faixa de
aderentes; só cartão de texto). Uma trilha usa **um formato só**, o do ambiente: um cenário aprovado do
outro formato **não é servido**. Por isso aprovar cenários do formato 2 não muda nada para os
participantes até `LAB_TESTE_FORMATO=2` ser ligado (e voltar a `1` desfaz). No formato 2, a aderência
é `aderentes ÷ 5 × 100` e a faixa do encerramento sai da contagem (4–5 alto, 2–3 médio, 0–1 baixo, ou
o `faixas` do próprio cenário). O cenário do formato 2 não pode ser atribuído a uma turma de
Treinamentos (409 `TREINO_FORMATO_SO_NO_LAB`).

O painel (`GET /leadership-lab/painel`) informa `modoDoTeste`, e a tela escolhe a trilha ou o legado.
Em `cenarios`, `POST /sessoes` (teste da IA) responde 409 `LAB_MODO_CENARIOS`; em `legado`, a trilha
responde 409 `LAB_MODO_LEGADO`. O módulo do Lab continua dependendo de `LAB_IA_URL` (ou do modo
demonstração) para ligar, mesmo no modo por cenários.

## Quem faz o teste e com que origem

Todo perfil faz o próprio teste, desde que a conta esteja ligada a um colaborador (participante do Lab).

| Perfil         | Origem do resultado | Público                              |
| -------------- | ------------------- | ------------------------------------ |
| COMUM          | `participante`      | o da regra do cadastro (não escolhe) |
| DEV, ADMIN, RH | `interno`           | o da regra, ou o que escolherem      |

Resultado `interno` serve para validar e demonstrar: **não entra** em métrica, revisão nem comparação de
participantes (o filtro está nas consultas do servidor). Pode ser lido pelo dono, pelo RH, pelo ADMIN e
pelo DEV; nenhum COMUM o lê.

### Público da conta (nível de governança + área)

| Nível       | Área                         | Público                      |
| ----------- | ---------------------------- | ---------------------------- |
| supervisor  | Manutenção ou Administrativo | `supervisor-manutencao-adm`  |
| coordenador | Administrativo               | `coordenador-administrativo` |
| qualquer    | RH                           | `rh`                         |
| assistente  | Administrativo e demais      | `administrativo-geral`       |

Fora da tabela (por exemplo, coordenador de Compras), vale o nível: supervisor →
`supervisor-manutencao-adm`; coordenador e diretoria → `coordenador-administrativo`; assistente →
`administrativo-geral`. A tabela editável fica para a configuração (Fase 7). Conta COMUM sem cargo,
nível e área não inicia (`LAB_CADASTRO_INCOMPLETO`).

### Perfis com conteúdo próprio (área + cargo)

Antes da tabela acima, o servidor olha o **cargo**. Se área e cargo baterem com um perfil abaixo, a
pessoa recebe os cenários dele (um fácil, um médio e um difícil, em `docs/cenarios-lab-perfis/`).

| Área           | O cargo menciona                              | Público                       |
| -------------- | --------------------------------------------- | ----------------------------- |
| RH             | conformidade, SST ou segurança do trabalho    | `consultoria-trabalhista-sst` |
| Operacional    | dados                                         | `analise-dados-operacional`   |
| Comercial      | negócios, comercial, vendas ou vendedor       | `comercial-negocios`          |
| Administrativo | auxiliar administrativo                       | `apoio-administrativo`        |

Se o perfil ainda não tiver cenário aprovado no ambiente, vale a tabela geral (a pessoa não fica sem
teste). Para publicar: em Configuração de treinamentos, importar `docs/cenarios-lab-perfis-importar.json`
e aprovar em lote. As atividades de cada cargo orientaram a escrita; o cadastro não tem um campo de
atividades. Os textos são **exemplo** até a área responsável validar.

## Como o servidor monta e protege a trilha

- Escolhe cenários **aprovados** do público, **sem repetir** os já concluídos pela pessoa. Para o
  participante (COMUM) isso é absoluto: se restam menos cenários inéditos que o tamanho do teste, a
  trilha sai mais curta; se não resta nenhum, o teste não abre (`LAB_TODOS_CONCLUIDOS`, motivo
  `todos-concluidos`) até haver conteúdo novo aprovado. Só o teste interno da equipe (DEV, ADMIN, RH)
  recomeça pelos feitos há mais tempo. Nunca repete um cenário na mesma trilha.
- **Nunca envia o gabarito** (`taken`, `beat`, regras, procedimentos). Cada resposta devolve só a reação
  da alternativa escolhida; o gabarito aparece no resultado, depois de concluir.
- Uma trilha em andamento por pessoa (índice único parcial). Iniciar de novo retoma; recarregar a página
  retoma na primeira pergunta sem resposta.
- Responder é idempotente: a mesma alternativa devolve o mesmo; outra para a mesma pergunta é 409.
  Respostas não mudam nem somem (gatilho no banco).
- Ao concluir cada cenário, o servidor calcula o desfecho com o motor de `packages/shared`. Ao concluir o
  último, grava o `resultado` do Lab: **aderência** = % de decisões cumpridas; **agilidade** compara o
  tempo de cada resposta com 60 s (referência); `experimental` enquanto houver texto de EXEMPLO.

## Rotas (prefixo `/api/v1/leadership-lab`)

| Rota                             | O que faz                                                           |
| -------------------------------- | ------------------------------------------------------------------- |
| `GET /teste/proxima`             | A trilha em andamento (com respostas dadas) ou o que iniciar faria. |
| `POST /teste`                    | Inicia (ou retoma). `{ publico? }` só para DEV, ADMIN e RH.         |
| `POST /teste/:id/respostas`      | Uma pergunta: `{ perguntaId, alternativa }` → só a reação.          |
| `POST /teste/:id/concluir`       | Conclui o cenário, abre o próximo ou fecha o teste.                 |
| `GET /teste/:sessaoId/resultado` | Resultado por cenários (também em `GET /sessoes/:id/resultado`).    |

## Dados

Migração `0024_lab_teste_cenarios` (aditiva, com `down.sql`): `sessao.modo` aceita `cenarios`;
`sessao.origem` e `sessao.publico`; tabelas `leadership_lab.tentativa_cenario` e `resposta_cenario`.

## Configuração (`/treinamentos/config`)

ADMIN e DEV editam; o RH só lê (lista, regras, quantidades e prévia). A API confere o perfil em toda
chamada. Tudo grava `AuditLog`.

- **Lista de cenários:** título, público, área, situação (rascunho, em revisão, aprovado), versão e
  última alteração. "Enviar para revisão" leva o rascunho a `em_revisao`; aprovar congela a versão.
- **Editor de JSON:** valida ao vivo com o mesmo schema do servidor e mostra os erros por caminho
  (`questions.2.alternatives.1.beat.title`). Aceita o formato do sistema e o do pacote do Lab. Pré-visualiza
  no Palco sem gravar resultado. Editar um cenário aprovado cria uma nova versão em rascunho.
- **Importar, exportar e aprovar em lote:** vários arquivos .json (um cenário ou uma lista cada), com
  relatório por arquivo e por cenário; tudo entra como rascunho. Exporta os selecionados. "Aprovar em lote"
  aprova a versão mais nova dos selecionados, com relatório por item.
- **Regra de público** (`treinamentos.regra_publico`): nível + área → público, ativa ou não. Vale a mais
  específica (nível e área, depois só a área, depois só o nível); em empate, a de cima. Os padrões da
  seção de contas entram como linhas iniciais; sem regra que sirva, vale o padrão do código.
- **Quantidade de cenários** (`treinamentos.teste_config`): por público e, se quiser, por turma (a da turma
  vale no lugar da do público). Sem linha, vale `LAB_TESTE_CENARIOS` (3).

Rotas (`/api/v1/treinamentos`): `POST /cenarios/:id/revisao`, `POST /cenarios/aprovar-em-lote`,
`GET|PUT /configuracao/regras`, `GET|PUT /configuracao/quantidades`, além das de cenários e importação.
Migração `0025_treinamentos_configuracao` (aditiva, com `down.sql`).

## Acompanhamento unificado (`/lab/rh/acompanhamento`)

Uma tela só para RH, ADMIN e DEV (substitui o antigo "Acompanhamento de treinamentos"; `/treinamentos/rh`
redireciona para cá). Rotas `GET /api/v1/leadership-lab/acompanhamento/...`:

| Rota                               | O que devolve                                                                                                                                                            |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `resumo`                           | totais, funil (cadastrados → iniciaram → concluíram), por turma, por público, testes internos à parte e as opções dos filtros                                            |
| `pessoas`                          | cada pessoa com turmas, nível, área e o último teste                                                                                                                     |
| `pessoas/:id`                      | a linha do tempo da pessoa: por cenário, as 5 decisões (cumpriu ou não), os desfechos, as alternativas escolhidas, os tempos, as contestações e a comparação com o grupo |
| `cenarios`                         | por cenário e versão: decisões mais descumpridas e alternativas mais escolhidas                                                                                          |
| `exportar?visao=sessoes\|cenarios` | CSV (`;`, vírgula decimal, BOM) com os **mesmos filtros e a mesma visibilidade**                                                                                         |

Filtros (todas as rotas): `turmaId`, `publico`, `nivel`, `areaId`, `de`, `ate` (AAAA-MM-DD) e `status`
(`em_andamento` ou `concluida`). Eles vão na URL da tela, que dá para compartilhar.

- **Quem vê o quê.** DEV e ADMIN leem tudo; o RH, só as pessoas das turmas **ativas** que acompanha (fora
  disso, 404 igual a "não existe"; filtrar por turma alheia devolve vazio). Quem faz o teste (COMUM) recebe
  403: só vê o próprio resultado, na tela do Lab. A matriz tem as ações `acompanhamento:ler` e
  `acompanhamento:exportar` (curador e administrador, escopo "turma"; para ADMIN e DEV o escopo é todos).
- **Teste interno.** Sessões com origem `interno` (DEV, ADMIN e RH testando) nunca entram em média, funil
  nem comparação com o grupo: aparecem só como contagem à parte. A comparação com o grupo usa apenas
  participantes (COMUM) do mesmo público que quem pergunta enxerga, com teste concluído e válido.
- **Teste anulado.** Se a contestação foi deferida (abaixo), a sessão continua visível, marcada, mas sai das
  médias e dos totais de concluídos.
- A lista de pessoas tem teto de 500 (a tela avisa quando é cortada).
- A exportação não grava auditoria (não há ação `EXPORT` no enum do banco); isso fica como decisão a rever.

## Contestações: análise, decisão e nova tentativa

Estados (valor gravado → nome na tela): `pendente` → **Aberta**, `em_analise` → **Em análise**, `aceita` →
**Deferida**, `rejeitada` → **Indeferida**. Quem decide: o RH (das turmas dele), ADMIN e DEV. Nunca a
própria contestação (404).

- `POST /contestacoes/:id/analise`: aberta → em análise (só a partir de "aberta"; repetir é 409).
- `POST /contestacoes/:id/decisao`: `{ decisao: "aceita"|"rejeitada", nota }`, a partir de aberta ou em
  análise. A justificativa (`nota`) é **obrigatória** (a API recusa em branco e o banco também, por
  `ck_contestacao_justificativa`). O participante vê o estado e a justificativa, nunca quem decidiu.
- **Deferir** grava `leadership_lab.resultado.contestacao_deferida_em`. O resultado original **não é
  alterado nem apagado**; a marca faz a trilha deixar de contar aquela sessão no limite do dia
  (`LAB_LIMITE_TESTES_DIA`) e nos cenários "já feitos", então a pessoa pode refazer o teste.
  **Indeferir** só registra a decisão.
- Auditoria: `CREATE` (contestar), `UPDATE` (análise) e `APPROVE`/`REJECT` (decisão, com
  `liberaNovaTentativa`); o texto da justificativa não vai para o log.
- Migração `0026_lab_contestacao_analise` (aditiva, com `down.sql`): status `em_analise`, colunas
  `analise_por`/`analise_em`, `resultado.contestacao_deferida_em`. O deferimento só afeta a trilha de
  cenários; o teste antigo (legado) não usa a marca.

## Menu

O COMUM só tem o Leadership Lab. `/treinamentos`, `/colaboradores` e `/escalas` o levam para o Lab na
web; o fechamento das rotas antigas de Treinamentos na API fica para a Fase 9.

## Testes

Integração com banco real (`trilha/trilha.integration.test.ts`), tela (`lab-trilha-page.test.tsx`) e o
fluxo por teclado no Chromium: `LAB_E2E=1 pnpm --filter @my-flux/api test:e2e`
(`leadership-lab/e2e/trilha.e2e.test.ts`). O acompanhamento e as contestações têm integração própria
(`acompanhamento/acompanhamento.integration.test.ts`) e testes de tela (`lab-acompanhamento.test.tsx`).

## Rampa de dificuldade (formato 2)

Cada cenário do formato 2 traz `dificuldade`: **1 = comum, 2 = média, 3 = difícil** (opcional; sem ele, vale 2). A trilha sobe de nível a cada cenário: com 3 cenários, o 1º é comum, o 2º médio e o 3º difícil.

- **Escolha** (`apps/api/src/modules/leadership-lab/trilha/rampa.ts`): cada posição tem um nível-alvo (3 cenários: 1, 2, 3; 1 cenário: 1; 2: 1 e 3). Os inéditos vêm antes dos já feitos; entre os candidatos vale o nível mais perto do alvo (empate: sorteio nos inéditos, o feito há mais tempo nos já feitos). Se faltar cenário do nível-alvo, a trilha usa o mais próximo e **sai sempre em ordem crescente de nível**.
- **Formato 1:** não muda. Sem nível, todos valem 2 e a escolha é a de sempre.
- **O nível não vai ao navegador** e **não pesa na nota**: a aderência continua sendo aderentes ÷ 5 × 100.
- **Atribuição de nível:** em `docs/cenarios-lab-v2/cenarios_leadership.json` (campo `dificuldade`); a classificação e os critérios estão em `scripts/vies/dificuldade.mjs`. Distribuição atual: por público, 3 comuns, 4 médios e 3 difíceis.
- O validador de importação (`node scripts/importar-cenarios-v2.mjs <arquivo>`) mostra a distribuição por público e avisa quando falta algum nível.
