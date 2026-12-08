// O kit declarativo dos mundos de cena: em vez de um componente SVG escrito à mão por cenário, o mundo
// é DADO (peças com forma, posição e o que muda a cada comando de cena). O renderizador único está em
// mundo-declarativo.tsx; o pacote de cena (câmera, descrição para leitor de tela, HUD) sai daqui.
// Sem React neste arquivo.
import type { EstadoDaCena } from "../fluxo";
import type { Camera, IndicadorDoHud, ModoDasParticulas, PacoteDeCena } from "./pacotes";

export type Forma =
  | "cartao"
  | "documento"
  | "pessoa"
  | "relogio"
  | "cadeado"
  | "barra"
  | "mesa"
  | "porta"
  | "aviso"
  | "pilha"
  | "onda"
  | "moeda"
  | "caixa"
  | "tela"
  | "balao"
  | "seta";

export type Selo = "ok" | "alerta" | "erro";

/** O que uma peça muda quando um comando de cena a alcança (tudo opcional, relativo à base). */
export type Visual = {
  dx?: number | undefined;
  dy?: number | undefined;
  giro?: number | undefined;
  escala?: number | undefined;
  cor?: string | undefined;
  opacidade?: number | undefined;
  /** O símbolo que acompanha a cor: ✓, ! ou ×. */
  selo?: Selo | undefined;
  rotulo?: string | undefined;
  /** Tremer (disputa, urgência). Com movimento reduzido nada se move. */
  treme?: boolean | undefined;
};

export type PecaDecl = {
  id: string;
  forma: Forma;
  x: number;
  y: number;
  w?: number | undefined;
  h?: number | undefined;
  cor?: string | undefined;
  rotulo?: string | undefined;
  base?: Visual | undefined;
  /** Por chave de estado e valor, o visual aplicado (na ordem das chaves). */
  quando?: Readonly<Record<string, Readonly<Record<string, Visual>>>> | undefined;
};

export type MundoDecl = {
  id: string;
  /** Os planos de câmera, na ordem das perguntas (o 1º serve à pergunta 1, e assim por diante). */
  planos: Readonly<Record<string, Camera>>;
  estadoInicial: EstadoDaCena;
  halo?: { x: number; y: number; r: number } | undefined;
  pecas: readonly PecaDecl[];
  /** A descrição em texto da cena: a abertura e a frase de cada chave/valor do estado. */
  intro: string;
  frases: Readonly<Record<string, Readonly<Record<string, string>>>>;
};

/** O visual final de uma peça: a base + o que cada chave do estado manda. */
export type VisualFinal = {
  dx: number;
  dy: number;
  giro: number;
  escala: number;
  opacidade: number;
  cor: string | undefined;
  selo: Selo | undefined;
  rotulo: string | undefined;
  treme: boolean | undefined;
};

export function visualDaPeca(peca: PecaDecl, estado: EstadoDaCena): VisualFinal {
  const v: Visual = { ...peca.base };
  for (const [chave, porValor] of Object.entries(peca.quando ?? {})) {
    const o = porValor[estado[chave] ?? ""];
    if (o) Object.assign(v, o);
  }
  return {
    dx: v.dx ?? 0,
    dy: v.dy ?? 0,
    giro: v.giro ?? 0,
    escala: v.escala ?? 1,
    opacidade: v.opacidade ?? 1,
    cor: v.cor ?? peca.cor,
    selo: v.selo,
    rotulo: v.rotulo ?? peca.rotulo,
    treme: v.treme
  };
}

const rotuloDoClima = (e: EstadoDaCena): IndicadorDoHud[] => [
  {
    rotulo: "Clima",
    valor: e.clima === "calmo" ? "Calmo" : e.clima === "critico" ? "Crítico" : "Tenso",
    tom: e.clima === "calmo" ? "ok" : e.clima === "critico" ? "risco" : "atencao"
  }
];

/** O pacote de cena de um mundo declarativo. */
export function pacoteDeDecl(m: MundoDecl): PacoteDeCena {
  return {
    id: m.id,
    planos: { geral: { cx: 800, cy: 450, escala: 1 }, ...m.planos },
    estadoInicial: { clima: "tenso", ...m.estadoInicial },
    descrever: (e) =>
      [m.intro, ...Object.entries(m.frases).map(([chave, porValor]) => porValor[e[chave] ?? ""] ?? "")]
        .filter(Boolean)
        .join(" "),
    particulas: (e): ModoDasParticulas => (e.clima === "critico" ? "brasas" : "poeira"),
    indicadores: rotuloDoClima
  };
}
