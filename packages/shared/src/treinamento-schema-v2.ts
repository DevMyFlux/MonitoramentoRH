// Treinamentos Interativos — o contrato do cenário no FORMATO 2 (o pacote de 40 cenários de 3
// alternativas). Convive com o formato 1 (treinamento-schema.ts), que não muda.
//
//  - 5 perguntas, cada uma com 3 alternativas (A, B, C); exatamente 1 é ADERENTE;
//  - a PONTE (da 2ª pergunta em diante) é um texto por alternativa da pergunta anterior: o servidor
//    escolhe a que vale pela resposta dada;
//  - o encerramento tem 3 textos (alto, médio, baixo); a faixa sai da contagem de aderentes, pelos
//    mínimos de `faixas` (padrão: 4–5 alto, 2–3 médio, 0–1 baixo);
//  - não há estados de cena, acontecimentos nem resultados em níveis: a cena é só texto.
//
// O discriminador é `formato: 2` dentro do conteúdo (o banco guarda o conteúdo em jsonb, sem migração).
// O gabarito (`aderente`) e a reação NUNCA vão ao navegador antes da resposta.
import { z } from "zod";
import { treinoPublicos } from "./treinamento-schema.js";

export const TREINO_V2_PERGUNTAS = 5;
export const TREINO_V2_ALTERNATIVAS = 3;
/**
 * A dificuldade do cenário: 1 = comum, 2 = média, 3 = difícil. O teste monta a trilha em rampa (o 1º
 * cenário é o mais simples e o último, o mais difícil). Opcional: cenário sem nível entra como médio.
 */
export const TREINO_V2_DIFICULDADES = [1, 2, 3] as const;
export type TreinoV2Dificuldade = (typeof TREINO_V2_DIFICULDADES)[number];
export const TREINO_V2_DIFICULDADE_PADRAO: TreinoV2Dificuldade = 2;
export const treinoV2IdsDeAlternativa = ["A", "B", "C"] as const;
export type TreinoV2IdDeAlternativa = (typeof treinoV2IdsDeAlternativa)[number];

const slug = z
  .string()
  .regex(/^[a-z][a-z0-9_-]{0,47}$/, "Use letras minúsculas, números, _ ou - (até 48).");
const texto = (max: number) => z.string().trim().min(1).max(max);

const alternativaSchema = z.strictObject({
  id: z.enum(treinoV2IdsDeAlternativa),
  texto: texto(240),
  /** O que acontece com essa escolha: só aparece DEPOIS de responder. */
  reacao: texto(240),
  aderente: z.boolean()
});

const ponteSchema = z.strictObject({
  A: texto(240),
  B: texto(240),
  C: texto(240)
});

const perguntaSchema = z.strictObject({
  cena: texto(160),
  pergunta: texto(200),
  /** Ausente na 1ª pergunta; obrigatória nas demais (veja a validação abaixo). */
  ponte: ponteSchema.optional(),
  alternativas: z.array(alternativaSchema).length(TREINO_V2_ALTERNATIVAS)
});

const faixasSchema = z.strictObject({
  /** Mínimo de aderentes para a faixa alta (de 1 a 5). */
  altoMin: z.number().int().min(1).max(TREINO_V2_PERGUNTAS),
  /** Mínimo de aderentes para a faixa média (de 1 a 5). */
  medioMin: z.number().int().min(1).max(TREINO_V2_PERGUNTAS)
});

const cenarioV2BaseSchema = z.strictObject({
  formato: z.literal(2),
  slug,
  /** Área do cadastro (rótulo e filtro): mesmo slug do formato 1. */
  area: slug,
  title: texto(160),
  tema: texto(120),
  /** 1 = comum, 2 = média, 3 = difícil (a trilha sobe de nível a cada cenário). Ausente = média. */
  dificuldade: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  /** Descrição visual do cenário (legenda do cartão). Só texto. */
  visual: texto(300),
  intro: texto(600),
  /** Quem recebe este cenário no teste. Obrigatório no formato 2. */
  publico: z.enum(treinoPublicos),
  locale: z.string().trim().min(2).max(10).default("pt-BR"),
  /** Conteúdo ainda não validado pela área responsável. A tela avisa. */
  exemplo: z.boolean().default(false),
  questions: z.array(perguntaSchema).length(TREINO_V2_PERGUNTAS),
  encerramento: z.strictObject({ alto: texto(240), medio: texto(240), baixo: texto(240) }),
  faixas: faixasSchema.default({ altoMin: 4, medioMin: 2 })
});

export const treinoCenarioV2Schema = cenarioV2BaseSchema.superRefine((cenario, ctx) => {
  const problema = (path: (string | number)[], message: string) =>
    ctx.addIssue({ code: "custom", path, message });

  cenario.questions.forEach((pergunta, i) => {
    const ids = pergunta.alternativas.map((a) => a.id).join("");
    if (ids !== treinoV2IdsDeAlternativa.join(""))
      problema(
        ["questions", i, "alternativas"],
        "As alternativas precisam ter os ids A, B e C, nessa ordem."
      );

    const aderentes = pergunta.alternativas.filter((a) => a.aderente).length;
    if (aderentes !== 1)
      problema(
        ["questions", i, "alternativas"],
        `Cada pergunta precisa de exatamente 1 alternativa aderente (tem ${aderentes}).`
      );

    if (i === 0 && pergunta.ponte !== undefined)
      problema(
        ["questions", i, "ponte"],
        "A primeira pergunta não tem ponte (não há resposta anterior)."
      );
    if (i > 0 && pergunta.ponte === undefined)
      problema(
        ["questions", i, "ponte"],
        "Da segunda pergunta em diante, a ponte é obrigatória (A, B e C)."
      );
  });

  if (cenario.faixas.altoMin <= cenario.faixas.medioMin)
    problema(["faixas"], "O mínimo da faixa alta precisa ser maior que o da faixa média.");
});

export type TreinoCenarioV2 = z.infer<typeof treinoCenarioV2Schema>;
export type TreinoCenarioV2Entrada = z.input<typeof treinoCenarioV2Schema>;

/** Um problema de autoria, pronto para a tela: caminho legível e mensagem. */
export type TreinoV2Problema = { caminho: string; mensagem: string };

/** Valida um cenário do formato 2. Devolve o cenário normalizado ou os problemas, com o caminho de cada um. */
export function validarCenarioV2(
  entrada: unknown
): { ok: true; cenario: TreinoCenarioV2 } | { ok: false; problemas: TreinoV2Problema[] } {
  const resultado = treinoCenarioV2Schema.safeParse(entrada);
  if (resultado.success) return { ok: true, cenario: resultado.data };
  return {
    ok: false,
    problemas: resultado.error.issues.map((issue) => ({
      caminho: issue.path.map(String).join(".") || "(raiz)",
      mensagem: issue.message
    }))
  };
}

/** Um aviso de autoria: não bloqueia a validação, só chama a atenção de quem revisa. */
export type TreinoV2Aviso = { codigo: "aderente-mais-longa"; mensagem: string };

/**
 * Avisos de qualidade (não bloqueiam). Hoje: a alternativa aderente ser a MAIS LONGA (estritamente) em
 * mais de 60% das perguntas, o que deixa o teste ganhável por quem só escolhe a maior.
 */
export function avisosDoCenarioV2(cenario: TreinoCenarioV2): TreinoV2Aviso[] {
  const avisos: TreinoV2Aviso[] = [];
  const total = cenario.questions.length;
  const maisLongas = cenario.questions.filter((pergunta) => {
    const aderente = pergunta.alternativas.find((a) => a.aderente);
    if (!aderente) return false;
    return pergunta.alternativas.every(
      (a) => a === aderente || a.texto.length < aderente.texto.length
    );
  }).length;
  if (maisLongas / total > 0.6)
    avisos.push({
      codigo: "aderente-mais-longa",
      mensagem: `A alternativa aderente é a mais longa em ${maisLongas} de ${total} perguntas; quem escolhe sempre a maior acerta quase tudo. Reequilibre o tamanho dos textos.`
    });
  return avisos;
}
