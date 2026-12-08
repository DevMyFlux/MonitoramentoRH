// A cor do ambiente de cada clima da história e a transição suave das posições (sem React).

export const COR_DO_CLIMA: Record<string, { centro: string; borda: string; brilho: string }> = {
  calmo: { centro: "#0c3b2e", borda: "#020617", brilho: "#34D399" },
  tenso: { centro: "#3a2a08", borda: "#020617", brilho: "#FBBF24" },
  critico: { centro: "#3f0f10", borda: "#020617", brilho: "#F87171" }
};

const TRANSICAO = "transform 1.2s cubic-bezier(0.22, 1, 0.36, 1)";
/** A transição das posições (nenhuma com movimento reduzido). */
export const suave = (reduzido: boolean) => (reduzido ? undefined : TRANSICAO);
