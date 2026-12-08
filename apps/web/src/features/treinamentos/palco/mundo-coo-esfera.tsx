// O mundo do pacote de cena "coo-esfera-disputada" (viewBox 1600×900), exclusivo do cenário "Duas áreas,
// um recurso": uma esfera luminosa (o veículo) disputada por duas áreas, Manutenção (quente, laranja)
// e Compras (fria, azul). Desenho próprio em SVG, sem bibliotecas.
//
// O estado da cena (comandos que as alternativas mandam):
//   esfera   "inteira" (padrão, disputada) | "dividida" | "lado" | "rachada"
//   areaA    "" | "ok" | "irritada"      (Manutenção)     areaB: o mesmo, para Compras
//   agenda   "" | "ok"                   (a agenda compartilhada aparece)
//   clima    "tenso" (padrão) | "calmo" | "critico"
// Âmbar e vermelho vêm SEMPRE com símbolo (!, ×). Com movimento reduzido nada se move.
import type { EstadoDaCena } from "../fluxo";
import { suave } from "./clima";
import { FundoDoClima, SeloDeHumor } from "./mundo-comum";

type Props = { estado: EstadoDaCena; reduzido: boolean };

const QUENTE = "#FB923C"; // Manutenção
const FRIA = "#38BDF8"; // Compras
const CX = 800;
const CY = 380;
const R = 140;

/** Meia esfera: `lado` -1 = esquerda, 1 = direita. */
function Metade({ lado, cor, dx, brilho }: { lado: -1 | 1; cor: string; dx: number; brilho: number }) {
  const d = lado === -1 ? `M0 ${-R} A${R} ${R} 0 0 0 0 ${R} Z` : `M0 ${-R} A${R} ${R} 0 0 1 0 ${R} Z`;
  return (
    <g transform={`translate(${dx} 0)`}>
      <path d={d} fill={cor} opacity={brilho} />
      <path d={d} fill="none" stroke="#F8FAFC" strokeOpacity="0.5" strokeWidth="4" />
    </g>
  );
}

function Veiculo() {
  return (
    <g fill="#0b1324" stroke="#F8FAFC" strokeWidth="5" strokeLinejoin="round">
      <rect x="-70" y="-30" width="100" height="50" rx="8" />
      <path d="M30 -18 h30 l22 24 v14 h-52 z" />
      <circle cx="-38" cy="26" r="15" fill="#0b1324" />
      <circle cx="52" cy="26" r="15" fill="#0b1324" />
    </g>
  );
}

function Esfera({ esfera, reduzido }: { esfera: string | undefined; reduzido: boolean }) {
  const forma = esfera ?? "inteira";
  const dividida = forma === "dividida";
  const lado = forma === "lado";
  const rachada = forma === "rachada";
  // Na divisão as duas metades se afastam; em "lado" a esfera inteira vai para a esquerda (e fica laranja).
  const posicao = lado ? -150 : 0;
  const corDireita = lado ? QUENTE : FRIA;
  const dxMetade = dividida ? 40 : 0;
  const tremor = rachada && !reduzido;
  return (
    <g style={{ transform: `translate(${CX + posicao}px, ${CY}px)`, transition: suave(reduzido) }}>
      {/* A luz da esfera respira */}
      <circle r={R + 36} fill={dividida ? "#34D399" : lado ? QUENTE : "#E2E8F0"} opacity="0.12">
        {reduzido ? null : <animate attributeName="opacity" values="0.08;0.2;0.08" dur="3s" repeatCount="indefinite" />}
      </circle>
      <g>
        {tremor ? (
          <animateTransform attributeName="transform" type="translate" values="0 0; 5 -3; -5 3; 0 0" dur="0.35s" repeatCount="indefinite" />
        ) : null}
        <Metade lado={-1} cor={QUENTE} dx={-dxMetade} brilho={0.92} />
        <Metade lado={1} cor={corDireita} dx={dxMetade} brilho={lado ? 0.8 : 0.92} />
        <g opacity={dividida ? 0.55 : 1}>
          <Veiculo />
        </g>
        {rachada ? (
          <>
            <path d="M-6 -140 L18 -70 L-14 -20 L22 40 L-4 140" fill="none" stroke="#F87171" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M18 -70 L70 -80 M-14 -20 L-80 -10 M22 40 L84 60" fill="none" stroke="#F87171" strokeWidth="5" strokeLinecap="round" />
            <path d="M92 40 l36 36 M128 40 l-36 36" stroke="#F87171" strokeWidth="9" strokeLinecap="round" />
          </>
        ) : null}
      </g>
    </g>
  );
}

/** As "mãos" que disputam a esfera: uma de cada lado, empurrando; recuam quando a disputa acaba. */
function Maos({ esfera, reduzido }: { esfera: string | undefined; reduzido: boolean }) {
  const disputa = (esfera ?? "inteira") === "inteira" || esfera === "rachada";
  const recuo = esfera === "dividida" ? 150 : esfera === "lado" ? 0 : 0;
  const esq = disputa ? -(R + 10) : -(R + 150 + recuo);
  const dir = disputa ? R + 10 : R + 150 + recuo;
  const tug = disputa && !reduzido;
  return (
    <g>
      <g style={{ transform: `translate(${CX + esq}px, ${CY}px)`, transition: suave(reduzido) }}>
        <g>
          {tug ? <animateTransform attributeName="transform" type="translate" values="0 0; 14 0; 0 0" dur="1.2s" repeatCount="indefinite" /> : null}
          <rect x="-150" y="-70" width="150" height="140" rx="40" fill={QUENTE} />
          <text x="-75" y="9" fontSize="21" fontWeight="800" fill="#1c0a00" textAnchor="middle">Manutenção</text>
        </g>
      </g>
      <g style={{ transform: `translate(${CX + dir}px, ${CY}px)`, transition: suave(reduzido), opacity: esfera === "lado" ? 0.35 : 1 }}>
        <g>
          {tug ? <animateTransform attributeName="transform" type="translate" values="0 0; -14 0; 0 0" dur="1.2s" repeatCount="indefinite" /> : null}
          <rect x="0" y="-70" width="150" height="140" rx="40" fill={FRIA} />
          <text x="75" y="9" fontSize="23" fontWeight="800" fill="#001a26" textAnchor="middle">Compras</text>
        </g>
      </g>
    </g>
  );
}

function Agenda({ ligada, reduzido }: { ligada: boolean; reduzido: boolean }) {
  if (!ligada) return null;
  const dias = ["Seg", "Ter", "Qua", "Qui", "Sex"];
  return (
    <g transform="translate(800 705)">
      <rect x="-420" y="-70" width="840" height="150" rx="18" fill="#052e22" stroke="#34D399" strokeWidth="4" />
      {dias.map((d, c) => (
        <g key={d} transform={`translate(${-340 + c * 170} 0)`}>
          <text y="-44" fontSize="22" fontWeight="700" fill="#A7F3D0" textAnchor="middle">{d}</text>
          <rect x="-60" y="-30" width="120" height="30" rx="8" fill={QUENTE} opacity={c % 2 === 0 ? 0.95 : 0.35} />
          <rect x="-60" y="8" width="120" height="30" rx="8" fill={FRIA} opacity={c % 2 === 0 ? 0.35 : 0.95} />
        </g>
      ))}
      <text y="76" fontSize="26" fontWeight="700" fill="#6EE7B7" textAnchor="middle">Agenda compartilhada</text>
      {reduzido ? null : <animate attributeName="opacity" values="0.9;1;0.9" dur="3s" repeatCount="indefinite" />}
    </g>
  );
}

function Area({ x, nome, cor, humor }: { x: number; nome: string; cor: string; humor: string | undefined }) {
  const contorno = humor === "ok" ? "#34D399" : humor === "irritada" ? "#FBBF24" : "#475569";
  return (
    <g transform={`translate(${x} 800)`}>
      <rect x="-170" y="-46" width="340" height="92" rx="20" fill="#0f172a" stroke={contorno} strokeWidth="5" />
      <circle cx="-120" cy="0" r="16" fill={cor} />
      <text x="-84" y="10" fontSize="30" fontWeight="700" fill="#E2E8F0">{nome}</text>
      <SeloDeHumor humor={humor} x={130} y={0} />
    </g>
  );
}

export function MundoCooEsfera({ estado, reduzido }: Props) {
  return (
    <g>
      <FundoDoClima clima={estado.clima} reduzido={reduzido} halo={{ x: CX, y: CY, r: 440 }} />
      {/* O pedido urgente que bate na porta (a exceção) */}
      <g transform="translate(1380 170)">
        <rect x="-110" y="-44" width="220" height="88" rx="14" fill="#0f172a" stroke="#F87171" strokeWidth="4" />
        <text y="-6" fontSize="24" fontWeight="800" fill="#FCA5A5" textAnchor="middle">URGENTE</text>
        <text y="26" fontSize="22" fill="#CBD5E1" textAnchor="middle">Diretoria</text>
      </g>
      <Maos esfera={estado.esfera} reduzido={reduzido} />
      <Esfera esfera={estado.esfera} reduzido={reduzido} />
      <Agenda ligada={estado.agenda === "ok"} reduzido={reduzido} />
      <Area x={300} nome="Manutenção" cor={QUENTE} humor={estado.areaA} />
      <Area x={1300} nome="Compras" cor={FRIA} humor={estado.areaB} />
    </g>
  );
}
