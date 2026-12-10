// Os 40 cenários do formato 2 (docs/cenarios-lab-v2): importação, validação e fidelidade ao arquivo.
// Lê o arquivo real: se alguém mexer num cenário e quebrar uma regra, o teste acusa o item e o caminho.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  PUBLICO_DO_PACOTE_V2,
  adaptarCenarioDoPacoteV2,
  ehCenarioDoFormato2,
  validarCenarioDeQualquerFormato,
  validarCenarioV2Importado,
  validarEnvelopeV2
} from "./treinamento-importacao-v2.js";
import { treinoPublicos } from "./treinamento-schema.js";

type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const lerJson = (caminho: string) =>
  JSON.parse(readFileSync(resolve(process.cwd(), caminho), "utf8")) as Obj;
const envelope = () => lerJson("../../docs/cenarios-lab-v2/cenarios_leadership.json");
const primeiro = () => structuredClone(envelope().cenarios[0]) as Obj;

describe("os 40 cenários do formato 2 (docs/cenarios-lab-v2)", () => {
  it("o envelope tem 40 itens, 10 por público, e todos passam no validador", () => {
    const relatorio = validarEnvelopeV2(envelope());
    expect(relatorio.ok).toBe(true);
    if (!relatorio.ok) return;
    const ruins = relatorio.itens.filter((i) => !i.ok);
    expect(ruins.map((i) => (i.ok ? "" : `${i.slug}: ${JSON.stringify(i.problemas)}`))).toEqual([]);
    expect(relatorio.validos).toBe(40);
    const publicos = relatorio.itens.map((i) => (i.ok ? i.cenario.publico : ""));
    for (const publico of treinoPublicos.slice(0, 4))
      expect(
        publicos.filter((p) => p === publico),
        publico
      ).toHaveLength(10);
    expect(new Set(relatorio.itens.map((i) => i.slug)).size).toBe(40);
  });

  it("nenhum texto é alterado: alternativas, reações, pontes e encerramento saem iguais ao arquivo", () => {
    const origem = envelope().cenarios as Obj[];
    const relatorio = validarEnvelopeV2(envelope());
    if (!relatorio.ok) throw new Error("envelope recusado");
    relatorio.itens.forEach((item, i) => {
      if (!item.ok) throw new Error(`${item.slug} recusado`);
      const c = item.cenario;
      const bruto = origem[i] as Obj;
      expect(c.slug).toBe(String(bruto.id).toLowerCase());
      expect(c.title).toBe(bruto.titulo);
      expect(c.intro).toBe(bruto.introducao);
      expect(c.encerramento).toEqual(bruto.encerramento);
      expect(c.exemplo).toBe(true);
      expect(c.publico).toBe(PUBLICO_DO_PACOTE_V2[bruto.publico as string]);
      c.questions.forEach((q, k) => {
        const p = bruto.perguntas[k] as Obj;
        expect(q.cena).toBe(p.cena);
        expect(q.pergunta).toBe(p.pergunta);
        if (k === 0) expect(q.ponte).toBeUndefined();
        else expect(q.ponte).toEqual({ A: p.ponte[0], B: p.ponte[1], C: p.ponte[2] });
        q.alternativas.forEach((a, j) => {
          const b = p.alternativas[j] as Obj;
          expect([a.id, a.texto, a.reacao, a.aderente]).toEqual([b.id, b.t, b.c, b.a]);
        });
      });
    });
  });

  it("o pacote está reequilibrado: nenhum cenário traz o aviso de tamanho", () => {
    const relatorio = validarEnvelopeV2(envelope());
    if (!relatorio.ok) throw new Error("envelope recusado");
    expect(relatorio.itens.filter((i) => i.ok && i.avisos.length > 0)).toEqual([]);
    expect(relatorio.invalidos).toBe(0);
  });

  it("o aviso de tamanho continua sendo aviso (não bloqueia) quando a certa é sempre a maior", () => {
    const bruto = structuredClone((envelope().cenarios as Obj[])[0]) as Obj;
    for (const p of bruto.perguntas as Obj[])
      for (const a of p.alternativas as Obj[])
        if (a.a) a.t = `${a.t} ${"e ainda explicar o motivo ".repeat(4)}`;
    const r = validarCenarioV2Importado(bruto);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.avisos[0]).toMatchObject({ codigo: "aderente-mais-longa" });
  });

  it("todo cenário tem dificuldade (1 a 3) e cada público cobre os três níveis, 3 comuns / 4 médios / 3 difíceis", () => {
    const porPublico = new Map<string, number[]>();
    for (const bruto of envelope().cenarios as Obj[]) {
      const r = validarCenarioV2Importado(bruto);
      if (!r.ok) throw new Error("cenário recusado");
      expect([1, 2, 3]).toContain(r.cenario.dificuldade);
      porPublico.set(r.cenario.publico, [...(porPublico.get(r.cenario.publico) ?? []), r.cenario.dificuldade!]);
    }
    expect(porPublico.size).toBe(4);
    for (const niveis of porPublico.values())
      expect([1, 2, 3].map((n) => niveis.filter((x) => x === n).length)).toEqual([3, 4, 3]);
  });
});

describe("adaptação e validação de um cenário do pacote", () => {
  it("deriva a área do público", () => {
    const porPublico = new Map<string, string>();
    for (const bruto of envelope().cenarios as Obj[]) {
      const r = validarCenarioV2Importado(bruto);
      if (r.ok) porPublico.set(r.cenario.publico, r.cenario.area);
    }
    expect(Object.fromEntries(porPublico)).toEqual({
      "administrativo-geral": "gestao",
      "coordenador-administrativo": "gestao",
      rh: "rh",
      "supervisor-manutencao-adm": "manutencao"
    });
  });

  it("é idempotente: o que já está no formato do projeto passa intacto", () => {
    const r = validarCenarioV2Importado(primeiro());
    if (!r.ok) throw new Error("recusado");
    expect(adaptarCenarioDoPacoteV2(r.cenario)).toBe(r.cenario);
    expect(validarCenarioV2Importado(r.cenario).ok).toBe(true);
  });

  it("recusa sigla de público desconhecida, com o caminho", () => {
    const c = primeiro();
    c.publico = "DIR";
    const r = validarCenarioV2Importado(c);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.problemas.map((p) => p.caminho)).toContain("publico");
  });

  it("recusa pergunta fora de ordem (n diferente da posição) e ponte de tamanho errado", () => {
    const fora = primeiro();
    fora.perguntas[2].n = 5;
    const r1 = validarCenarioV2Importado(fora);
    expect(r1.ok).toBe(false);
    if (!r1.ok) expect(r1.problemas.map((p) => p.caminho)).toContain("questions.2");
    const ponte = primeiro();
    ponte.perguntas[1].ponte = ["só uma"];
    const r2 = validarCenarioV2Importado(ponte);
    expect(r2.ok).toBe(false);
    if (!r2.ok) expect(r2.problemas.map((p) => p.caminho)).toContain("questions.1.ponte");
  });

  it("recusa alternativa com mais de uma aderente, vinda do pacote", () => {
    const c = primeiro();
    c.perguntas[0].alternativas[0].a = true; // a B já era aderente
    const r = validarCenarioV2Importado(c);
    expect(r.ok).toBe(false);
    if (!r.ok)
      expect(r.problemas).toContainEqual({
        caminho: "questions.0.alternativas",
        mensagem: "Cada pergunta precisa de exatamente 1 alternativa aderente (tem 2)."
      });
  });
});

describe("o envelope", () => {
  it("recusa total que não bate, versão ausente, lista vazia e raiz que não é objeto", () => {
    expect(validarEnvelopeV2({ ...envelope(), total: 39 })).toMatchObject({
      ok: false,
      problemas: [{ caminho: "total" }]
    });
    expect(validarEnvelopeV2({ ...envelope(), versao: "" })).toMatchObject({ ok: false });
    expect(validarEnvelopeV2({ versao: "1.0", total: 0, cenarios: [] })).toMatchObject({
      ok: false
    });
    expect(validarEnvelopeV2([])).toMatchObject({ ok: false });
  });

  it("um item ruim não derruba os outros e um slug repetido é recusado", () => {
    const e = envelope();
    e.cenarios[3].publico = "XXX";
    e.cenarios[5].id = e.cenarios[4].id;
    const r = validarEnvelopeV2(e);
    if (!r.ok) throw new Error("envelope recusado");
    expect(r.invalidos).toBe(2);
    expect(r.validos).toBe(38);
    const repetido = r.itens[5];
    expect(repetido?.ok).toBe(false);
    if (repetido && !repetido.ok)
      expect(repetido.problemas[0]?.mensagem).toContain("Slug repetido");
  });
});

describe("decidir o formato", () => {
  it("reconhece o pacote e o formato do projeto como formato 2; o resto segue para o formato 1", () => {
    expect(ehCenarioDoFormato2(primeiro())).toBe(true);
    expect(ehCenarioDoFormato2({ formato: 2 })).toBe(true);
    expect(ehCenarioDoFormato2({ slug: "x", questions: [] })).toBe(false);
    expect(ehCenarioDoFormato2("texto")).toBe(false);
  });

  it("valida os dois formatos pelo mesmo ponto de entrada", () => {
    const v2 = validarCenarioDeQualquerFormato(primeiro());
    expect(v2.ok && v2.formato).toBe(2);
    const v1 = validarCenarioDeQualquerFormato(
      lerJson("../../docs/cenarios-lab/administrativo-geral-adm-agenda-conflito.json")
    );
    expect(v1.ok && v1.formato).toBe(1);
    const ruim = validarCenarioDeQualquerFormato({ slug: "x" });
    expect(ruim.ok).toBe(false);
  });
});
