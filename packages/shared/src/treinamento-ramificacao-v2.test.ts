// A narrativa ramificada do formato 2: a pergunta de cada posição pode ter variantes por rumo da
// história (0 não aderentes = favorável, 1 = tenso, 2+ = crítico). O que se testa aqui:
//  - cenário sem variantes continua IGUAL (linear);
//  - a variante vigente sai só das respostas anteriores (nunca das futuras);
//  - gabarito, reação, efeito de cena, ponte e leitura seguem a variante que o participante viu;
//  - a visão do participante não vaza variantes de perguntas que ainda não chegaram.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { validarEnvelopeV2 } from "./treinamento-importacao-v2.js";
import {
  decisoesV2,
  lerConteudoDoCenario,
  leituraDoCenario,
  perguntaVigenteV2,
  proximaPerguntaV2,
  reacaoV2,
  rumoV2,
  visaoDoParticipanteV2
} from "./treinamento-motor-v2.js";
import { validarCenarioV2, type TreinoCenarioV2 } from "./treinamento-schema-v2.js";

function linear(): TreinoCenarioV2 {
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

/** Alternativas A, B, C onde só `aderente` é a aderente; o texto diz a variante. */
const alternativas = (rotulo: string, aderente: 0 | 1 | 2) =>
  (["A", "B", "C"] as const).map((id, i) => ({
    id,
    texto: `${rotulo} ${id}`,
    reacao: `Reação ${rotulo} ${id}`,
    aderente: i === aderente,
    ...(i === aderente ? { efeito: { mesa: "ok" } } : { efeito: { mesa: "falha" } })
  }));

/** O cenário linear com variantes na pergunta 3 (posição 2) e a aderente de cada variante em outro lugar. */
function ramificado(): TreinoCenarioV2 {
  const base = linear();
  const questions = base.questions.map((q, i) =>
    i === 2
      ? {
          ...q,
          variantes: {
            favoravel: {
              cena: "Escritório calmo.",
              pergunta: "Variante favorável?",
              alternativas: alternativas("fav", 0)
            },
            tenso: {
              cena: "Relógio correndo.",
              pergunta: "Variante tensa?",
              ponte: { A: "tA", B: "tB", C: "tC" },
              alternativas: alternativas("ten", 1)
            }
            // sem "critico": cai na pergunta base
          }
        }
      : q
  );
  const r = validarCenarioV2({ ...base, questions });
  if (!r.ok) throw new Error(JSON.stringify(r.problemas));
  return r.cenario;
}

const aderente = (c: TreinoCenarioV2, i: number, escolhas = {}) =>
  perguntaVigenteV2(c, i, escolhas).alternativas.findIndex((a) => a.aderente);
const errada = (c: TreinoCenarioV2, i: number, escolhas = {}) =>
  perguntaVigenteV2(c, i, escolhas).alternativas.findIndex((a) => !a.aderente);

describe("cenário sem variantes", () => {
  it("a pergunta vigente é sempre a base: nada muda para os 40 atuais", () => {
    const c = linear();
    c.questions.forEach((q, i) => {
      const v = perguntaVigenteV2(c, i, { q1: 0, q2: 1, q3: 2, q4: 0 });
      expect(v.pergunta).toBe(q.pergunta);
      expect(v.alternativas).toBe(q.alternativas);
    });
  });
});

describe("rumo e variante vigente", () => {
  it("rumo: 0 erros = favorável, 1 = tenso, 2+ = crítico (só pelas respostas anteriores)", () => {
    const c = ramificado();
    const certa1 = aderente(c, 0);
    const certa2 = aderente(c, 1);
    expect(rumoV2(c, 2, { q1: certa1, q2: certa2 })).toBe("favoravel");
    expect(rumoV2(c, 2, { q1: errada(c, 0), q2: certa2 })).toBe("tenso");
    expect(rumoV2(c, 2, { q1: errada(c, 0), q2: errada(c, 1) })).toBe("critico");
    // respostas futuras não entram: q3 errada não muda o rumo da posição 2
    expect(rumoV2(c, 2, { q1: certa1, q2: certa2, q3: 2 })).toBe("favoravel");
  });

  it("a pergunta 3 é a variante do rumo; sem a variante do rumo, vale a base", () => {
    const c = ramificado();
    const fav = perguntaVigenteV2(c, 2, { q1: aderente(c, 0), q2: aderente(c, 1) });
    expect(fav.pergunta).toBe("Variante favorável?");
    const ten = perguntaVigenteV2(c, 2, { q1: errada(c, 0), q2: aderente(c, 1) });
    expect(ten.pergunta).toBe("Variante tensa?");
    expect(ten.ponte).toEqual({ A: "tA", B: "tB", C: "tC" });
    // a variante favorável não tem ponte própria: herda a da pergunta base
    expect(fav.ponte).toBe(c.questions[2]!.ponte);
    const crit = perguntaVigenteV2(c, 2, { q1: errada(c, 0), q2: errada(c, 1) });
    expect(crit.pergunta).toBe(c.questions[2]!.pergunta);
  });

  it("sem a pergunta anterior respondida vale a base (não adivinha o rumo)", () => {
    const c = ramificado();
    expect(perguntaVigenteV2(c, 2, { q1: aderente(c, 0) }).pergunta).toBe(c.questions[2]!.pergunta);
  });
});

describe("o gabarito, a reação e a leitura seguem a variante vista", () => {
  it("a decisão da pergunta 3 usa a aderente DA VARIANTE (favorável: A; tensa: B)", () => {
    const c = ramificado();
    const fav = { q1: aderente(c, 0), q2: aderente(c, 1) };
    expect(decisoesV2(c, { ...fav, q3: 0, q4: aderente(c, 3), q5: aderente(c, 4) }).q3).toBe(true);
    expect(decisoesV2(c, { ...fav, q3: 1, q4: aderente(c, 3), q5: aderente(c, 4) }).q3).toBe(false);
    const ten = { q1: errada(c, 0), q2: aderente(c, 1) };
    expect(decisoesV2(c, { ...ten, q3: 1, q4: aderente(c, 3), q5: aderente(c, 4) }).q3).toBe(true);
  });

  it("a reação traz o tom e o EFEITO de cena da alternativa da variante", () => {
    const c = ramificado();
    const fav = { q1: aderente(c, 0), q2: aderente(c, 1) };
    const boa = reacaoV2(c, "q3", 0, fav);
    expect(boa.tone).toBe("good");
    expect(boa.text).toBe("Reação fav A");
    expect(boa.scene).toEqual({ mesa: "ok" });
    const ruim = reacaoV2(c, "q3", 2, fav);
    expect(ruim.tone).toBe("bad");
    expect(ruim.scene).toEqual({ mesa: "falha" });
    // sem efeito autoral, a cena fica vazia (como antes)
    expect(reacaoV2(linear(), "q1", 0).scene).toEqual({});
  });

  it("a leitura (resultado) mostra a pergunta e o que se esperava da variante vista", () => {
    const c = ramificado();
    const escolhas = { q1: errada(c, 0), q2: aderente(c, 1) };
    const leitura = leituraDoCenario({ formato: 2, cenario: c }, escolhas);
    expect(leitura.questions[2]!.prompt).toBe("Variante tensa?");
    expect(leitura.decisions[2]!.procedure).toBe("ten B");
    // sem respostas, a leitura é a base
    expect(leituraDoCenario({ formato: 2, cenario: c }).questions[2]!.prompt).toBe(
      c.questions[2]!.pergunta
    );
  });
});

describe("a próxima pergunta e a visão do participante", () => {
  it("proximaPergunta devolve a variante do rumo, com a ponte ligada à resposta", () => {
    const c = ramificado();
    const p = proximaPerguntaV2(c, "q2", aderente(c, 1), { q1: errada(c, 0) });
    expect(p?.id).toBe("q3");
    expect(p?.prompt).toBe("Variante tensa?");
    expect(p?.ponte).toBe(["tA", "tB", "tC"][aderente(c, 1)]);
    expect(p?.alternatives.map((a) => a.text)).toEqual(["ten A", "ten B", "ten C"]);
    // na última pergunta não há próxima
    expect(proximaPerguntaV2(c, "q5", 0, {})).toBeNull();
  });

  it("a visão só resolve a variante da pergunta cuja anterior já foi respondida", () => {
    const c = ramificado();
    const antes = visaoDoParticipanteV2(c, { q1: errada(c, 0) });
    expect(antes.questions[2]!.prompt).toBe(c.questions[2]!.pergunta); // q2 ainda sem resposta: base
    const depois = visaoDoParticipanteV2(c, { q1: errada(c, 0), q2: aderente(c, 1) });
    expect(depois.questions[2]!.prompt).toBe("Variante tensa?");
    // nenhum gabarito na visão
    expect(JSON.stringify(depois)).not.toContain("aderente");
    expect(JSON.stringify(depois)).not.toContain("Reação");
  });

  it("o conteúdo ramificado passa pelo leitor gravado (jsonb) sem perder as variantes", () => {
    const c = ramificado();
    const lido = lerConteudoDoCenario(JSON.parse(JSON.stringify(c)));
    expect(lido.formato).toBe(2);
    if (lido.formato === 2) expect(lido.cenario.questions[2]!.variantes?.tenso).toBeDefined();
  });
});

describe("validação do contrato", () => {
  it("variante na primeira pergunta é recusada", () => {
    const c = ramificado();
    const q0 = { ...c.questions[0]!, variantes: { tenso: c.questions[2]!.variantes!.tenso! } };
    const r = validarCenarioV2({ ...c, questions: [q0, ...c.questions.slice(1)] });
    expect(r.ok).toBe(false);
  });

  it("variante com 2 aderentes é recusada, com o caminho do problema", () => {
    const c = ramificado();
    const ruim = alternativas("x", 0).map((a) => ({ ...a, aderente: true }));
    const q2 = {
      ...c.questions[2]!,
      variantes: { tenso: { ...c.questions[2]!.variantes!.tenso!, alternativas: ruim } }
    };
    const r = validarCenarioV2({
      ...c,
      questions: c.questions.map((q, i) => (i === 2 ? q2 : q))
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.problemas.some((p) => p.caminho.includes("variantes.tenso"))).toBe(true);
  });
});

const PILOTOS = [
  ["adm-02-piloto", "adm-dois-chefes"],
  ["coo-03-piloto", "coo-esfera-disputada"],
  ["rh-02-piloto", "rh-redemoinho"],
  ["sup-05-piloto", "sup-kanban-3d"]
] as const;

const lerPiloto = (arquivo: string) =>
  JSON.parse(
    readFileSync(resolve(process.cwd(), `../../docs/cenarios-lab-v2/pilotos/${arquivo}.json`), "utf8")
  );

describe.each(PILOTOS)("piloto %s (docs/cenarios-lab-v2/pilotos)", (arquivo, pacote) => {
  it("passa no contrato, tem o seu pacote de cena e variantes nas perguntas de 2 a 5", () => {
    const r = validarCenarioV2(lerPiloto(arquivo));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.cenario.scenePack).toBe(pacote);
    expect(r.cenario.questions[0]!.variantes).toBeUndefined();
    for (const i of [1, 2, 3, 4]) expect(r.cenario.questions[i]!.variantes).toBeDefined();
  });

  it("toda alternativa traz efeito de cena, e o da aderente difere do da errada (sem ramo de enfeite)", () => {
    const r = validarCenarioV2(lerPiloto(arquivo));
    if (!r.ok) throw new Error("piloto inválido");
    const corpos = r.cenario.questions.flatMap((q) => [
      q,
      ...Object.values(q.variantes ?? {}).filter((v) => v !== undefined)
    ]);
    for (const corpo of corpos) {
      for (const a of corpo.alternativas) expect(Object.keys(a.efeito ?? {}).length).toBeGreaterThan(0);
      const certa = corpo.alternativas.find((a) => a.aderente)!;
      for (const errada of corpo.alternativas.filter((a) => !a.aderente))
        expect(errada.efeito).not.toEqual(certa.efeito);
    }
  });

  it("os caminhos mudam de verdade: acertar tudo e errar tudo não mostram as mesmas situações", () => {
    const r = validarCenarioV2(lerPiloto(arquivo));
    if (!r.ok) throw new Error("piloto inválido");
    const c = r.cenario;
    const acerta = (i: number, esc: Record<string, number>) =>
      perguntaVigenteV2(c, i, esc).alternativas.findIndex((a) => a.aderente);
    const erra = (i: number, esc: Record<string, number>) =>
      perguntaVigenteV2(c, i, esc).alternativas.findIndex((a) => !a.aderente);
    const boas: Record<string, number> = {};
    const ruins: Record<string, number> = {};
    for (let i = 0; i < 4; i++) {
      boas[`q${i + 1}`] = acerta(i, boas);
      ruins[`q${i + 1}`] = erra(i, ruins);
    }
    for (const i of [2, 3, 4]) {
      const a = perguntaVigenteV2(c, i, boas);
      const b = perguntaVigenteV2(c, i, ruins);
      expect(a.pergunta).not.toBe(b.pergunta);
      expect(a.cena).not.toBe(b.cena);
    }
  });
});
