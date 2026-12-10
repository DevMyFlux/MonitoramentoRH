// Treinamentos Interativos — a importação dos cenários do FORMATO 2 (o pacote de 40 cenários de 3
// alternativas: envelope `{ versao, total, cenarios[] }`).
//
// Como em treinamento-importacao.ts, o adaptador é PURO (sem banco) e só traduz nomes; o resultado
// passa pelo MESMO validador de autoria (validarCenarioV2). Nenhum texto é alterado nem inventado.
//
//  pacote                         -> projeto (formato 2)
//  id ("ADM-01")                  -> slug ("adm-01")
//  titulo, introducao             -> title, intro
//  tema, visual                   -> tema, visual (iguais)
//  publico (ADM/COO/RH/SUP)       -> publico (valor do sistema; veja PUBLICO_DO_PACOTE_V2)
//  (não existe)                   -> area (derivada do público; veja AREA_DO_PUBLICO_V2)
//  perguntas[].ponte (lista de 3) -> questions[].ponte { A, B, C } (a posição vira a chave)
//  alternativas[].t / c / a       -> alternativas[].texto / reacao / aderente
//  publico_descricao, n           -> descartados (n só é conferido: tem de ser a posição)
//  (não existe)                   -> formato: 2 e exemplo: true (até a área responsável aprovar)
import type { TreinoPublico, TreinoCenario } from "./treinamento-schema.js";
import {
  avisosDoCenarioV2,
  validarCenarioV2,
  type TreinoCenarioV2,
  type TreinoV2Aviso,
  type TreinoV2Problema
} from "./treinamento-schema-v2.js";
import { validarCenarioImportado } from "./treinamento-importacao.js";

type Objeto = Record<string, unknown>;

const ehObjeto = (valor: unknown): valor is Objeto =>
  typeof valor === "object" && valor !== null && !Array.isArray(valor);

/** Sigla do pacote -> público do sistema (decisão D4 do desenho da Fase 5). */
export const PUBLICO_DO_PACOTE_V2: Readonly<Record<string, TreinoPublico>> = {
  ADM: "administrativo-geral",
  COO: "coordenador-administrativo",
  RH: "rh",
  SUP: "supervisor-manutencao-adm"
};

/** O pacote não traz área; ela vem do público (só rótulo e filtro, não muda a avaliação). */
export const AREA_DO_PUBLICO_V2: Readonly<Record<TreinoPublico, string>> = {
  "administrativo-geral": "gestao",
  "coordenador-administrativo": "gestao",
  rh: "rh",
  "supervisor-manutencao-adm": "manutencao",
  "consultoria-trabalhista-sst": "rh",
  "analise-dados-operacional": "operacao",
  "comercial-negocios": "comercial",
  "apoio-administrativo": "gestao"
};

const CHAVES_DA_PONTE = ["A", "B", "C"] as const;

function adaptarAlternativa(bruta: unknown): unknown {
  if (!ehObjeto(bruta)) return bruta;
  const { t, c, a, ...resto } = bruta;
  return { ...resto, texto: t, reacao: c, aderente: a };
}

function adaptarPergunta(bruta: unknown, posicao: number): unknown {
  if (!ehObjeto(bruta)) return bruta;
  const { n, ponte, alternativas, ...resto } = bruta;
  // `n` é a posição da pergunta; se não bater, o conteúdo está fora de ordem: não adaptamos às cegas.
  const saida: Objeto = { ...resto };
  if (n !== posicao + 1) saida.n = n; // sobra no objeto estrito e o validador recusa, com o caminho
  if (Array.isArray(ponte) && ponte.length === CHAVES_DA_PONTE.length)
    saida.ponte = Object.fromEntries(CHAVES_DA_PONTE.map((chave, i) => [chave, ponte[i]]));
  else if (ponte !== undefined) saida.ponte = ponte; // forma inesperada: o validador recusa
  saida.alternativas = Array.isArray(alternativas)
    ? alternativas.map(adaptarAlternativa)
    : alternativas;
  return saida;
}

/** Um cenário do pacote (formato 2) vira o do projeto. Entrada que não é objeto passa como está. */
export function adaptarCenarioDoPacoteV2(bruto: unknown): unknown {
  if (!ehObjeto(bruto)) return bruto;
  // Já no formato do projeto: nada a adaptar.
  if (bruto.formato === 2) return bruto;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, titulo, introducao, publico, publico_descricao, perguntas, ...resto } = bruto;
  const publicoDoSistema =
    typeof publico === "string" ? (PUBLICO_DO_PACOTE_V2[publico] ?? publico) : publico;
  const area =
    typeof publicoDoSistema === "string" && publicoDoSistema in AREA_DO_PUBLICO_V2
      ? AREA_DO_PUBLICO_V2[publicoDoSistema as TreinoPublico]
      : undefined;
  return {
    ...resto,
    formato: 2,
    slug: typeof id === "string" ? id.toLowerCase() : id,
    area,
    title: titulo,
    intro: introducao,
    publico: publicoDoSistema,
    exemplo: true,
    questions: Array.isArray(perguntas) ? perguntas.map(adaptarPergunta) : perguntas
  };
}

export type ResultadoDaImportacaoV2 =
  | { ok: true; cenario: TreinoCenarioV2; avisos: TreinoV2Aviso[] }
  | { ok: false; problemas: TreinoV2Problema[] };

/** Adapta (se vier no formato do pacote) e valida um cenário do formato 2. */
export function validarCenarioV2Importado(bruto: unknown): ResultadoDaImportacaoV2 {
  const resultado = validarCenarioV2(adaptarCenarioDoPacoteV2(bruto));
  if (!resultado.ok) return resultado;
  return { ok: true, cenario: resultado.cenario, avisos: avisosDoCenarioV2(resultado.cenario) };
}

/** O cenário (já validado) em qualquer dos dois formatos, com o discriminador à vista. */
export type CenarioValidado =
  | { formato: 1; cenario: TreinoCenario; avisos: [] }
  | { formato: 2; cenario: TreinoCenarioV2; avisos: TreinoV2Aviso[] };

/** Um cenário do pacote do formato 2 tem `perguntas` e `introducao`; o do projeto, `formato: 2`. */
export function ehCenarioDoFormato2(bruto: unknown): boolean {
  if (!ehObjeto(bruto)) return false;
  return bruto.formato === 2 || (Array.isArray(bruto.perguntas) && "introducao" in bruto);
}

/**
 * Valida um cenário de qualquer formato: o que tem cara de formato 2 passa pelo validador do formato
 * 2; o resto, pelo do formato 1 (que não mudou). Um problema de autoria vem com o caminho.
 */
export function validarCenarioDeQualquerFormato(
  bruto: unknown
): ({ ok: true } & CenarioValidado) | { ok: false; problemas: TreinoV2Problema[] } {
  if (ehCenarioDoFormato2(bruto)) {
    const resultado = validarCenarioV2Importado(bruto);
    return resultado.ok
      ? { ok: true, formato: 2, cenario: resultado.cenario, avisos: resultado.avisos }
      : resultado;
  }
  const resultado = validarCenarioImportado(bruto);
  return resultado.ok
    ? { ok: true, formato: 1, cenario: resultado.cenario, avisos: [] }
    : resultado;
}

export type ItemDoEnvelopeV2 =
  | { indice: number; slug: string; ok: true; cenario: TreinoCenarioV2; avisos: TreinoV2Aviso[] }
  | { indice: number; slug: string | null; ok: false; problemas: TreinoV2Problema[] };

export type RelatorioDoEnvelopeV2 =
  | { ok: false; problemas: TreinoV2Problema[] }
  | {
      ok: true;
      versao: string;
      itens: ItemDoEnvelopeV2[];
      validos: number;
      invalidos: number;
    };

/**
 * Lê o envelope `{ versao, total, cenarios[] }` e valida item a item (um item ruim não derruba os
 * outros). O envelope em si é recusado se não tiver a forma esperada, se `total` não bater com a
 * lista, ou se houver slug repetido (a importação é idempotente pelo slug).
 */
export function validarEnvelopeV2(bruto: unknown): RelatorioDoEnvelopeV2 {
  const recusa = (caminho: string, mensagem: string): RelatorioDoEnvelopeV2 => ({
    ok: false,
    problemas: [{ caminho, mensagem }]
  });
  if (!ehObjeto(bruto))
    return recusa("(raiz)", "O arquivo precisa ser um objeto { versao, total, cenarios }.");
  if (typeof bruto.versao !== "string" || bruto.versao.trim() === "")
    return recusa("versao", "A versão do pacote é obrigatória.");
  if (!Array.isArray(bruto.cenarios) || bruto.cenarios.length === 0)
    return recusa("cenarios", "A lista de cenários é obrigatória e não pode ser vazia.");
  if (bruto.total !== bruto.cenarios.length)
    return recusa(
      "total",
      `O total informado (${String(bruto.total)}) não bate com os cenários enviados (${bruto.cenarios.length}).`
    );

  const vistos = new Map<string, number>();
  const itens: ItemDoEnvelopeV2[] = bruto.cenarios.map((item: unknown, indice: number) => {
    const adaptado = adaptarCenarioDoPacoteV2(item);
    const slug = ehObjeto(adaptado) && typeof adaptado.slug === "string" ? adaptado.slug : null;
    if (slug !== null) {
      const antes = vistos.get(slug);
      if (antes !== undefined)
        return {
          indice,
          slug,
          ok: false,
          problemas: [
            { caminho: "slug", mensagem: `Slug repetido: "${slug}" (já usado no item ${antes}).` }
          ]
        };
      vistos.set(slug, indice);
    }
    const resultado = validarCenarioV2(adaptado);
    return resultado.ok
      ? {
          indice,
          slug: resultado.cenario.slug,
          ok: true,
          cenario: resultado.cenario,
          avisos: avisosDoCenarioV2(resultado.cenario)
        }
      : { indice, slug, ok: false, problemas: resultado.problemas };
  });
  const validos = itens.filter((i) => i.ok).length;
  return { ok: true, versao: bruto.versao, itens, validos, invalidos: itens.length - validos };
}
