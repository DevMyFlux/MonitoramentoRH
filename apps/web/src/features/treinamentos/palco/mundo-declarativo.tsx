// O renderizador único dos mundos declarativos (viewBox 1600×900). Desenha cada peça pela sua forma,
// na posição e com o visual que o estado da cena manda; as posições mudam suavemente. Âmbar e vermelho
// vêm SEMPRE com símbolo (!, ×) e o rótulo é escrito. Com movimento reduzido nada se move nem pulsa.
import type { EstadoDaCena } from "../fluxo";
import { suave } from "./clima";
import { visualDaPeca, type Forma, type MundoDecl, type PecaDecl, type Selo } from "./declarativo";
import { FundoDoClima } from "./mundo-comum";

const NEUTRO = "#94A3B8";
const TEXTO = "#E2E8F0";
const FUNDO = "#0f172a";

const SELO: Record<Selo, { cor: string }> = {
  ok: { cor: "#34D399" },
  alerta: { cor: "#FBBF24" },
  erro: { cor: "#F87171" }
};

function SeloDaPeca({ selo, x, y }: { selo: Selo; x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="22" fill={SELO[selo].cor} />
      {selo === "ok" ? (
        <path d="M-10 1 l7 8 l14 -16" fill="none" stroke="#020617" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      ) : selo === "alerta" ? (
        <>
          <rect x="-2.5" y="-13" width="5" height="16" rx="2.5" fill="#020617" />
          <circle cy="10" r="3" fill="#020617" />
        </>
      ) : (
        <path d="M-9 -9 l18 18 M9 -9 l-18 18" stroke="#020617" strokeWidth="5" strokeLinecap="round" />
      )}
    </g>
  );
}

function Rotulo({ texto, y }: { texto: string | undefined; y: number }) {
  if (!texto) return null;
  return (
    <text y={y} fontSize="24" fontWeight="700" fill={TEXTO} textAnchor="middle" stroke="#020617" strokeWidth="5" paintOrder="stroke">
      {texto}
    </text>
  );
}

type Medidas = { w: number; h: number; cor: string; rotulo: string | undefined; reduzido: boolean };

const PADRAO: Record<Forma, [number, number]> = {
  cartao: [190, 120],
  documento: [130, 170],
  pessoa: [110, 190],
  relogio: [220, 220],
  cadeado: [110, 130],
  barra: [90, 220],
  mesa: [520, 70],
  porta: [150, 250],
  aviso: [150, 130],
  pilha: [170, 140],
  onda: [260, 260],
  moeda: [110, 110],
  caixa: [170, 140],
  tela: [300, 190],
  balao: [260, 120],
  seta: [260, 60]
};

function Corpo({ forma, w, h, cor, rotulo, reduzido }: Medidas & { forma: Forma }) {
  const metade = { x: w / 2, y: h / 2 };
  switch (forma) {
    case "cartao":
      return (
        <g>
          <rect x={-metade.x} y={-metade.y} width={w} height={h} rx="14" fill={FUNDO} stroke={cor} strokeWidth="4" />
          <rect x={-metade.x} y={-metade.y} width={w} height="26" rx="14" fill={cor} opacity="0.85" />
          <rect x={-metade.x + 18} y={-metade.y + 46} width={w - 36} height="8" rx="4" fill={cor} opacity="0.5" />
          <rect x={-metade.x + 18} y={-metade.y + 66} width={(w - 36) * 0.6} height="8" rx="4" fill={cor} opacity="0.35" />
          <Rotulo texto={rotulo} y={metade.y + 32} />
        </g>
      );
    case "documento":
      return (
        <g>
          <path
            d={`M${-metade.x} ${-metade.y} H${metade.x - 30} L${metade.x} ${-metade.y + 30} V${metade.y} H${-metade.x} Z`}
            fill={FUNDO}
            stroke={cor}
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path d={`M${metade.x - 30} ${-metade.y} V${-metade.y + 30} H${metade.x}`} fill="none" stroke={cor} strokeWidth="4" />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={-metade.x + 18} y={-metade.y + 46 + i * 24} width={(w - 36) * (i === 3 ? 0.5 : 1)} height="8" rx="4" fill={cor} opacity="0.5" />
          ))}
          <Rotulo texto={rotulo} y={metade.y + 32} />
        </g>
      );
    case "pessoa":
      return (
        <g>
          <circle cy={-metade.y + h * 0.17} r={h * 0.15} fill={cor} />
          <path
            d={`M${-metade.x} ${metade.y} C${-metade.x} ${-metade.y * 0.1} ${-metade.x * 0.5} ${-metade.y * 0.12} 0 ${-metade.y * 0.12} C${metade.x * 0.5} ${-metade.y * 0.12} ${metade.x} ${-metade.y * 0.1} ${metade.x} ${metade.y} Z`}
            fill={cor}
            opacity="0.9"
          />
          <Rotulo texto={rotulo} y={metade.y + 32} />
        </g>
      );
    case "relogio":
      return (
        <g>
          <circle r={metade.x} fill={FUNDO} stroke={cor} strokeWidth="6" />
          {Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x="-3" y={-metade.x + 10} width="6" height={i % 3 === 0 ? 20 : 10} rx="3" fill={cor} transform={`rotate(${i * 30})`} />
          ))}
          <rect x="-4" y={-metade.x * 0.62} width="8" height={metade.x * 0.66} rx="4" fill={TEXTO} />
          <rect x="-4" y={-metade.x * 0.42} width="8" height={metade.x * 0.46} rx="4" fill={TEXTO} transform="rotate(110)" />
          <circle r="9" fill={TEXTO} />
          <Rotulo texto={rotulo} y={metade.x + 36} />
        </g>
      );
    case "cadeado":
      return (
        <g>
          <path d={`M${-w * 0.28} ${-h * 0.05} V${-h * 0.28} a${w * 0.28} ${w * 0.28} 0 0 1 ${w * 0.56} 0 V${-h * 0.05}`} fill="none" stroke={cor} strokeWidth="12" strokeLinecap="round" />
          <rect x={-metade.x} y={-h * 0.05} width={w} height={h * 0.55} rx="14" fill={cor} />
          <circle cy={h * 0.22} r="10" fill="#020617" />
          <Rotulo texto={rotulo} y={metade.y + 32} />
        </g>
      );
    case "barra":
      return (
        <g>
          <rect x={-metade.x} y={-h} width={w} height={h} rx="10" fill={cor} opacity="0.85" />
          <rect x={-metade.x} y={-h} width={w} height="14" rx="7" fill="#F8FAFC" opacity="0.35" />
          <Rotulo texto={rotulo} y={34} />
        </g>
      );
    case "mesa":
      return (
        <g>
          <rect x={-metade.x} y={-metade.y} width={w} height="18" rx="9" fill={cor} />
          <rect x={-metade.x + 40} y={-metade.y + 18} width="14" height={h} fill={cor} opacity="0.7" />
          <rect x={metade.x - 54} y={-metade.y + 18} width="14" height={h} fill={cor} opacity="0.7" />
          <Rotulo texto={rotulo} y={metade.y + h * 0.7} />
        </g>
      );
    case "porta":
      return (
        <g>
          <rect x={-metade.x} y={-metade.y} width={w} height={h} rx="10" fill={FUNDO} stroke={cor} strokeWidth="6" />
          <rect x={-metade.x + 18} y={-metade.y + 18} width={w - 36} height={h - 36} rx="6" fill={cor} opacity="0.14" />
          <circle cx={metade.x - 28} cy="8" r="9" fill={cor} />
          <Rotulo texto={rotulo} y={metade.y + 32} />
        </g>
      );
    case "aviso":
      return (
        <g>
          <path d={`M0 ${-metade.y} L${metade.x} ${metade.y} H${-metade.x} Z`} fill={FUNDO} stroke={cor} strokeWidth="8" strokeLinejoin="round" />
          <rect x="-5" y={-h * 0.18} width="10" height={h * 0.34} rx="5" fill={cor} />
          <circle cy={h * 0.3} r="7" fill={cor} />
          <Rotulo texto={rotulo} y={metade.y + 32} />
        </g>
      );
    case "pilha":
      return (
        <g>
          {[2, 1, 0].map((i) => (
            <rect key={i} x={-metade.x + i * 8} y={-metade.y + i * 8 - 16} width={w - 16} height={h - 30} rx="10" fill={FUNDO} stroke={cor} strokeWidth="4" opacity={1 - i * 0.18} />
          ))}
          <Rotulo texto={rotulo} y={metade.y + 32} />
        </g>
      );
    case "onda":
      return (
        <g fill="none" stroke={cor} strokeWidth="5">
          {[0.4, 0.7, 1].map((k, i) => (
            <circle key={k} r={metade.x * k} opacity={0.9 - i * 0.25}>
              {reduzido ? null : <animate attributeName="r" values={`${metade.x * k};${metade.x * k * 1.12};${metade.x * k}`} dur={`${3 + i}s`} repeatCount="indefinite" />}
            </circle>
          ))}
          <Rotulo texto={rotulo} y={metade.x + 36} />
        </g>
      );
    case "moeda":
      return (
        <g>
          <circle r={metade.x} fill={FUNDO} stroke={cor} strokeWidth="6" />
          <text y="14" fontSize={w * 0.5} fontWeight="800" fill={cor} textAnchor="middle">
            $
          </text>
          <Rotulo texto={rotulo} y={metade.x + 34} />
        </g>
      );
    case "caixa":
      return (
        <g>
          <path d={`M${-metade.x} ${-metade.y + 28} L${-metade.x + 26} ${-metade.y} H${metade.x + 26} L${metade.x} ${-metade.y + 28} Z`} fill={cor} opacity="0.55" />
          <rect x={-metade.x} y={-metade.y + 28} width={w} height={h - 28} rx="6" fill={FUNDO} stroke={cor} strokeWidth="4" />
          <rect x="-14" y={-metade.y + 28} width="28" height={h - 28} fill={cor} opacity="0.5" />
          <Rotulo texto={rotulo} y={metade.y + 32} />
        </g>
      );
    case "tela":
      return (
        <g>
          <rect x={-metade.x} y={-metade.y} width={w} height={h} rx="14" fill={FUNDO} stroke={cor} strokeWidth="6" />
          {[0, 1, 2].map((i) => (
            <rect key={i} x={-metade.x + 22} y={-metade.y + 26 + i * 38} width={(w - 44) * (1 - i * 0.22)} height="14" rx="7" fill={cor} opacity="0.55" />
          ))}
          <rect x="-12" y={metade.y} width="24" height="34" fill={cor} opacity="0.7" />
          <rect x="-60" y={metade.y + 30} width="120" height="10" rx="5" fill={cor} opacity="0.7" />
          <Rotulo texto={rotulo} y={metade.y + 78} />
        </g>
      );
    case "balao":
      return (
        <g>
          <path
            d={`M${-metade.x} ${-metade.y + 16} Q${-metade.x} ${-metade.y} ${-metade.x + 16} ${-metade.y} H${metade.x - 16} Q${metade.x} ${-metade.y} ${metade.x} ${-metade.y + 16} V${metade.y - 30} Q${metade.x} ${metade.y - 14} ${metade.x - 16} ${metade.y - 14} H-20 L-44 ${metade.y + 16} L-46 ${metade.y - 14} H${-metade.x + 16} Q${-metade.x} ${metade.y - 14} ${-metade.x} ${metade.y - 30} Z`}
            fill={FUNDO}
            stroke={cor}
            strokeWidth="4"
          />
          <text y="8" fontSize="26" fontWeight="700" fill={TEXTO} textAnchor="middle">
            {rotulo}
          </text>
        </g>
      );
    case "seta":
      return (
        <g>
          <rect x={-metade.x} y="-6" width={w - 36} height="12" rx="6" fill={cor} />
          <path d={`M${metade.x - 44} -26 L${metade.x} 0 L${metade.x - 44} 26 Z`} fill={cor} />
          <Rotulo texto={rotulo} y={-28} />
        </g>
      );
  }
}

function Peca({ peca, estado, reduzido }: { peca: PecaDecl; estado: EstadoDaCena; reduzido: boolean }) {
  const v = visualDaPeca(peca, estado);
  const [w0, h0] = PADRAO[peca.forma];
  const w = peca.w ?? w0;
  const h = peca.h ?? h0;
  const cor = v.cor ?? NEUTRO;
  const x = peca.x + v.dx;
  const y = peca.y + v.dy;
  return (
    <g
      data-peca={peca.id}
      style={{
        transform: `translate(${x}px, ${y}px) rotate(${v.giro}deg) scale(${v.escala})`,
        transition: reduzido ? undefined : `${suave(false)}, opacity 1s, filter 1s`,
        opacity: v.opacidade
      }}
    >
      <g>
        {v.treme && !reduzido ? (
          <animateTransform attributeName="transform" type="rotate" values="-3;3;-3" dur="0.9s" repeatCount="indefinite" />
        ) : null}
        <Corpo forma={peca.forma} w={w} h={h} cor={cor} rotulo={v.rotulo} reduzido={reduzido} />
        {v.selo ? <SeloDaPeca selo={v.selo} x={w / 2} y={peca.forma === "barra" ? -h : -h / 2} /> : null}
      </g>
    </g>
  );
}

export function MundoDeclarativo({ decl, estado, reduzido }: { decl: MundoDecl; estado: EstadoDaCena; reduzido: boolean }) {
  return (
    <g>
      <FundoDoClima clima={estado.clima} reduzido={reduzido} halo={decl.halo} />
      {decl.pecas.map((p) => (
        <Peca key={p.id} peca={p} estado={estado} reduzido={reduzido} />
      ))}
    </g>
  );
}
