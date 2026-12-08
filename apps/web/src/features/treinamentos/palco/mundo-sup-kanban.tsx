// O mundo do pacote de cena "sup-kanban-3d" (viewBox 1600×900), exclusivo do cenário "Preventiva ou
// corretiva?": um quadro kanban em camadas, com três raias (crítica, urgente, preventiva), cartões de
// ordem de serviço que sobem e descem, o telefone do diretor e a equipe de quatro técnicos.
// Desenho próprio em SVG, sem bibliotecas. A urgência vem na COR e no RÓTULO escrito no cartão.
//
// O estado da cena (comandos que as alternativas mandam):
//   fila        "" (caótica, padrão) | "ordenada" | "furada"
//   emergencia  "" | "sim" (cartão vermelho cai na fila) | "absorvida" (já tem o lugar certo)
//   diretor     "" | "ok" | "irritado"
//   equipe      "" | "ok" | "cansada"
//   registro    "" | "ok"      (o quadro de amanhã, ajustado)
//   clima       "tenso" (padrão) | "calmo" | "critico"
// Âmbar e vermelho vêm SEMPRE com símbolo (!, ×). Com movimento reduzido nada se move.
import type { EstadoDaCena } from "../fluxo";
import { suave } from "./clima";
import { FundoDoClima, SeloDeHumor } from "./mundo-comum";

type Props = { estado: EstadoDaCena; reduzido: boolean };

type Urgencia = "crit" | "urg" | "prev";
const COR: Record<Urgencia, string> = { crit: "#F87171", urg: "#FB923C", prev: "#94A3B8" };
const ROTULO: Record<Urgencia, string> = { crit: "CRÍTICA", urg: "URGENTE", prev: "PREV." };
const RAIAS: { id: Urgencia; x: number; nome: string }[] = [
  { id: "crit", x: 360, nome: "CRÍTICA" },
  { id: "urg", x: 800, nome: "URGENTE" },
  { id: "prev", x: 1240, nome: "PREVENTIVA" }
];
const RAIA_X: Record<Urgencia, number> = { crit: 360, urg: 800, prev: 1240 };

// As 10 OS: a urgência de cada uma (3 críticas, 4 urgentes, 3 preventivas).
const OS: Urgencia[] = ["crit", "urg", "prev", "urg", "crit", "prev", "urg", "crit", "prev", "urg"];

// Onde cada OS fica quando a fila está caótica: espalhadas, em raias que não são as suas.
const CAOS: [number, number, number][] = [
  [820, 300, -6], [380, 430, 5], [360, 270, -4], [1230, 510, 7], [1260, 300, 6],
  [790, 560, -5], [1240, 410, -3], [810, 430, 4], [390, 560, 6], [1230, 600, -6]
];

/** O lugar de cada OS na fila ordenada: por raia, de cima para baixo (a absorvida empurra as críticas). */
function posicaoOrdenada(i: number, deslocarCriticas: boolean, furada: boolean): [number, number, number] {
  const u = OS[i]!;
  const daRaia = OS.map((x, k) => ({ x, k })).filter((o) => o.x === u);
  const slot = daRaia.findIndex((o) => o.k === i);
  const empurrao = u === "crit" ? (deslocarCriticas ? 1 : 0) + (furada ? 1 : 0) : 0;
  return [RAIA_X[u], 262 + (slot + empurrao) * 128, 0];
}

function CartaoOS({
  i,
  estado,
  reduzido
}: {
  i: number;
  estado: EstadoDaCena;
  reduzido: boolean;
}) {
  const u = OS[i]!;
  const ordenada = estado.fila === "ordenada" || estado.fila === "furada";
  const [x, y, giro] = ordenada
    ? posicaoOrdenada(i, estado.emergencia === "absorvida", estado.fila === "furada")
    : CAOS[i]!;
  const cor = COR[u];
  return (
    <g style={{ transform: `translate(${x}px, ${y}px) rotate(${giro}deg)`, transition: suave(reduzido) }}>
      <rect x="-150" y="-50" width="300" height="100" rx="14" fill="#0f172a" stroke={ordenada ? cor : "#475569"} strokeWidth="3.5" />
      <rect x="-150" y="-50" width="300" height="26" rx="14" fill={cor} opacity="0.9" />
      <text x="-130" y="-30" fontSize="18" fontWeight="800" fill="#0b1324">{ROTULO[u]}</text>
      <text x="130" y="-30" fontSize="18" fontWeight="800" fill="#0b1324" textAnchor="end">{`OS ${i + 1}`}</text>
      <rect x="-128" y="-6" width="200" height="9" rx="4.5" fill="#64748B" />
      <rect x="-128" y="16" width="130" height="9" rx="4.5" fill="#475569" />
    </g>
  );
}

/** O cartão barulhento que fura a fila (só em "furada"): um pedido preventivo que passou na frente. */
function CartaoQueFura({ ativo, reduzido }: { ativo: boolean; reduzido: boolean }) {
  return (
    <g style={{ transform: `translate(${ativo ? 360 : 1500}px, ${ativo ? 250 : 200}px)`, transition: suave(reduzido), opacity: ativo ? 1 : 0 }}>
      <rect x="-150" y="-50" width="300" height="100" rx="14" fill="#0f172a" stroke="#FBBF24" strokeWidth="5" />
      <rect x="-150" y="-50" width="300" height="26" rx="14" fill={COR.prev} />
      <text x="-130" y="-30" fontSize="18" fontWeight="800" fill="#0b1324">PREV. · PRESSÃO</text>
      <circle cx="108" cy="12" r="22" fill="#FBBF24" />
      <rect x="105.5" y="-1" width="5" height="16" rx="2.5" fill="#020617" />
      <circle cx="108" cy="25" r="3" fill="#020617" />
      <text x="-130" y="22" fontSize="22" fontWeight="700" fill="#E2E8F0">Pediu pelo telefone</text>
    </g>
  );
}

/** A emergência: um cartão vermelho grande que cai no meio do quadro e pulsa. */
function Emergencia({ modo, reduzido }: { modo: string | undefined; reduzido: boolean }) {
  const cai = modo === "sim";
  const absorvida = modo === "absorvida";
  if (!cai && !absorvida) return null;
  const [x, y] = absorvida ? [360, 262] : [800, 440];
  return (
    <g style={{ transform: `translate(${x}px, ${y}px)`, transition: suave(reduzido) }}>
      <g>
        {cai && !reduzido ? <animateTransform attributeName="transform" type="scale" values="1;1.05;1" dur="0.9s" repeatCount="indefinite" /> : null}
        <rect x="-170" y="-58" width="340" height="116" rx="16" fill="#450a0a" stroke={absorvida ? "#34D399" : "#F87171"} strokeWidth="6" />
        <text x="-140" y="-14" fontSize="34" fontWeight="900" fill="#FECACA">EMERGÊNCIA</text>
        <text x="-140" y="26" fontSize="22" fill="#FCA5A5">{absorvida ? "Absorvida na fila" : "Entrou agora"}</text>
        {absorvida ? (
          <path d="M96 4 l14 16 l28 -34" fill="none" stroke="#34D399" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <>
            <circle cx="120" cy="2" r="26" fill="#F87171" />
            <rect x="116.5" y="-14" width="7" height="20" rx="3.5" fill="#020617" />
            <circle cx="120" cy="16" r="4" fill="#020617" />
          </>
        )}
      </g>
    </g>
  );
}

function Telefone({ humor }: { humor: string | undefined }) {
  const cor = humor === "ok" ? "#34D399" : humor === "irritado" ? "#FBBF24" : "#475569";
  return (
    <g transform="translate(1480 110)">
      <rect x="-84" y="-52" width="168" height="104" rx="18" fill="#0f172a" stroke={cor} strokeWidth="5" />
      <path d="M-30 -8 q-10 -26 14 -26 h6 q8 0 8 8 v10 q0 6 -6 8 l-6 2 q6 14 20 20 l2 -6 q2 -6 8 -6 h10 q8 0 8 8 v6 q0 22 -26 14 q-30 -12 -38 -38z" fill={cor} opacity="0.85" transform="scale(0.8) translate(-10 6)" />
      <text y="46" fontSize="22" fontWeight="700" fill="#CBD5E1" textAnchor="middle">Diretor</text>
      <SeloDeHumor humor={humor} x={70} y={-48} />
    </g>
  );
}

function Equipe({ equipe, reduzido }: { equipe: string | undefined; reduzido: boolean }) {
  const cansada = equipe === "cansada";
  const ok = equipe === "ok";
  const cor = ok ? "#34D399" : cansada ? "#FBBF24" : "#64748B";
  const energia = ok ? 1 : cansada ? 0.25 : 0.7;
  return (
    <g transform="translate(800 835)">
      {[-330, -110, 110, 330].map((x, i) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <circle r="26" fill="#334155" stroke={cor} strokeWidth="4" />
          <rect x="-48" y="34" width="96" height="14" rx="7" fill="#0f172a" />
          <rect x="-48" y="34" width={96 * energia} height="14" rx="7" fill={cor} style={{ transition: reduzido ? undefined : "width 1.2s" }} />
          <text y="-36" fontSize="20" fontWeight="700" fill="#CBD5E1" textAnchor="middle">{`Téc. ${i + 1}`}</text>
        </g>
      ))}
      {cansada ? <SeloDeHumor humor="irritado" x={470} y={0} /> : null}
      {ok ? <SeloDeHumor humor="ok" x={470} y={0} /> : null}
    </g>
  );
}

function Registro({ ligado }: { ligado: boolean }) {
  if (!ligado) return null;
  return (
    <g transform="translate(1400 640)">
      <rect x="-170" y="-60" width="340" height="120" rx="16" fill="#052e22" stroke="#34D399" strokeWidth="5" />
      <text y="-14" fontSize="28" fontWeight="800" fill="#6EE7B7" textAnchor="middle">Amanhã</text>
      <text y="26" fontSize="22" fill="#A7F3D0" textAnchor="middle">Fila ajustada e registrada</text>
    </g>
  );
}

export function MundoSupKanban({ estado, reduzido }: Props) {
  return (
    <g>
      <FundoDoClima clima={estado.clima} reduzido={reduzido} halo={{ x: 800, y: 400, r: 460 }} />
      {/* O quadro em camadas: duas folhas atrás dão a profundidade; as raias vêm por cima */}
      <rect x="120" y="150" width="1360" height="620" rx="26" fill="#0b1324" opacity="0.55" transform="translate(18 18)" />
      <rect x="120" y="150" width="1360" height="620" rx="26" fill="#0f172a" stroke="#1e293b" strokeWidth="4" />
      {RAIAS.map((r) => (
        <g key={r.id}>
          <rect x={r.x - 200} y="170" width="400" height="580" rx="18" fill="#111c30" stroke={COR[r.id]} strokeOpacity="0.5" strokeWidth="3" />
          <text x={r.x} y="222" fontSize="30" fontWeight="800" fill={COR[r.id]} textAnchor="middle">{r.nome}</text>
        </g>
      ))}
      {OS.map((_, i) => (
        <CartaoOS key={i} i={i} estado={estado} reduzido={reduzido} />
      ))}
      <CartaoQueFura ativo={estado.fila === "furada"} reduzido={reduzido} />
      <Emergencia modo={estado.emergencia} reduzido={reduzido} />
      <Telefone humor={estado.diretor} />
      <Registro ligado={estado.registro === "ok"} />
      <Equipe equipe={estado.equipe} reduzido={reduzido} />
    </g>
  );
}
