// Treinamentos Interativos — o motor do FORMATO 2: funções puras (sem banco, relógio ou acaso).
//
//  - cada pergunta é uma "decisão" (ids q1 a q5): cumprida quando a escolha é a alternativa aderente;
//  - a aderência do cenário é a contagem de aderentes (aderenciaDosCenarios dá a % no servidor);
//  - o encerramento é UM resultado, em 3 níveis (alto/médio/baixo = ok/warn/bad), pelas faixas;
//  - a ponte de cada pergunta é a ligada à alternativa respondida na anterior;
//  - a visão do participante é montada campo a campo: nunca sai `aderente`, `reacao`, `encerramento`
//    nem ponte de pergunta cuja anterior ainda não foi respondida.
import {
  TreinoErroDoMotor,
  type TreinoDecisoes,
  type TreinoDesfecho,
  type TreinoEscolhas,
  type TreinoNivel
} from "./treinamento-motor.js";
import { treinoCenarioSchema, type TreinoBeat, type TreinoCenario } from "./treinamento-schema.js";
import {
  TREINO_V2_ALTERNATIVAS,
  treinoCenarioV2Schema,
  treinoV2IdsDeAlternativa,
  type TreinoCenarioV2
} from "./treinamento-schema-v2.js";

/** O "pacote de cena" gravado para o formato 2 (que não tem cena animada: só um cartão neutro). */
export const TREINO_V2_SCENE_PACK = "formato-2";

export type TreinoFaixaV2 = "alto" | "medio" | "baixo";

/** O id da pergunta pela posição (0 = q1). */
export const treinoV2IdDaPergunta = (posicao: number): string => `q${posicao + 1}`;

function perguntaDe(cenario: TreinoCenarioV2, perguntaId: string) {
  const posicao = cenario.questions.findIndex((_, i) => treinoV2IdDaPergunta(i) === perguntaId);
  const pergunta = posicao >= 0 ? cenario.questions[posicao] : undefined;
  if (!pergunta)
    throw new TreinoErroDoMotor(
      "TREINO_ESCOLHA_INVALIDA",
      `A pergunta "${perguntaId}" não existe neste cenário.`
    );
  return { pergunta, posicao };
}

function alternativaDe(cenario: TreinoCenarioV2, perguntaId: string, escolha: number) {
  const { pergunta, posicao } = perguntaDe(cenario, perguntaId);
  const alternativa =
    Number.isInteger(escolha) && escolha >= 0 && escolha < TREINO_V2_ALTERNATIVAS
      ? pergunta.alternativas[escolha]
      : undefined;
  if (!alternativa)
    throw new TreinoErroDoMotor(
      "TREINO_ESCOLHA_INVALIDA",
      `Alternativa ${String(escolha)} não existe na pergunta "${perguntaId}".`
    );
  return { pergunta, posicao, alternativa };
}

/** As escolhas (0 a 2 por pergunta) viram decisões cumpridas ou não. Exige as 5 respostas. */
export function decisoesV2(cenario: TreinoCenarioV2, escolhas: TreinoEscolhas): TreinoDecisoes {
  const decisoes: Record<string, boolean> = {};
  cenario.questions.forEach((_, i) => {
    const id = treinoV2IdDaPergunta(i);
    const escolha = escolhas[id];
    if (escolha === undefined)
      throw new TreinoErroDoMotor(
        "TREINO_DECISOES_INCOMPLETAS",
        `Falta a resposta da pergunta "${id}".`
      );
    decisoes[id] = alternativaDe(cenario, id, escolha).alternativa.aderente;
  });
  return decisoes;
}

/** A faixa do encerramento pela quantidade de aderentes. */
export function faixaV2(cenario: TreinoCenarioV2, aderentes: number): TreinoFaixaV2 {
  if (aderentes >= cenario.faixas.altoMin) return "alto";
  if (aderentes >= cenario.faixas.medioMin) return "medio";
  return "baixo";
}

const NIVEL_DA_FAIXA: Record<TreinoFaixaV2, TreinoNivel> = {
  alto: "ok",
  medio: "warn",
  baixo: "bad"
};

/**
 * O desfecho no mesmo formato do formato 1 (para o resultado, o acompanhamento e a tela de resultado
 * continuarem iguais): nenhum acontecimento e um resultado, o encerramento da faixa.
 */
export function desfechoV2(cenario: TreinoCenarioV2, decisoes: TreinoDecisoes): TreinoDesfecho {
  const aderentes = cenario.questions.filter(
    (_, i) => decisoes[treinoV2IdDaPergunta(i)] === true
  ).length;
  const faixa = faixaV2(cenario, aderentes);
  return {
    events: [],
    outcomes: [
      {
        id: "encerramento",
        label: "Resultado do cenário",
        nivel: NIVEL_DA_FAIXA[faixa],
        texto: cenario.encerramento[faixa],
        causas: []
      }
    ]
  };
}

/** A reação da alternativa escolhida: só aparece depois de responder. O tom segue o que ela cumpre. */
export function reacaoV2(
  cenario: TreinoCenarioV2,
  perguntaId: string,
  escolha: number
): TreinoBeat {
  const { alternativa } = alternativaDe(cenario, perguntaId, escolha);
  return {
    tone: alternativa.aderente ? "good" : "bad",
    title: alternativa.aderente ? "Aderente" : "Não aderente",
    text: alternativa.reacao,
    scene: {}
  };
}

/** A ponte da pergunta seguinte, ligada à alternativa escolhida agora. Nula na última pergunta. */
export function ponteDaProximaV2(
  cenario: TreinoCenarioV2,
  perguntaId: string,
  escolha: number
): string | null {
  const { posicao } = alternativaDe(cenario, perguntaId, escolha);
  const proxima = cenario.questions[posicao + 1];
  if (!proxima?.ponte) return null;
  return proxima.ponte[treinoV2IdsDeAlternativa[escolha]!];
}

/**
 * O que o participante vê durante o teste, dadas as respostas JÁ dadas (por id de pergunta). A ponte
 * de uma pergunta só entra se a anterior foi respondida, e é só a ligada àquela resposta.
 */
export function visaoDoParticipanteV2(cenario: TreinoCenarioV2, escolhas: TreinoEscolhas) {
  return {
    formato: 2 as const,
    slug: cenario.slug,
    area: cenario.area,
    title: cenario.title,
    tema: cenario.tema,
    visual: cenario.visual,
    intro: cenario.intro,
    exemplo: cenario.exemplo,
    scenePack: TREINO_V2_SCENE_PACK,
    questions: cenario.questions.map((q, i) => {
      // A ponte só existe se a pergunta anterior foi respondida com uma alternativa válida.
      const idEscolhido =
        i === 0 ? undefined : treinoV2IdsDeAlternativa[escolhas[treinoV2IdDaPergunta(i - 1)] ?? -1];
      return {
        id: treinoV2IdDaPergunta(i),
        cena: q.cena,
        prompt: q.pergunta,
        ponte: idEscolhido === undefined ? null : (q.ponte?.[idEscolhido] ?? null),
        alternatives: q.alternativas.map((a, indice) => ({ indice, text: a.texto }))
      };
    })
  };
}
export type TreinoVisaoDoParticipanteV2 = ReturnType<typeof visaoDoParticipanteV2>;

// ---------------------------------------------------------------------------
// Leitura comum aos dois formatos (resultado e acompanhamento)
// ---------------------------------------------------------------------------

/** O conteúdo gravado de uma versão, já validado, com o formato à vista. */
export type ConteudoDeCenario =
  { formato: 1; cenario: TreinoCenario } | { formato: 2; cenario: TreinoCenarioV2 };

/** Lê o conteúdo gravado (jsonb) pelo discriminador. Conteúdo inválido lança (é defesa: já foi validado). */
export function lerConteudoDoCenario(conteudo: unknown): ConteudoDeCenario {
  const eh2 =
    typeof conteudo === "object" &&
    conteudo !== null &&
    (conteudo as { formato?: unknown }).formato === 2;
  return eh2
    ? { formato: 2, cenario: treinoCenarioV2Schema.parse(conteudo) }
    : { formato: 1, cenario: treinoCenarioSchema.parse(conteudo) };
}

/**
 * O que as telas de LEITURA (resultado do participante, acompanhamento do curador) precisam de um
 * cenário nos dois formatos: título, área, público, decisões (no formato 2, uma por pergunta, com a
 * alternativa aderente como "o que se esperava") e perguntas com o texto das alternativas.
 */
export type LeituraDoCenario = {
  formato: 1 | 2;
  slug: string;
  title: string;
  area: string;
  publico: TreinoCenario["publico"];
  exemplo: boolean;
  scenePack: string;
  decisions: { id: string; label: string; procedure: string }[];
  questions: { id: string; prompt: string; alternatives: { text: string }[] }[];
};

export function leituraDoCenario(conteudo: ConteudoDeCenario): LeituraDoCenario {
  if (conteudo.formato === 1) {
    const c = conteudo.cenario;
    return {
      formato: 1,
      slug: c.slug,
      title: c.title,
      area: c.area,
      publico: c.publico,
      exemplo: c.exemplo,
      scenePack: c.scenePack,
      decisions: c.decisions.map((d) => ({ id: d.id, label: d.label, procedure: d.procedure })),
      questions: c.questions.map((q) => ({
        id: q.id,
        prompt: q.prompt,
        alternatives: q.alternatives.map((a) => ({ text: a.text }))
      }))
    };
  }
  const c = conteudo.cenario;
  return {
    formato: 2,
    slug: c.slug,
    title: c.title,
    area: c.area,
    publico: c.publico,
    exemplo: c.exemplo,
    scenePack: TREINO_V2_SCENE_PACK,
    decisions: c.questions.map((q, i) => ({
      id: treinoV2IdDaPergunta(i),
      label: q.pergunta,
      procedure: q.alternativas.find((a) => a.aderente)?.texto ?? ""
    })),
    questions: c.questions.map((q, i) => ({
      id: treinoV2IdDaPergunta(i),
      prompt: q.pergunta,
      alternatives: q.alternativas.map((a) => ({ text: a.texto }))
    }))
  };
}
