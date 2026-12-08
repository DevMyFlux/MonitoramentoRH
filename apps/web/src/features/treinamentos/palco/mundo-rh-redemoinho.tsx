// O mundo do pacote de cena "rh-redemoinho" (viewBox 1600×900), exclusivo do cenário "Dois colegas,
// uma crise": o redemoinho de duas cores (rosa de Rafael, ciano de Camila) sobre a mesa de mediação.
// Desenho próprio em SVG, sem bibliotecas.
//
// O estado da cena (comandos que as alternativas mandam):
//   redemoinho "forte" (padrão) | "calmo" | "fio" | "volta"
//   mesa       "" | "regras" | "acordo"
//   colegaA    "" | "ok" | "irritado"   (Rafael)     colegaB: o mesmo, para Camila
//   equipe     "" | "tensa" | "ok"
//   clima      "tenso" (padrão) | "calmo" | "critico"
// Âmbar e vermelho vêm SEMPRE com símbolo (!, ×). Com movimento reduzido nada gira nem se move.
import type { EstadoDaCena } from "../fluxo";
import { suave } from "./clima";
import { FundoDoClima, SeloDeHumor } from "./mundo-comum";

type Props = { estado: EstadoDaCena; reduzido: boolean };

const ROSA = "#F472B6"; // Rafael
const CIANO = "#22D3EE"; // Camila
const CX = 800;
const CY = 360;

/** Um braço do redemoinho: uma espiral de `voltas` voltas até o raio `raio`, começando em `fase` graus. */
function espiral(raio: number, fase: number, voltas = 2.2) {
  const passos = 60;
  const pontos: string[] = [];
  for (let i = 0; i <= passos; i++) {
    const t = i / passos;
    const ang = ((fase + t * voltas * 360) * Math.PI) / 180;
    const r = 18 + t * raio;
    pontos.push(`${(r * Math.cos(ang)).toFixed(1)} ${(r * Math.sin(ang)).toFixed(1)}`);
  }
  return `M${pontos.join(" L")}`;
}

function Redemoinho({ forma, reduzido }: { forma: string | undefined; reduzido: boolean }) {
  const v = forma ?? "forte";
  const fio = v === "fio";
  const calmo = v === "calmo";
  const volta = v === "volta";
  const raio = calmo ? 150 : 230;
  const espessura = calmo ? 9 : 16;
  const duracao = calmo ? "16s" : volta ? "2.4s" : "3.6s";
  return (
    <g>
      <g style={{ opacity: fio ? 0 : 1, transition: reduzido ? undefined : "opacity 1s" }} transform={`translate(${CX} ${CY})`}>
        <g>
          {reduzido ? null : <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur={duracao} repeatCount="indefinite" />}
          {[0, 120, 240].map((f) => (
            <path key={`r${f}`} d={espiral(raio, f)} fill="none" stroke={ROSA} strokeWidth={espessura} strokeLinecap="round" opacity={calmo ? 0.7 : 0.95} />
          ))}
          {[60, 180, 300].map((f) => (
            <path key={`c${f}`} d={espiral(raio, f)} fill="none" stroke={CIANO} strokeWidth={espessura} strokeLinecap="round" opacity={calmo ? 0.7 : 0.95} />
          ))}
        </g>
        {volta ? <circle r={raio + 28} fill="none" stroke="#F87171" strokeWidth="6" strokeDasharray="14 12" /> : null}
      </g>
      {/* O fio: as duas cores trançadas numa linha só */}
      <g style={{ opacity: fio ? 1 : 0, transition: reduzido ? undefined : "opacity 1s" }}>
        <path d={`M300 ${CY} ${Array.from({ length: 25 }, (_, i) => `L${300 + i * 41.7} ${CY + Math.sin(i * 0.9) * 42}`).join(" ")}`} fill="none" stroke={ROSA} strokeWidth="14" strokeLinecap="round" />
        <path d={`M300 ${CY} ${Array.from({ length: 25 }, (_, i) => `L${300 + i * 41.7} ${CY - Math.sin(i * 0.9) * 42}`).join(" ")}`} fill="none" stroke={CIANO} strokeWidth="14" strokeLinecap="round" opacity="0.9" />
      </g>
    </g>
  );
}

function Colega({ x, nome, cor, humor, reduzido }: { x: number; nome: string; cor: string; humor: string | undefined; reduzido: boolean }) {
  const contorno = humor === "ok" ? "#34D399" : humor === "irritado" ? "#FBBF24" : "#475569";
  return (
    <g transform={`translate(${x} 0)`}>
      <g>
        {humor === "irritado" && !reduzido ? (
          <animateTransform attributeName="transform" type="translate" values="0 0; 5 0; -5 0; 0 0" dur="0.5s" repeatCount="4" />
        ) : null}
        <path d="M-80 700 Q-80 610 0 610 Q80 610 80 700 Z" fill="#1e293b" stroke={contorno} strokeWidth="3.5" />
        <circle cx="0" cy="565" r="42" fill="#334155" stroke={contorno} strokeWidth="3.5" />
        <rect x="-22" y="650" width="44" height="26" rx="6" fill={cor} opacity="0.6" />
      </g>
      <SeloDeHumor humor={humor} x={66} y={545} />
      <text y="842" fontSize="30" fontWeight="700" fill="#CBD5E1" textAnchor="middle">{nome}</text>
    </g>
  );
}

function Mesa({ mesa }: { mesa: string | undefined }) {
  return (
    <g transform="translate(800 715)">
      <ellipse rx="300" ry="62" fill="#1e293b" stroke="#334155" strokeWidth="4" />
      {mesa === "regras" ? (
        <g transform="translate(0 -6)">
          <rect x="-110" y="-38" width="220" height="64" rx="10" fill="#0b1324" stroke="#34D399" strokeWidth="3" />
          {[-20, 0, 20].map((y) => (
            <g key={y}>
              <path d={`M-92 ${y - 6} l6 7 l12 -14`} fill="none" stroke="#34D399" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="-62" y={y - 6} width="140" height="7" rx="3.5" fill="#64748B" />
            </g>
          ))}
        </g>
      ) : null}
      {mesa === "acordo" ? (
        <g transform="translate(0 -6)">
          <rect x="-120" y="-38" width="240" height="68" rx="10" fill="#052e22" stroke="#34D399" strokeWidth="4" />
          <rect x="-92" y="-22" width="184" height="7" rx="3.5" fill="#6EE7B7" />
          <rect x="-92" y="-6" width="140" height="7" rx="3.5" fill="#6EE7B7" opacity="0.7" />
          <path d="M-92 18 q18 -22 36 0 t36 0" fill="none" stroke={ROSA} strokeWidth="4" strokeLinecap="round" />
          <path d="M18 18 q18 -22 36 0 t36 0" fill="none" stroke={CIANO} strokeWidth="4" strokeLinecap="round" />
        </g>
      ) : null}
    </g>
  );
}

function Equipe({ equipe, reduzido }: { equipe: string | undefined; reduzido: boolean }) {
  const tensa = equipe === "tensa";
  const ok = equipe === "ok";
  const contorno = ok ? "#34D399" : tensa ? "#FBBF24" : "#475569";
  return (
    <g transform="translate(800 120)">
      {[-320, -160, 0, 160, 320].map((x, i) => (
        <g key={x} style={{ transform: `translate(${x}px, ${tensa ? (i % 2 ? 6 : -4) : 0}px) rotate(${tensa ? (i % 2 ? 6 : -6) : 0}deg)`, transition: suave(reduzido) }}>
          <path d="M-34 60 Q-34 14 0 14 Q34 14 34 60 Z" fill="#1e293b" stroke={contorno} strokeWidth="3" />
          <circle cy="-6" r="19" fill="#334155" stroke={contorno} strokeWidth="3" />
        </g>
      ))}
      {tensa ? <SeloDeHumor humor="irritado" x={400} y={20} /> : null}
      {ok ? <SeloDeHumor humor="ok" x={400} y={20} /> : null}
      <text y="94" fontSize="24" fontWeight="700" fill="#94A3B8" textAnchor="middle">Equipe</text>
    </g>
  );
}

export function MundoRhRedemoinho({ estado, reduzido }: Props) {
  return (
    <g>
      <FundoDoClima clima={estado.clima} reduzido={reduzido} halo={{ x: CX, y: CY, r: 430 }} />
      <Equipe equipe={estado.equipe} reduzido={reduzido} />
      <Redemoinho forma={estado.redemoinho} reduzido={reduzido} />
      <Mesa mesa={estado.mesa} />
      <Colega x={470} nome="Rafael" cor={ROSA} humor={estado.colegaA} reduzido={reduzido} />
      <Colega x={1130} nome="Camila" cor={CIANO} humor={estado.colegaB} reduzido={reduzido} />
    </g>
  );
}
