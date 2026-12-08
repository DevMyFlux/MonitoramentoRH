// Atalhos para escrever mundos declarativos: as cores da paleta, o plano de câmera que deixa o objeto
// na metade de cima do quadro (o painel de perguntas cobre a de baixo) e o construtor de peças.
import type { Camera } from "../pacotes";
import type { Forma, PecaDecl, Selo, Visual } from "../declarativo";

export const VERDE = "#34D399";
export const AMBAR = "#FBBF24";
export const VERMELHO = "#F87171";
export const AZUL = "#60A5FA";
export const VIOLETA = "#A78BFA";
export const NEUTRO = "#94A3B8";
export const LARANJA = "#FB923C";
export const CIANO = "#22D3EE";

/** Câmera centrada em (x, y) com zoom `e`, deslocada para o objeto ficar no alto do quadro. */
export const plano = (x: number, y: number, e: number): Camera => ({ cx: x, cy: y + 225 / e, escala: e });

type Opcoes = { w?: number | undefined; h?: number | undefined; base?: Visual | undefined; quando?: PecaDecl["quando"] | undefined };

/** Uma peça: id, forma, posição, rótulo e cor (e, se preciso, tamanho, base e o que o estado muda). */
export const p = (id: string, forma: Forma, x: number, y: number, rotulo: string, cor: string, o: Opcoes = {}): PecaDecl => ({
  id,
  forma,
  x,
  y,
  rotulo,
  cor,
  ...o
});

/** O visual de um selo (atalho). */
export const selo = (s: Selo, extra: Visual = {}): Visual => ({ selo: s, ...extra });
export const cor = (c: string, s?: Selo, extra: Visual = {}): Visual => ({ cor: c, ...(s ? { selo: s } : {}), ...extra });

/** O humor de uma pessoa: "ok" (✓) ou o estado ruim (!, com tremor). */
export const humor = (chave: string, ruim = "irritado"): NonNullable<PecaDecl["quando"]> => ({
  [chave]: { ok: selo("ok"), [ruim]: selo("alerta", { treme: true }) }
});

/** Uma peça que só aparece plena quando a chave é resolvida: "ok" (verde, ✓) ou o estado ruim (alerta). */
export const checa = (chave: string, bom = "ok", ruim = "sem"): NonNullable<PecaDecl["quando"]> => ({
  [chave]: { [bom]: cor(VERDE, "ok", { opacidade: 1 }), [ruim]: selo("alerta", { opacidade: 1 }) }
});

/** Opacidade-base de uma peça que ainda não entrou em jogo. */
export const apagada: Visual = { opacidade: 0.4 };

/** A frase do clima, comum a todos os mundos. */
export const FRASES_CLIMA = {
  calmo: "O clima da sala está calmo.",
  tenso: "O clima da sala está tenso.",
  critico: "O clima da sala está crítico."
};
