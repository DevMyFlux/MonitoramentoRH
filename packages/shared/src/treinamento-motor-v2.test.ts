// O motor do formato 2: puro e determinístico. Aderência por contagem, ponte pela resposta anterior,
// faixa do encerramento e, principalmente, o que a visão do participante NÃO pode mostrar.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { validarCenarioImportado } from "./treinamento-importacao.js";
import { validarEnvelopeV2 } from "./treinamento-importacao-v2.js";
import {
  TREINO_V2_SCENE_PACK,
  decisoesV2,
  desfechoV2,
  faixaV2,
  lerConteudoDoCenario,
  leituraDoCenario,
  ponteDaProximaV2,
  reacaoV2,
  treinoV2IdDaPergunta,
  visaoDoParticipanteV2
} from "./treinamento-motor-v2.js";
import { TreinoErroDoMotor } from "./treinamento-motor.js";
import type { TreinoCenarioV2 } from "./treinamento-schema-v2.js";

function primeiroCenario(): TreinoCenarioV2 {
  const envelope = JSON.parse(
    readFileSync(
      resolve(process.cwd(), "../../docs/cenarios-lab-v2/cenarios_leadership.json"),
      "utf8"
    )
  );
  const relatorio = validarEnvelopeV2(envelope);
  if (!relatorio.ok) throw new Error("envelope recusado");
  const item = relatorio.itens[0];
  if (!item?.ok) throw new Error("primeiro cenário recusado");
  return item.cenario;
}

/** As escolhas: todas aderentes, ou todas a primeira alternativa que NÃO é a aderente. */
const escolhasAderentes = (c: TreinoCenarioV2, quantas = 5) =>
  Object.fromEntries(
    c.questions
      .slice(0, quantas)
      .map((q, i) => [treinoV2IdDaPergunta(i), q.alternativas.findIndex((a) => a.aderente)])
  );
const escolhasErradas = (c: TreinoCenarioV2) =>
  Object.fromEntries(
    c.questions.map((q, i) => [
      treinoV2IdDaPergunta(i),
      q.alternativas.findIndex((a) => !a.aderente)
    ])
  );

describe("decisões e faixa", () => {
  it("cada pergunta vira uma 'decisão' (q1 a q5): cumprida quando a escolha é a aderente", () => {
    const c = primeiroCenario();
    expect(Object.values(decisoesV2(c, escolhasAderentes(c)))).toEqual([
      true,
      true,
      true,
      true,
      true
    ]);
    expect(Object.values(decisoesV2(c, escolhasErradas(c)))).toEqual([
      false,
      false,
      false,
      false,
      false
    ]);
  });

  it("exige as 5 respostas e recusa alternativa fora de 0 a 2", () => {
    const c = primeiroCenario();
    expect(() => decisoesV2(c, escolhasAderentes(c, 4))).toThrow(TreinoErroDoMotor);
    expect(() => decisoesV2(c, { ...escolhasAderentes(c), q3: 3 })).toThrow(TreinoErroDoMotor);
    expect(() => decisoesV2(c, { ...escolhasAderentes(c), q3: -1 })).toThrow(TreinoErroDoMotor);
  });

  it("a faixa sai da contagem: 4-5 alto, 2-3 médio, 0-1 baixo (e respeita faixas do conteúdo)", () => {
    const c = primeiroCenario();
    expect([5, 4, 3, 2, 1, 0].map((n) => faixaV2(c, n))).toEqual([
      "alto",
      "alto",
      "medio",
      "medio",
      "baixo",
      "baixo"
    ]);
    const outra = { ...c, faixas: { altoMin: 5, medioMin: 3 } };
    expect([5, 4, 3, 2].map((n) => faixaV2(outra, n))).toEqual(["alto", "medio", "medio", "baixo"]);
  });

  it("o desfecho tem um resultado só, com o texto do encerramento e o nível da faixa", () => {
    const c = primeiroCenario();
    const alto = desfechoV2(c, decisoesV2(c, escolhasAderentes(c)));
    expect(alto.events).toEqual([]);
    expect(alto.outcomes).toHaveLength(1);
    expect(alto.outcomes[0]).toMatchObject({ nivel: "ok", texto: c.encerramento.alto });
    const baixo = desfechoV2(c, decisoesV2(c, escolhasErradas(c)));
    expect(baixo.outcomes[0]).toMatchObject({ nivel: "bad", texto: c.encerramento.baixo });
    const q = escolhasAderentes(c);
    q.q4 = q.q4 === 0 ? 1 : 0; // erra duas: 3 de 5
    q.q5 = q.q5 === 0 ? 1 : 0;
    const medio = desfechoV2(c, decisoesV2(c, q));
    expect(medio.outcomes[0]).toMatchObject({ nivel: "warn", texto: c.encerramento.medio });
  });
});

describe("reação e ponte", () => {
  it("a reação é a da alternativa escolhida, com tom pelo que ela cumpre", () => {
    const c = primeiroCenario();
    const q = c.questions[0]!;
    const boa = q.alternativas.findIndex((a) => a.aderente);
    const ruim = q.alternativas.findIndex((a) => !a.aderente);
    expect(reacaoV2(c, "q1", boa)).toMatchObject({
      tone: "good",
      text: q.alternativas[boa]!.reacao
    });
    expect(reacaoV2(c, "q1", ruim)).toMatchObject({
      tone: "bad",
      text: q.alternativas[ruim]!.reacao
    });
    expect(() => reacaoV2(c, "q9", 0)).toThrow(TreinoErroDoMotor);
    expect(() => reacaoV2(c, "q1", 3)).toThrow(TreinoErroDoMotor);
  });

  it("a ponte da próxima pergunta é a ligada à alternativa respondida; na última não há próxima", () => {
    const c = primeiroCenario();
    for (const [indice, id] of (["A", "B", "C"] as const).entries())
      expect(ponteDaProximaV2(c, "q1", indice)).toBe(c.questions[1]!.ponte![id]);
    expect(ponteDaProximaV2(c, "q4", 2)).toBe(c.questions[4]!.ponte!.C);
    expect(ponteDaProximaV2(c, "q5", 0)).toBeNull();
  });
});

describe("a visão do participante (o que sai antes de responder)", () => {
  it("não traz gabarito, reação nem ponte de pergunta ainda não liberada", () => {
    const c = primeiroCenario();
    const visao = visaoDoParticipanteV2(c, {});
    const texto = JSON.stringify(visao);
    // Nada de campos de gabarito.
    // Pelo NOME do campo: o texto de uma alternativa pode conter a palavra "aderente".
    expect(texto).not.toContain('"aderente"');
    expect(texto).not.toContain('"reacao"');
    expect(texto).not.toContain('"encerramento"');
    // As reações e o encerramento do arquivo não aparecem.
    for (const q of c.questions)
      for (const a of q.alternativas) expect(texto).not.toContain(a.reacao);
    for (const t of Object.values(c.encerramento)) expect(texto).not.toContain(t);
    // Nenhuma ponte sem resposta anterior.
    expect(visao.questions.map((q) => q.ponte)).toEqual([null, null, null, null, null]);
    for (const q of c.questions.slice(1))
      for (const p of Object.values(q.ponte!)) expect(texto).not.toContain(p);
    expect(visao.questions[0]!.alternatives).toEqual(
      c.questions[0]!.alternativas.map((a, indice) => ({ indice, text: a.texto }))
    );
  });

  it("libera só a ponte ligada à resposta dada, e só da pergunta seguinte", () => {
    const c = primeiroCenario();
    const visao = visaoDoParticipanteV2(c, { q1: 1, q2: 2 });
    expect(visao.questions.map((q) => q.ponte)).toEqual([
      null,
      c.questions[1]!.ponte!.B,
      c.questions[2]!.ponte!.C,
      null,
      null
    ]);
    const texto = JSON.stringify(visao);
    expect(texto).not.toContain(c.questions[1]!.ponte!.A);
    expect(texto).not.toContain(c.questions[1]!.ponte!.C);
  });
});

describe("leitura comum e despacho por formato", () => {
  it("a leitura do formato 2 dá decisões (uma por pergunta) e perguntas, como as telas de leitura esperam", () => {
    const c = primeiroCenario();
    const leitura = leituraDoCenario({ formato: 2, cenario: c });
    expect(leitura).toMatchObject({
      slug: c.slug,
      title: c.title,
      publico: c.publico,
      scenePack: TREINO_V2_SCENE_PACK
    });
    expect(leitura.decisions).toHaveLength(5);
    expect(leitura.decisions[0]).toEqual({
      id: "q1",
      label: c.questions[0]!.pergunta,
      procedure: c.questions[0]!.alternativas.find((a) => a.aderente)!.texto
    });
    expect(leitura.questions[2]!.alternatives).toHaveLength(3);
  });

  it("lerConteudoDoCenario despacha pelo discriminador e recusa conteúdo inválido", () => {
    const c = primeiroCenario();
    expect(lerConteudoDoCenario(JSON.parse(JSON.stringify(c))).formato).toBe(2);
    expect(() => lerConteudoDoCenario({ formato: 2, slug: "x" })).toThrow();
    expect(() => lerConteudoDoCenario({ slug: "x" })).toThrow();
  });

  it("o formato 1 segue pelo mesmo ponto, sem mudar", () => {
    const arquivo = resolve(
      process.cwd(),
      "../../docs/cenarios-lab/administrativo-geral-adm-agenda-conflito.json"
    );
    const importado = validarCenarioImportado(JSON.parse(readFileSync(arquivo, "utf8")));
    if (!importado.ok) throw new Error("fixture do formato 1 recusada");
    const lido = lerConteudoDoCenario(JSON.parse(JSON.stringify(importado.cenario)));
    expect(lido.formato).toBe(1);
    const leitura = leituraDoCenario(lido);
    expect(leitura.formato).toBe(1);
    expect(leitura.decisions).toHaveLength(5);
    expect(leitura.questions[0]!.alternatives).toHaveLength(4);
  });
});
