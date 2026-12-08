// Peças comuns dos mundos dos cenários ramificados (viewBox 1600×900): a luz do ambiente (o clima da
// história), o selo de humor (símbolo junto da cor) e a transição suave das posições. Só desenho; o
// estado vem do que as alternativas mandam, e com movimento reduzido nada se move.
import { useId } from "react";
import { COR_DO_CLIMA } from "./clima";

/**
 * O fundo do ambiente: degradê e halo na cor do clima (calmo, tenso ou crítico), a grade sutil e o
 * piso. `halo`: o centro do brilho que respira.
 */
export function FundoDoClima({
  clima,
  reduzido,
  halo = { x: 800, y: 300, r: 420 }
}: {
  clima: string | undefined;
  reduzido: boolean;
  halo?: { x: number; y: number; r: number } | undefined;
}) {
  const id = useId().replace(/:/g, "");
  const cor = COR_DO_CLIMA[clima ?? "tenso"] ?? COR_DO_CLIMA.tenso!;
  const fade = reduzido ? undefined : "stop-color 1.4s";
  return (
    <g>
      <defs>
        <radialGradient id={`ambiente-${id}`} cx="50%" cy="34%" r="75%">
          <stop offset="0" stopColor={cor.centro} style={{ transition: fade }} />
          <stop offset="1" stopColor={cor.borda} />
        </radialGradient>
        <radialGradient id={`halo-${id}`}>
          <stop offset="0" stopColor={cor.brilho} stopOpacity="0.38" style={{ transition: fade }} />
          <stop offset="1" stopColor={cor.brilho} stopOpacity="0" />
        </radialGradient>
        <pattern id={`grade-${id}`} width="80" height="80" patternUnits="userSpaceOnUse">
          <path d="M80 0 H0 V80" fill="none" stroke="#1e293b" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="1600" height="900" fill={`url(#ambiente-${id})`} />
      <rect width="1600" height="900" fill={`url(#grade-${id})`} opacity="0.35" />
      <circle cx={halo.x} cy={halo.y} r={halo.r} fill={`url(#halo-${id})`}>
        {reduzido ? null : (
          <animate
            attributeName="r"
            values={`${halo.r - 20};${halo.r + 20};${halo.r - 20}`}
            dur="5s"
            repeatCount="indefinite"
          />
        )}
      </circle>
      <rect x="0" y="790" width="1600" height="110" fill="#020617" opacity="0.55" />
    </g>
  );
}

/** O selo do humor de quem está na cena: ✓ (ok) ou ! (irritado). O símbolo acompanha a cor. */
export function SeloDeHumor({ humor, x, y }: { humor: string | undefined; x: number; y: number }) {
  if (humor === "ok")
    return (
      <g transform={`translate(${x} ${y})`}>
        <circle r="22" fill="#34D399" />
        <path
          d="M-10 1 l7 8 l14 -16"
          fill="none"
          stroke="#020617"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    );
  if (humor === "irritado" || humor === "irritada")
    return (
      <g transform={`translate(${x} ${y})`}>
        <circle r="22" fill="#FBBF24" />
        <rect x="-2.5" y="-13" width="5" height="16" rx="2.5" fill="#020617" />
        <circle cx="0" cy="10" r="3" fill="#020617" />
      </g>
    );
  return null;
}
