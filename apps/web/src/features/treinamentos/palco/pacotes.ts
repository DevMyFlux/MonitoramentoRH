// Pacotes de cena: o vocabulário visual de um cenário (scenePack). Cada pacote define os planos de
// câmera (shots), o estado inicial dos comandos e a descrição em texto da cena (leitor de tela). O
// "mundo" em SVG fica em mundos.tsx. Pacote desconhecido cai no genérico: fundo escuro, legenda e
// painel, nunca quebra.
import { ESCRITORIO_GESTAO } from "@my-flux/shared";
import { pacoteDeDecl } from "./declarativo";
import { mundosDeclarativos } from "./mundos-decl";
import type { EstadoDaCena } from "../fluxo";

/** Ponto que a câmera centraliza (no viewBox 1600×900) e o zoom. */
export type Camera = { cx: number; cy: number; escala: number };

export type PacoteDeCena = {
  id: string;
  planos: Readonly<Record<string, Camera>>;
  estadoInicial: EstadoDaCena;
  /** Descrição curta do que está na cena agora (aria-label do SVG). */
  descrever: (estado: EstadoDaCena) => string;
  /** Partículas para o estado: faíscas, brasas, poeira ou nenhuma. */
  particulas: (estado: EstadoDaCena) => ModoDasParticulas;
  /** Indicadores do HUD que dependem do estado (ex.: pendências). Opcional. */
  indicadores?: (estado: EstadoDaCena) => IndicadorDoHud[];
};

/** Um indicador do HUD: o rótulo, o valor e o tom (o tom sempre acompanha o texto, nunca só a cor). */
export type IndicadorDoHud = {
  rotulo: string;
  valor: string;
  tom: "ok" | "atencao" | "risco" | "neutro";
};

export type ModoDasParticulas = "nenhuma" | "faiscas" | "brasas" | "poeira";

export const LARGURA_DA_CENA = 1600;
export const ALTURA_DA_CENA = 900;
const GERAL: Camera = { cx: 800, cy: 450, escala: 1 };

const rotulo = (mapa: Record<string, string>, valor: string | undefined, padrao: string) =>
  (valor && mapa[valor]) ?? padrao;

export const hospitalEnergia: PacoteDeCena = {
  id: "hospital-energia",
  planos: {
    wide: GERAL,
    icu: { cx: 380, cy: 430, escala: 1.7 },
    tech: { cx: 1040, cy: 540, escala: 1.5 },
    ppe: { cx: 980, cy: 560, escala: 1.9 },
    cab: { cx: 1215, cy: 430, escala: 2.2 },
    lever: { cx: 1250, cy: 470, escala: 2.7 }
  },
  estadoInicial: { icu: "none", epi: "0", lock: "0", led: "amber", state: "", tvt: "", tech: "" },
  descrever: (e) =>
    [
      "Corredor do hospital à noite, com a porta da UTI à esquerda e o quadro elétrico à direita.",
      rotulo(
        { ok: "A UTI está avisada e preparada.", alert: "Luz de alerta girando na porta da UTI." },
        e.icu,
        "A UTI não sabe da intervenção."
      ),
      e.epi === "1" ? "O técnico veste o EPI completo." : "O técnico está sem EPI.",
      e.lock === "1"
        ? "O disjuntor está travado com cadeado e etiqueta."
        : "O disjuntor não está bloqueado.",
      rotulo(
        {
          green: "Luz verde no quadro: sem tensão.",
          red: "Luz vermelha no quadro.",
          amber: "Luz âmbar: o quadro está aquecendo."
        },
        e.led,
        ""
      ),
      e.state === "arc"
        ? "Um arco elétrico explode no quadro."
        : e.state === "safe"
          ? "O quadro está desligado com segurança."
          : "",
      e.tech === "ferido"
        ? "O técnico foi atingido."
        : e.tech === "protegido"
          ? "O EPI protegeu o técnico."
          : ""
    ]
      .filter(Boolean)
      .join(" "),
  particulas: (e) =>
    e.state === "arc"
      ? "faiscas"
      : e.state === "safe"
        ? "poeira"
        : e.led === "amber"
          ? "brasas"
          : "poeira"
};

export const generico: PacoteDeCena = {
  id: "generico",
  planos: {},
  estadoInicial: {},
  descrever: () => "Cena do treinamento.",
  particulas: () => "poeira"
};

/**
 * Sala de gestão da escala (cenários de RH): painel da escala (grade D/N/F), ficha do
 * colaborador, relógio do descanso entre jornadas e a equipe do plantão.
 */
export const hospitalEscala: PacoteDeCena = {
  id: "hospital-escala",
  planos: {
    sala: GERAL,
    painel: { cx: 560, cy: 300, escala: 1.9 },
    ficha: { cx: 1110, cy: 520, escala: 2.1 },
    relogio: { cx: 1360, cy: 250, escala: 2.6 },
    equipe: { cx: 300, cy: 600, escala: 2 }
  },
  estadoInicial: { painel: "alerta", ficha: "pendente", relogio: "", escala: "errada", equipe: "" },
  descrever: (e) =>
    [
      "Sala de gestão da escala à noite: o painel da escala na parede, a ficha do colaborador na tela, o relógio e a equipe do plantão.",
      e.painel === "ok"
        ? "O painel da escala está em dia."
        : "O painel da escala mostra um alerta de falta.",
      e.escala === "ok"
        ? "A escala do plantão mostra o substituto no posto."
        : "A escala ainda aponta quem faltou.",
      e.ficha === "ok"
        ? "A ficha do substituto está com os documentos em dia."
        : "A ficha do substituto tem itens pendentes.",
      e.relogio === "ok"
        ? "O relógio mostra o descanso entre jornadas cumprido."
        : e.relogio === "curto"
          ? "O relógio mostra descanso entre jornadas abaixo do mínimo."
          : "",
      e.equipe === "ok"
        ? "A equipe confirmou quem cobre o posto."
        : e.equipe === "duvida"
          ? "A equipe está em dúvida sobre quem cobre o posto."
          : ""
    ]
      .filter(Boolean)
      .join(" "),
  particulas: () => "poeira"
};

/**
 * Escritório de gestão (os cenários do Leadership Lab: supervisor, coordenador, RH e administrativo):
 * a mesa de trabalho, a tela do sistema, a sala de reunião, a ficha de papel e o relógio com o
 * calendário. Cada plano comanda o objeto de mesmo nome com "ok", "alerta" ou "falha".
 */
export const escritorioGestao: PacoteDeCena = {
  id: ESCRITORIO_GESTAO.id,
  planos: {
    geral: GERAL,
    mesa: { cx: 570, cy: 690, escala: 2 },
    tela: { cx: 550, cy: 290, escala: 1.9 },
    reuniao: { cx: 1240, cy: 585, escala: 2.3 },
    documento: { cx: 1060, cy: 290, escala: 2.2 },
    relogio: { cx: 1380, cy: 260, escala: 2.2 }
  },
  estadoInicial: { mesa: "", tela: "", reuniao: "", documento: "", relogio: "" },
  descrever: (e) => {
    const frase = (
      valor: string | undefined,
      textos: { ok: string; alerta: string; falha: string; neutro: string }
    ) =>
      valor === "ok" || valor === "alerta" || valor === "falha" ? textos[valor] : textos.neutro;
    return [
      "Escritório de gestão: a tela do sistema, a ficha de papel, o relógio com o calendário, a sala de reunião e a mesa de trabalho.",
      frase(e.mesa, {
        ok: "A mesa está em ordem, com a luminária acesa.",
        alerta: "O telefone da mesa pisca em âmbar.",
        falha: "A mesa está bagunçada e o telefone pisca em vermelho.",
        neutro: "A mesa tem o monitor, o telefone e uma pilha de papéis."
      }),
      frase(e.tela, {
        ok: "A tela do sistema mostra o registro correto, com um selo de confirmação.",
        alerta: "A tela do sistema destaca uma linha em âmbar, com um aviso.",
        falha: "A tela do sistema destaca uma linha em vermelho, com um erro.",
        neutro: "A tela do sistema mostra uma planilha."
      }),
      frase(e.documento, {
        ok: "A ficha de papel está carimbada como conferida.",
        alerta: "A ficha de papel tem um carimbo de atenção.",
        falha: "A ficha de papel está torta e com um carimbo de erro.",
        neutro: "A ficha de papel está presa no quadro."
      }),
      frase(e.relogio, {
        ok: "O relógio e o calendário mostram o prazo em dia.",
        alerta: "O relógio e o calendário mostram o prazo apertado.",
        falha: "O relógio e o calendário mostram o prazo estourado.",
        neutro: "O relógio de parede e o calendário marcam o tempo passar."
      }),
      frase(e.reuniao, {
        ok: "Na sala de reunião, o balão mostra o alinhamento confirmado.",
        alerta: "Na sala de reunião, o balão mostra uma dúvida em aberto.",
        falha: "Na sala de reunião, o balão mostra um problema sem tratamento.",
        neutro: "Na sala de reunião, três pessoas em silhueta ao redor da mesa."
      })
    ].join(" ");
  },
  // Poeira no ar; brasas quando alguma frente falhou (a tensão da cena).
  particulas: (e) => (ESCRITORIO_GESTAO.planos.some((p) => e[p] === "falha") ? "brasas" : "poeira"),
  // Pendências: quantas frentes ainda não estão resolvidas ("ok"). Começa em 5, desce a cada "ok" e
  // sobe de volta se uma frente que estava ok passa a alerta ou falha.
  indicadores: (e) => {
    const pendentes = ESCRITORIO_GESTAO.planos.filter((p) => e[p] !== "ok").length;
    const falhou = ESCRITORIO_GESTAO.planos.some((p) => e[p] === "falha");
    const alertou = ESCRITORIO_GESTAO.planos.some((p) => e[p] === "alerta");
    return [
      {
        rotulo: "Pendências",
        valor: String(pendentes),
        tom: pendentes === 0 ? "ok" : falhou ? "risco" : alertou ? "atencao" : "neutro"
      }
    ];
  }
};

/**
 * "Dois chefes, duas urgências" (piloto da narrativa ramificada): o relógio disputado por dois ponteiros,
 * os cartões de tarefa e os dois chefes. Os planos seguem a ordem das 5 perguntas do cenário.
 */
export const admDoisChefes: PacoteDeCena = {
  id: "adm-dois-chefes",
  planos: {
    relogio: { cx: 800, cy: 300, escala: 1.9 },
    chefes: { cx: 800, cy: 600, escala: 1.25 },
    cartoes: { cx: 800, cy: 700, escala: 1.6 },
    chefea: { cx: 250, cy: 600, escala: 2.2 },
    canal: { cx: 800, cy: 790, escala: 1.9 }
  },
  estadoInicial: { ponteiros: "disputa", cartoes: "", chefeA: "", chefeB: "", clima: "tenso", canal: "" },
  descrever: (e) =>
    [
      "Um relógio enorme com dois ponteiros, o azul de Paulo e o violeta de Renata, e a marca vermelha das 16 horas.",
      e.ponteiros === "alinhados"
        ? "Os dois ponteiros estão lado a lado, apontando o mesmo prazo."
        : e.ponteiros === "domina"
          ? "O ponteiro de Paulo domina o relógio e empurra o de Renata."
          : "Os dois ponteiros disputam o mesmo relógio.",
      e.cartoes === "fila"
        ? "Os cartões de tarefa estão organizados em fila, com marca de conferido."
        : e.cartoes === "rachados"
          ? "Os cartões de tarefa estão rachados, com aviso de atenção."
          : e.cartoes === "caindo"
            ? "Os cartões de tarefa estão caindo, marcados com erro."
            : "Os cartões de tarefa flutuam soltos.",
      e.chefeA === "ok"
        ? "Paulo está satisfeito."
        : e.chefeA === "irritado"
          ? "Paulo está irritado."
          : "Paulo espera na sua mesa.",
      e.chefeB === "ok"
        ? "Renata está satisfeita."
        : e.chefeB === "irritado"
          ? "Renata está irritada."
          : "Renata espera na sua mesa.",
      e.canal === "ok" ? "Um canal único de pedidos está ativo." : ""
    ]
      .filter(Boolean)
      .join(" "),
  particulas: (e) => (e.clima === "critico" ? "brasas" : "poeira"),
  indicadores: (e) => [
    {
      rotulo: "Clima",
      valor: e.clima === "calmo" ? "Calmo" : e.clima === "critico" ? "Crítico" : "Tenso",
      tom: e.clima === "calmo" ? "ok" : e.clima === "critico" ? "risco" : "atencao"
    }
  ]
};

const climaIndicador = (e: EstadoDaCena): IndicadorDoHud[] => [
  {
    rotulo: "Clima",
    valor: e.clima === "calmo" ? "Calmo" : e.clima === "critico" ? "Crítico" : "Tenso",
    tom: e.clima === "calmo" ? "ok" : e.clima === "critico" ? "risco" : "atencao"
  }
];

/** "Duas áreas, um recurso" (piloto): a esfera luminosa (o veículo) disputada por Manutenção e Compras. */
export const cooEsfera: PacoteDeCena = {
  id: "coo-esfera-disputada",
  planos: {
    pedidos: { cx: 800, cy: 470, escala: 1.7 },
    janelas: { cx: 800, cy: 450, escala: 2.2 },
    agenda: { cx: 800, cy: 720, escala: 1.8 },
    excecao: { cx: 1300, cy: 300, escala: 2.1 },
    revisao: { cx: 800, cy: 450, escala: 1.15 }
  },
  estadoInicial: { esfera: "inteira", areaA: "", areaB: "", agenda: "", clima: "tenso" },
  descrever: (e) =>
    [
      "Uma esfera luminosa com um veículo, disputada por duas mãos: a laranja da Manutenção e a azul de Compras.",
      e.esfera === "dividida"
        ? "A esfera se dividiu em duas metades, uma para cada área."
        : e.esfera === "lado"
          ? "A esfera ficou toda do lado da Manutenção."
          : e.esfera === "rachada"
            ? "A esfera está rachada, com sinal de erro."
            : "As duas áreas empurram a esfera, cada uma para o seu lado.",
      e.areaA === "irritada" ? "A Manutenção está irritada." : e.areaA === "ok" ? "A Manutenção está satisfeita." : "",
      e.areaB === "irritada" ? "Compras está irritada." : e.areaB === "ok" ? "Compras está satisfeita." : "",
      e.agenda === "ok" ? "Uma agenda compartilhada da semana está ativa." : ""
    ]
      .filter(Boolean)
      .join(" "),
  particulas: (e) => (e.esfera === "rachada" || e.clima === "critico" ? "faiscas" : "poeira"),
  indicadores: climaIndicador
};

/** "Dois colegas, uma crise" (piloto): o redemoinho de duas cores sobre a mesa de mediação. */
export const rhRedemoinho: PacoteDeCena = {
  id: "rh-redemoinho",
  planos: {
    redemoinho: { cx: 800, cy: 380, escala: 1.5 },
    mesa: { cx: 800, cy: 700, escala: 1.5 },
    acordo: { cx: 800, cy: 640, escala: 1.5 },
    equipe: { cx: 800, cy: 200, escala: 2 },
    fecho: { cx: 800, cy: 420, escala: 1.2 }
  },
  estadoInicial: { redemoinho: "forte", mesa: "", colegaA: "", colegaB: "", equipe: "", clima: "tenso" },
  descrever: (e) =>
    [
      "Um redemoinho de duas cores, a rosa de Rafael e a ciano de Camila, sobre a mesa de mediação.",
      e.redemoinho === "calmo"
        ? "O redemoinho desacelerou."
        : e.redemoinho === "fio"
          ? "As duas cores viraram um fio só."
          : e.redemoinho === "volta"
            ? "O redemoinho voltou, com um aro de alerta."
            : "O redemoinho gira forte.",
      e.mesa === "regras" ? "Sobre a mesa, as regras de respeito." : e.mesa === "acordo" ? "Sobre a mesa, o acordo assinado pelos dois." : "",
      e.colegaA === "irritado" ? "Rafael está irritado." : e.colegaA === "ok" ? "Rafael está tranquilo." : "",
      e.colegaB === "irritado" ? "Camila está irritada." : e.colegaB === "ok" ? "Camila está tranquila." : "",
      e.equipe === "tensa" ? "A equipe, ao fundo, está tensa." : e.equipe === "ok" ? "A equipe, ao fundo, está tranquila." : ""
    ]
      .filter(Boolean)
      .join(" "),
  particulas: (e) => (e.redemoinho === "volta" || e.clima === "critico" ? "brasas" : "poeira"),
  indicadores: climaIndicador
};

/** "Preventiva ou corretiva?" (piloto): o kanban em camadas com as OS, o diretor e a equipe. */
export const supKanban: PacoteDeCena = {
  id: "sup-kanban-3d",
  planos: {
    fila: { cx: 800, cy: 520, escala: 1.15 },
    diretor: { cx: 1380, cy: 200, escala: 2.2 },
    equipe: { cx: 800, cy: 900, escala: 1.6 },
    emergencia: { cx: 580, cy: 500, escala: 1.4 },
    registro: { cx: 1300, cy: 740, escala: 1.9 }
  },
  estadoInicial: { fila: "", emergencia: "", diretor: "", equipe: "", registro: "", clima: "tenso" },
  descrever: (e) =>
    [
      "Um quadro kanban com três raias, crítica, urgente e preventiva, e dez ordens de serviço.",
      e.fila === "ordenada"
        ? "As ordens de serviço estão organizadas por raia, as críticas no alto."
        : e.fila === "furada"
          ? "Um cartão preventivo furou a fila e passou na frente das críticas."
          : "As ordens de serviço estão espalhadas, fora das suas raias.",
      e.emergencia === "sim" ? "Uma emergência acabou de cair no meio do quadro." : e.emergencia === "absorvida" ? "A emergência foi absorvida na fila." : "",
      e.diretor === "irritado" ? "O diretor está irritado." : e.diretor === "ok" ? "O diretor aceitou o prazo." : "",
      e.equipe === "cansada" ? "A equipe de quatro técnicos está cansada." : e.equipe === "ok" ? "A equipe de quatro técnicos está em bom ritmo." : "",
      e.registro === "ok" ? "A fila de amanhã está ajustada e registrada." : ""
    ]
      .filter(Boolean)
      .join(" "),
  particulas: (e) => (e.clima === "critico" ? "brasas" : "poeira"),
  indicadores: climaIndicador
};

const pacotes: Readonly<Record<string, PacoteDeCena>> = {
  [cooEsfera.id]: cooEsfera,
  [rhRedemoinho.id]: rhRedemoinho,
  [supKanban.id]: supKanban,
  [admDoisChefes.id]: admDoisChefes,
  [hospitalEnergia.id]: hospitalEnergia,
  [hospitalEscala.id]: hospitalEscala,
  [escritorioGestao.id]: escritorioGestao,
  ...Object.fromEntries(Object.values(mundosDeclarativos).map((m) => [m.id, pacoteDeDecl(m)]))
};

/** O pacote pelo id; desconhecido = genérico. */
export function pacoteDeCena(id: string): PacoteDeCena {
  return pacotes[id] ?? generico;
}

/** O plano de câmera; desconhecido = plano geral. */
export function cameraDoPlano(pacote: PacoteDeCena, plano: string | undefined): Camera {
  return (plano && pacote.planos[plano]) || GERAL;
}

/** O transform SVG que centraliza a câmera no quadro. */
export function transformDaCamera({ cx, cy, escala }: Camera, tremor = { x: 0, y: 0 }): string {
  const x = LARGURA_DA_CENA / 2 - cx * escala + tremor.x;
  const y = ALTURA_DA_CENA / 2 - cy * escala + tremor.y;
  return `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${escala.toFixed(4)})`;
}
