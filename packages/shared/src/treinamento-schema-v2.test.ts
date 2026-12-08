// O formato 2 do cenário (3 alternativas, 1 aderente, ponte por resposta anterior): o que entra e,
// principalmente, o que é recusado, com o caminho do problema.
import { describe, expect, it } from "vitest";
import {
  avisosDoCenarioV2,
  validarCenarioV2,
  TREINO_V2_ALTERNATIVAS,
  TREINO_V2_PERGUNTAS
} from "./treinamento-schema-v2.js";

type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const alternativas = (aderente: "A" | "B" | "C", longaNaAderente = false) =>
  (["A", "B", "C"] as const).map((id) => ({
    id,
    texto: id === aderente && longaNaAderente ? `Texto bem mais longo da ${id}.` : `Texto ${id}.`,
    reacao: `Reação ${id}.`,
    aderente: id === aderente
  }));

function cenario(): Obj {
  return {
    formato: 2,
    slug: "adm-01",
    area: "gestao",
    title: "Documento vencido",
    tema: "Conformidade documental",
    visual: "Pasta digital com etiquetas.",
    intro: "Ao revisar os cadastros, você percebe documentos vencidos.",
    publico: "administrativo-geral",
    exemplo: true,
    questions: Array.from({ length: TREINO_V2_PERGUNTAS }, (_, i) => ({
      cena: `Cena ${i + 1}.`,
      pergunta: `Pergunta ${i + 1}?`,
      ...(i === 0 ? {} : { ponte: { A: "Ponte A.", B: "Ponte B.", C: "Ponte C." } }),
      alternativas: alternativas("B")
    })),
    encerramento: { alto: "Alto.", medio: "Médio.", baixo: "Baixo." }
  };
}

function problemas(entrada: unknown) {
  const resultado = validarCenarioV2(entrada);
  if (resultado.ok) throw new Error("Era para recusar o cenário.");
  return resultado.problemas;
}

describe("validação de autoria do cenário (formato 2)", () => {
  it("aceita um cenário completo e aplica os padrões (idioma e faixas)", () => {
    const resultado = validarCenarioV2(cenario());
    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.cenario.locale).toBe("pt-BR");
    expect(resultado.cenario.faixas).toEqual({ altoMin: 4, medioMin: 2 });
    expect(TREINO_V2_ALTERNATIVAS).toBe(3);
  });

  it("recusa campo desconhecido (como o formato 1) e formato diferente de 2", () => {
    const extra = { ...cenario(), gabarito: "B" };
    expect(problemas(extra).length).toBeGreaterThan(0);
    expect(problemas({ ...cenario(), formato: 1 }).map((p) => p.caminho)).toContain("formato");
  });

  it("recusa pergunta com 4 alternativas ou com 2", () => {
    const quatro = cenario();
    quatro.questions[0].alternativas.push({ id: "D", texto: "x", reacao: "y", aderente: false });
    expect(problemas(quatro).map((p) => p.caminho)).toContain("questions.0.alternativas");
    const duas = cenario();
    duas.questions[2].alternativas.pop();
    expect(problemas(duas).map((p) => p.caminho)).toContain("questions.2.alternativas");
  });

  it("recusa mais ou menos de 5 perguntas", () => {
    const quatro = cenario();
    quatro.questions.pop();
    expect(problemas(quatro).map((p) => p.caminho)).toContain("questions");
  });

  it("recusa pergunta sem alternativa aderente e com duas aderentes", () => {
    const nenhuma = cenario();
    for (const a of nenhuma.questions[1].alternativas) a.aderente = false;
    expect(problemas(nenhuma)).toContainEqual({
      caminho: "questions.1.alternativas",
      mensagem: "Cada pergunta precisa de exatamente 1 alternativa aderente (tem 0)."
    });
    const duas = cenario();
    duas.questions[3].alternativas[0].aderente = true;
    expect(problemas(duas)).toContainEqual({
      caminho: "questions.3.alternativas",
      mensagem: "Cada pergunta precisa de exatamente 1 alternativa aderente (tem 2)."
    });
  });

  it("recusa ids de alternativa fora da ordem A, B, C", () => {
    const c = cenario();
    c.questions[4].alternativas[0].id = "C";
    expect(problemas(c)).toContainEqual({
      caminho: "questions.4.alternativas",
      mensagem: "As alternativas precisam ter os ids A, B e C, nessa ordem."
    });
  });

  it("recusa ponte na pergunta 1, ponte faltando e ponte incompleta nas demais", () => {
    const naPrimeira = cenario();
    naPrimeira.questions[0].ponte = { A: "a", B: "b", C: "c" };
    expect(problemas(naPrimeira)).toContainEqual({
      caminho: "questions.0.ponte",
      mensagem: "A primeira pergunta não tem ponte (não há resposta anterior)."
    });
    const faltando = cenario();
    delete faltando.questions[2].ponte;
    expect(problemas(faltando)).toContainEqual({
      caminho: "questions.2.ponte",
      mensagem: "Da segunda pergunta em diante, a ponte é obrigatória (A, B e C)."
    });
    const incompleta = cenario();
    delete incompleta.questions[3].ponte.C;
    expect(problemas(incompleta).map((p) => p.caminho)).toContain("questions.3.ponte.C");
  });

  it("recusa faixas incoerentes (alto não acima do médio, ou fora de 1 a 5)", () => {
    const igual = { ...cenario(), faixas: { altoMin: 3, medioMin: 3 } };
    expect(problemas(igual)).toContainEqual({
      caminho: "faixas",
      mensagem: "O mínimo da faixa alta precisa ser maior que o da faixa média."
    });
    const fora = { ...cenario(), faixas: { altoMin: 6, medioMin: 2 } };
    expect(problemas(fora).map((p) => p.caminho)).toContain("faixas.altoMin");
  });

  it("recusa público desconhecido e slug inválido", () => {
    expect(problemas({ ...cenario(), publico: "diretoria" }).map((p) => p.caminho)).toContain(
      "publico"
    );
    expect(problemas({ ...cenario(), slug: "ADM 01" }).map((p) => p.caminho)).toContain("slug");
  });

  it("recusa texto vazio ou longo demais (alternativa, reação, encerramento)", () => {
    const vazio = cenario();
    vazio.questions[0].alternativas[0].texto = "   ";
    expect(problemas(vazio).map((p) => p.caminho)).toContain("questions.0.alternativas.0.texto");
    const longo = cenario();
    longo.encerramento.alto = "x".repeat(400);
    expect(problemas(longo).map((p) => p.caminho)).toContain("encerramento.alto");
  });
});

describe("avisos de autoria (não bloqueiam)", () => {
  it("avisa quando a aderente é a mais longa em mais de 60% das perguntas", () => {
    const c = cenario();
    for (const q of c.questions) q.alternativas = alternativas("B", true);
    const resultado = validarCenarioV2(c);
    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    const avisos = avisosDoCenarioV2(resultado.cenario);
    expect(avisos).toHaveLength(1);
    expect(avisos[0]).toMatchObject({ codigo: "aderente-mais-longa" });
    expect(avisos[0]?.mensagem).toContain("5 de 5");
  });

  it("não avisa quando as alternativas têm tamanhos parecidos", () => {
    const resultado = validarCenarioV2(cenario());
    expect(resultado.ok).toBe(true);
    if (resultado.ok) expect(avisosDoCenarioV2(resultado.cenario)).toEqual([]);
  });
});

describe("dificuldade do cenário", () => {
  it("é opcional (sem ela, o cenário vale como médio) e aceita 1, 2 ou 3", () => {
    expect(validarCenarioV2(cenario())).toMatchObject({ ok: true });
    for (const nivel of [1, 2, 3]) {
      const r = validarCenarioV2({ ...cenario(), dificuldade: nivel });
      expect(r).toMatchObject({ ok: true });
      if (r.ok) expect(r.cenario.dificuldade).toBe(nivel);
    }
  });

  it("recusa nível fora de 1 a 3, fracionário ou em texto, com o caminho", () => {
    for (const ruim of [0, 4, 1.5, "difícil", null]) {
      const r = validarCenarioV2({ ...cenario(), dificuldade: ruim });
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.problemas.some((p) => p.caminho === "dificuldade")).toBe(true);
    }
  });
});
