// O mundo do pacote de cena "adm-dois-chefes" (viewBox 1600×900), exclusivo do cenário "Dois chefes,
// duas urgências": um relógio enorme que dois ponteiros disputam (o azul é de Paulo, o violeta, de
// Renata), cartões de tarefa luminosos que se reorganizam e os dois chefes em suas mesas.
// Desenho próprio em SVG, sem bibliotecas. A câmera, as partículas, a vinheta e o HUD ficam no Palco.
//
// O estado da cena (comandos que as alternativas mandam):
//   ponteiros  "disputa" (padrão) | "alinhados" | "domina"
//   cartoes    "" (soltos) | "fila" | "rachados" | "caindo"
//   chefeA     "" | "ok" | "irritado"        chefeB: o mesmo, para a Renata
//   clima      "tenso" (padrão) | "calmo" | "critico"   (a luz do ambiente)
//   canal      "" | "ok"                    (o canal único de pedidos aparece)
// Âmbar e vermelho vêm SEMPRE com símbolo (!, ×), nunca só a cor. Com movimento reduzido nada se move:
// o estado aparece parado, e as mudanças de posição são imediatas.
import type { EstadoDaCena } from "../fluxo";
import { suave } from "./clima";
import { FundoDoClima, SeloDeHumor } from "./mundo-comum";

type Props = { estado: EstadoDaCena; reduzido: boolean };

const AZUL = "#60A5FA"; // Paulo
const VIOLETA = "#A78BFA"; // Renata
// Os 7 cartões: onde ficam soltos (x, y, giro), de quem é o pedido (0 = Paulo, 1 = Renata).
const SOLTOS: [number, number, number][] = [
  [470, 205, -9],
  [1130, 190, 8],
  [350, 420, 6],
  [1250, 430, -7],
  [610, 90, 4],
  [980, 85, -5],
  [800, 520, 0]
];
const RACHADOS: [number, number, number][] = [
  [450, 250, -17],
  [1150, 240, 15],
  [340, 470, 12],
  [1260, 480, -13],
  [620, 130, 9],
  [990, 120, -10],
  [800, 580, 7]
];
const CAINDO: [number, number, number][] = [
  [470, 640, -34],
  [1130, 760, 28],
  [350, 820, 19],
  [1250, 690, -26],
  [610, 740, 41],
  [980, 830, -38],
  [800, 790, 12]
];
const FILA = (i: number): [number, number, number] => [350 + i * 150, 735, 0];

function posicaoDoCartao(i: number, cartoes: string | undefined): [number, number, number] {
  if (cartoes === "fila") return FILA(i);
  if (cartoes === "rachados") return RACHADOS[i]!;
  if (cartoes === "caindo") return CAINDO[i]!;
  return SOLTOS[i]!;
}

function Cartao({
  i,
  cartoes,
  reduzido
}: {
  i: number;
  cartoes: string | undefined;
  reduzido: boolean;
}) {
  const [x, y, giro] = posicaoDoCartao(i, cartoes);
  const dono = i % 2 === 0 ? AZUL : VIOLETA;
  const estado = cartoes === "fila" ? "ok" : cartoes === "rachados" ? "alerta" : cartoes === "caindo" ? "falha" : "";
  const borda = estado === "ok" ? "#34D399" : estado === "alerta" ? "#FBBF24" : estado === "falha" ? "#F87171" : "#475569";
  return (
    <g
      style={{
        transform: `translate(${x}px, ${y}px) rotate(${giro}deg)`,
        transition: suave(reduzido)
      }}
    >
      {/* O flutuar suave dos cartões soltos; parado com movimento reduzido. */}
      <g>
        {estado === "" && !reduzido ? (
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0 0; 0 -9; 0 0"
            dur={`${3.2 + (i % 3) * 0.7}s`}
            repeatCount="indefinite"
          />
        ) : null}
        <rect x="-70" y="-46" width="140" height="92" rx="12" fill="#0f172a" stroke={borda} strokeWidth="3" />
        <circle cx="-48" cy="-24" r="9" fill={dono} />
        <rect x="-30" y="-29" width="78" height="9" rx="4.5" fill="#94A3B8" opacity="0.85" />
        <rect x="-52" y="-2" width="104" height="8" rx="4" fill="#475569" />
        <rect x="-52" y="16" width="70" height="8" rx="4" fill="#475569" />
        {estado === "ok" ? (
          <path d="M34 22 l7 8 l15 -17" fill="none" stroke="#34D399" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        ) : null}
        {estado === "alerta" ? (
          <>
            <path d="M-14 -46 L2 -14 L-8 2 L8 46" fill="none" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            <text x="38" y="34" fontSize="26" fontWeight="800" fill="#FBBF24" textAnchor="middle">!</text>
          </>
        ) : null}
        {estado === "falha" ? (
          <path d="M30 14 l20 20 M50 14 l-20 20" stroke="#F87171" strokeWidth="5" strokeLinecap="round" />
        ) : null}
      </g>
    </g>
  );
}

/** Um chefe na sua mesa: silhueta, humor (ok / irritado) e o nome. */
function Chefe({
  x,
  nome,
  cor,
  humor,
  reduzido
}: {
  x: number;
  nome: string;
  cor: string;
  humor: string | undefined;
  reduzido: boolean;
}) {
  const ok = humor === "ok";
  const irritado = humor === "irritado";
  const contorno = ok ? "#34D399" : irritado ? "#FBBF24" : "#475569";
  return (
    <g transform={`translate(${x} 0)`}>
      {/* Mesa */}
      <rect x="-170" y="668" width="340" height="26" rx="8" fill="#1e293b" />
      <rect x="-150" y="694" width="14" height="90" fill="#0f172a" />
      <rect x="136" y="694" width="14" height="90" fill="#0f172a" />
      {/* Notebook aceso */}
      <rect x="-70" y="610" width="130" height="58" rx="6" fill="#0b1324" stroke={cor} strokeWidth="2.5" />
      <rect x="-58" y="622" width="62" height="6" rx="3" fill={cor} opacity="0.7" />
      <rect x="-58" y="636" width="96" height="6" rx="3" fill="#334155" />
      {/* O corpo: ombros e cabeça (a cabeça balança quando irritado) */}
      <g>
        {irritado && !reduzido ? (
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0 0; 5 0; -5 0; 0 0"
            dur="0.5s"
            repeatCount="4"
          />
        ) : null}
        <path d="M-95 612 Q-95 520 0 520 Q95 520 95 612 Z" fill="#1e293b" stroke={contorno} strokeWidth="3.5" />
        <circle cx="0" cy="470" r="46" fill="#334155" stroke={contorno} strokeWidth="3.5" />
        <path d="M-20 484 Q0 496 20 484" fill="none" stroke={irritado ? "#FBBF24" : "#94A3B8"} strokeWidth="4" strokeLinecap="round" transform={irritado ? "rotate(180 0 484)" : undefined} />
        <circle cx="-16" cy="462" r="4" fill="#CBD5E1" />
        <circle cx="16" cy="462" r="4" fill="#CBD5E1" />
        <rect x="-26" y="560" width="52" height="30" rx="6" fill={cor} opacity="0.55" />
      </g>
      <SeloDeHumor humor={humor} x={78} y={440} />
      <text x="0" y="822" fontSize="30" fontWeight="700" fill="#CBD5E1" textAnchor="middle">
        {nome}
      </text>
    </g>
  );
}

/** O relógio disputado: dois ponteiros, e a marca das 16h (4 horas). */
function Relogio({ ponteiros, reduzido }: { ponteiros: string | undefined; reduzido: boolean }) {
  // Ângulos em graus a partir das 12h (sentido horário). 120° é a marca das 16h.
  const angulos =
    ponteiros === "alinhados" ? { a: 118, b: 123 } : ponteiros === "domina" ? { a: 120, b: 168 } : { a: 98, b: 142 };
  const tamanhoDeB = ponteiros === "domina" ? 95 : 128;
  const tug = ponteiros !== "alinhados" && ponteiros !== "domina" && !reduzido;
  return (
    <g transform="translate(800 300)">
      <circle r="212" fill="#0b1324" stroke="#334155" strokeWidth="8" />
      <circle r="190" fill="none" stroke="#1e293b" strokeWidth="2" />
      {Array.from({ length: 12 }, (_, h) => (
        <rect
          key={h}
          x="-3.5"
          y="-186"
          width="7"
          height={h % 3 === 0 ? 30 : 16}
          rx="3.5"
          fill={h === 4 ? "#F87171" : "#64748B"}
          transform={`rotate(${h * 30})`}
        />
      ))}
      {/* A marca das 16h: o prazo */}
      <g transform="rotate(120)">
        <circle cy="-150" r="11" fill="#F87171" />
      </g>
      {/* Ponteiro de Paulo (azul) */}
      <g style={{ transform: `rotate(${angulos.a}deg)`, transition: suave(reduzido) }}>
        <g>
          {tug ? (
            <animateTransform attributeName="transform" type="rotate" values="-5;5;-5" dur="1.1s" repeatCount="indefinite" />
          ) : null}
          <rect x="-7" y="-160" width="14" height="172" rx="7" fill={AZUL} />
        </g>
      </g>
      {/* Ponteiro de Renata (violeta) */}
      <g style={{ transform: `rotate(${angulos.b}deg)`, transition: suave(reduzido) }}>
        <g>
          {tug ? (
            <animateTransform attributeName="transform" type="rotate" values="5;-5;5" dur="1.1s" repeatCount="indefinite" />
          ) : null}
          <rect x="-7" y={-tamanhoDeB} width="14" height={tamanhoDeB + 12} rx="7" fill={VIOLETA} />
        </g>
      </g>
      <circle r="16" fill="#E2E8F0" />
    </g>
  );
}

/** O canal único de pedidos: um duto que aparece quando a equipe cria o fluxo. */
function Canal({ ligado, reduzido }: { ligado: boolean; reduzido: boolean }) {
  if (!ligado) return null;
  return (
    <g transform="translate(800 845)">
      <rect x="-520" y="-22" width="1040" height="44" rx="22" fill="#052e22" stroke="#34D399" strokeWidth="4" />
      <rect x="-495" y="-5" width="990" height="10" rx="5" fill="#34D399" opacity="0.55">
        {reduzido ? null : <animate attributeName="opacity" values="0.3;0.8;0.3" dur="2.4s" repeatCount="indefinite" />}
      </rect>
      <text y="-38" fontSize="28" fontWeight="700" fill="#6EE7B7" textAnchor="middle">
        Canal único de pedidos
      </text>
    </g>
  );
}

export function MundoAdmDoisChefes({ estado, reduzido }: Props) {
  return (
    <g>
      <FundoDoClima clima={estado.clima} reduzido={reduzido} />
      <Relogio ponteiros={estado.ponteiros} reduzido={reduzido} />
      <Chefe x={250} nome="Paulo · Financeiro" cor={AZUL} humor={estado.chefeA} reduzido={reduzido} />
      <Chefe x={1350} nome="Renata · Comercial" cor={VIOLETA} humor={estado.chefeB} reduzido={reduzido} />
      {Array.from({ length: 7 }, (_, i) => (
        <Cartao key={i} i={i} cartoes={estado.cartoes} reduzido={reduzido} />
      ))}
      <Canal ligado={estado.canal === "ok"} reduzido={reduzido} />
    </g>
  );
}
