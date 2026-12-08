// Os mundos do Administrativo geral (declarativos). O vocabulário de cada mundo (as chaves do estado)
// é o que as alternativas mandam em `efeito`. ADM-02 tem mundo próprio (adm-dois-chefes).
import type { MundoDecl } from "../declarativo";
import { AMBAR, AZUL, cor, NEUTRO, p, plano, selo, VERDE, VERMELHO, VIOLETA } from "./base";

const clima = { calmo: "O clima da sala está calmo.", tenso: "O clima da sala está tenso.", critico: "O clima da sala está crítico." };

/** ADM-01: seis ASO em etiquetas que passam de vermelho a verde conforme o prazo é tratado. */
const documentoVencido: MundoDecl = {
  id: "adm-documento-vencido",
  planos: { docs: plano(800, 340, 1.35), lista: plano(800, 340, 1.5), gestores: plano(420, 640, 1.5), colab: plano(800, 640, 1.5), alertas: plano(1240, 640, 1.6) },
  estadoInicial: { docs: "", gestores: "", colab: "", alertas: "" },
  intro: "Uma pasta digital com seis ASO em etiquetas: dois já vencidos e quatro perto do prazo.",
  frases: {
    docs: { listados: "Os documentos vencidos e a vencer estão listados.", agendados: "Os exames vencidos estão agendados.", regular: "Todos os documentos estão em dia.", adulterado: "As datas foram alteradas no sistema; o documento não está regular." },
    gestores: { avisados: "Os gestores foram avisados.", irritado: "Um gestor está irritado." },
    colab: { ok: "Os colaboradores entenderam e colaboram.", resistente: "Os colaboradores resistem e há dúvidas." },
    alertas: { ok: "Os alertas de 60, 30 e 15 dias estão ativos, com responsável.", sem: "Não há alerta de vencimento." },
    clima
  },
  pecas: [
    ...[0, 1, 2, 3, 4, 5].map((i) =>
      p(`aso${i}`, "documento", 280 + i * 208, 340, i < 2 ? "Vencido" : "A vencer", i < 2 ? VERMELHO : AMBAR, {
        base: selo(i < 2 ? "erro" : "alerta"),
        quando: {
          docs: {
            listados: { rotulo: i < 2 ? "Vencido" : "A vencer" },
            agendados: cor(AMBAR, "alerta", { rotulo: i < 2 ? "Agendado" : "A vencer" }),
            regular: cor(VERDE, "ok", { rotulo: "Em dia" }),
            adulterado: cor(VERDE, "erro", { rotulo: "Data alterada" })
          }
        }
      })
    ),
    p("gestores", "pessoa", 420, 650, "Gestores", AZUL, { w: 100, h: 160, quando: { gestores: { avisados: selo("ok"), irritado: selo("alerta", { treme: true }) } } }),
    p("colab", "pessoa", 800, 650, "Colaboradores", VIOLETA, { w: 100, h: 160, quando: { colab: { ok: selo("ok"), resistente: selo("alerta", { treme: true }) } } }),
    p("alertas", "relogio", 1240, 640, "Alertas", NEUTRO, { w: 150, h: 150, quando: { alertas: { ok: cor(VERDE, "ok", { rotulo: "60 · 30 · 15" }), sem: selo("alerta") } } })
  ]
};

/** ADM-03: a planilha errada que vira cópias pela empresa até o envio ser contido. */
const planilhaErrada: MundoDecl = {
  id: "adm-planilha-errada",
  planos: { planilha: plano(320, 340, 1.5), copias: plano(900, 340, 1.3), alerta: plano(800, 640, 1.6), gestor: plano(1240, 640, 1.5), conferencia: plano(420, 640, 1.6) },
  estadoInicial: { envio: "", aviso: "", gestor: "", conferencia: "" },
  intro: "Uma planilha com dados que não deveriam ter saído, no centro de um envio por e-mail.",
  frases: {
    envio: { espalhado: "O arquivo foi encaminhado e se multiplica em cópias.", contido: "O envio foi contido e as cópias foram recolhidas." },
    aviso: { ok: "Quem recebeu foi avisado para apagar o arquivo.", atrasado: "O aviso demorou e o arquivo já circulou." },
    gestor: { ok: "O gestor está ciente e acompanha.", irritado: "O gestor está irritado por saber tarde." },
    conferencia: { ok: "Passou a haver conferência antes de enviar.", sem: "Não há conferência antes do envio." },
    clima
  },
  pecas: [
    p("planilha", "documento", 320, 340, "Planilha", AMBAR, { base: selo("alerta"), quando: { envio: { espalhado: cor(VERMELHO, "erro"), contido: cor(VERDE, "ok") } } }),
    ...[0, 1, 2].map((i) =>
      p(`copia${i}`, "documento", 640 + i * 250, 340 + (i % 2) * 40, "Cópia", VERMELHO, {
        w: 110,
        h: 150,
        base: { opacidade: 0 },
        quando: { envio: { espalhado: { opacidade: 1, selo: "erro", giro: i * 6 - 6 }, contido: { opacidade: 0.15 } } }
      })
    ),
    p("aviso", "aviso", 800, 650, "Aviso", NEUTRO, { w: 130, h: 115, base: { opacidade: 0.35 }, quando: { aviso: { ok: cor(VERDE, "ok", { opacidade: 1 }), atrasado: cor(VERMELHO, "erro", { opacidade: 1 }) } } }),
    p("gestor", "pessoa", 1240, 650, "Gestor", AZUL, { w: 100, h: 160, quando: { gestor: { ok: selo("ok"), irritado: selo("alerta", { treme: true }) } } }),
    p("conferencia", "cadeado", 420, 640, "Conferência", NEUTRO, { w: 100, h: 120, base: { opacidade: 0.4 }, quando: { conferencia: { ok: cor(VERDE, "ok", { opacidade: 1 }), sem: selo("alerta", { opacidade: 1 }) } } })
  ]
};

/** ADM-04: o balcão com um colaborador irritado: uma onda de cor que esfria conforme a escuta. */
const colaboradorIrritado: MundoDecl = {
  id: "adm-colaborador-irritado",
  planos: { balcao: plano(800, 360, 1.4), onda: plano(400, 360, 1.5), voce: plano(1200, 360, 1.5), registro: plano(800, 650, 1.6), chefia: plano(1380, 640, 1.6) },
  estadoInicial: { animo: "", registro: "", chefia: "" },
  intro: "Um balcão de atendimento: de um lado o colaborador irritado, do outro você, com uma onda de cor entre os dois.",
  frases: {
    animo: { esfriando: "A irritação começa a esfriar.", calmo: "A conversa está calma e o colaborador foi ouvido.", pior: "A discussão escalou e atrai os olhares." },
    registro: { ok: "O atendimento ficou registrado.", sem: "Nada foi registrado." },
    chefia: { ok: "A chefia foi informada.", irritada: "A chefia soube tarde e se irritou." },
    clima
  },
  pecas: [
    p("onda", "onda", 800, 330, "Irritação", VERMELHO, { w: 360, h: 360, base: selo("erro"), quando: { animo: { esfriando: cor(AMBAR, "alerta", { rotulo: "Esfriando", escala: 0.8 }), calmo: cor(VERDE, "ok", { rotulo: "Calma", escala: 0.55 }), pior: cor(VERMELHO, "erro", { escala: 1.15, treme: true }) } } }),
    p("colab", "pessoa", 430, 420, "Colaborador", VIOLETA, { w: 110, h: 180 }),
    p("voce", "pessoa", 1170, 420, "Você", AZUL, { w: 110, h: 180 }),
    p("balcao", "mesa", 800, 620, "", NEUTRO, { w: 700, h: 60 }),
    p("registro", "documento", 800, 700, "Registro", NEUTRO, { w: 90, h: 120, base: { opacidade: 0.35 }, quando: { registro: { ok: cor(VERDE, "ok", { opacidade: 1 }), sem: selo("alerta", { opacidade: 1 }) } } }),
    p("chefia", "pessoa", 1400, 660, "Chefia", AMBAR, { w: 90, h: 140, base: { opacidade: 0.45 }, quando: { chefia: { ok: { opacidade: 1, selo: "ok" }, irritada: { opacidade: 1, selo: "alerta", treme: true } } } })
  ]
};

/** ADM-05: o calendário do fechamento do ponto, com a pilha de pendências e o relógio do prazo. */
const fechamentoPonto: MundoDecl = {
  id: "adm-fechamento-ponto",
  planos: { calendario: plano(800, 330, 1.3), pendencias: plano(380, 600, 1.6), prazo: plano(1220, 600, 1.7), gestores: plano(800, 640, 1.6), registro: plano(800, 640, 1.8) },
  estadoInicial: { calendario: "", pendencias: "", prazo: "", gestores: "" },
  intro: "O calendário do fechamento do ponto, com a pilha de pendências e o relógio da data-limite.",
  frases: {
    calendario: { organizado: "Os dias do fechamento estão organizados em etapas.", estourado: "Os dias estouraram e as etapas se atropelam." },
    pendencias: { tratadas: "As pendências foram tratadas e a pilha diminuiu.", crescendo: "As pendências crescem sem tratamento." },
    prazo: { ok: "O prazo será cumprido.", estourado: "O prazo foi ultrapassado." },
    gestores: { ok: "Os gestores enviaram as justificativas.", irritado: "Os gestores resistem a enviar as justificativas." },
    clima
  },
  pecas: [
    ...[0, 1, 2, 3, 4].map((i) =>
      p(`dia${i}`, "cartao", 360 + i * 220, 330, ["Revisar", "Cobrar", "Ajustar", "Conferir", "Fechar"][i]!, AMBAR, {
        w: 180,
        h: 110,
        base: selo("alerta"),
        quando: { calendario: { organizado: cor(VERDE, "ok"), estourado: cor(VERMELHO, "erro", { giro: i % 2 ? 5 : -5, dy: i * 8 }) } }
      })
    ),
    p("pendencias", "pilha", 380, 650, "Pendências", AMBAR, { base: selo("alerta"), quando: { pendencias: { tratadas: cor(VERDE, "ok", { escala: 0.7 }), crescendo: cor(VERMELHO, "erro", { escala: 1.35 }) } } }),
    p("prazo", "relogio", 1220, 650, "Prazo", AMBAR, { w: 160, h: 160, quando: { prazo: { ok: cor(VERDE, "ok"), estourado: cor(VERMELHO, "erro", { treme: true }) } } }),
    p("gestores", "pessoa", 800, 650, "Gestores", AZUL, { w: 90, h: 140, quando: { gestores: { ok: selo("ok"), irritado: selo("alerta", { treme: true }) } } })
  ]
};

/** ADM-06: o fluxograma de pagamento, com uma linha tentando desviar do controle. */
const pagamentoForaDoFluxo: MundoDecl = {
  id: "adm-pagamento-fora-do-fluxo",
  planos: { fluxo: plano(800, 360, 1.25), desvio: plano(800, 220, 1.5), aprovacao: plano(790, 360, 1.7), chefia: plano(1300, 640, 1.6), registro: plano(500, 640, 1.7) },
  estadoInicial: { fluxo: "", aprovacao: "", chefia: "", registro: "" },
  intro: "Um fluxograma de pagamento: pedido, aprovação, financeiro e pagamento, com uma linha tentando desviar.",
  frases: {
    fluxo: { desvio: "O pagamento tenta passar por fora, sem aprovação.", regular: "O pagamento segue o fluxo completo." },
    aprovacao: { feita: "A aprovação foi obtida.", pendente: "A aprovação está pendente." },
    chefia: { ok: "A chefia foi informada e apoia.", irritada: "A chefia está irritada com a demora." },
    registro: { ok: "O caso ficou registrado.", sem: "O caso não foi registrado." },
    clima
  },
  pecas: [
    ...["Pedido", "Aprovação", "Financeiro", "Pagamento"].map((rot, i) =>
      p(`etapa${i}`, "cartao", 340 + i * 306, 400, rot, NEUTRO, {
        w: 220,
        h: 120,
        base: i === 3 ? selo("alerta") : undefined,
        quando: i === 1 ? { aprovacao: { feita: cor(VERDE, "ok"), pendente: selo("alerta") } } : i === 3 ? { fluxo: { regular: cor(VERDE, "ok"), desvio: cor(VERMELHO, "erro") } } : undefined
      })
    ),
    p("desvio", "seta", 800, 220, "Fora do fluxo", VERMELHO, { w: 760, base: { opacidade: 0 }, quando: { fluxo: { desvio: { opacidade: 1, selo: "erro" }, regular: { opacidade: 0 } } } }),
    p("chefia", "pessoa", 1300, 660, "Chefia", AMBAR, { w: 90, h: 140, quando: { chefia: { ok: selo("ok"), irritada: selo("alerta", { treme: true }) } } }),
    p("registro", "documento", 500, 650, "Registro", NEUTRO, { w: 90, h: 120, base: { opacidade: 0.35 }, quando: { registro: { ok: cor(VERDE, "ok", { opacidade: 1 }), sem: selo("alerta", { opacidade: 1 }) } } })
  ]
};

/** ADM-07: a esteira antiga que se reconfigura em blocos novos. */
const processoMudou: MundoDecl = {
  id: "adm-processo-mudou",
  planos: { esteira: plano(800, 340, 1.3), blocos: plano(800, 340, 1.6), equipe: plano(420, 640, 1.6), guia: plano(1180, 640, 1.7), clima: plano(800, 640, 1.4) },
  estadoInicial: { processo: "", equipe: "", guia: "" },
  intro: "Uma esteira de processo antiga, com quatro blocos, se reconfigurando para o jeito novo.",
  frases: {
    processo: { novo: "Os blocos se reencaixam no processo novo.", perdido: "Os blocos se soltam e o processo se perde no meio." },
    equipe: { ok: "A equipe entendeu a mudança e segue.", resistente: "A equipe resiste e continua no jeito antigo." },
    guia: { ok: "Um guia curto do processo novo está disponível.", sem: "Ninguém recebeu um guia do processo novo." },
    clima
  },
  pecas: [
    ...["Receber", "Conferir", "Aprovar", "Arquivar"].map((rot, i) =>
      p(`bloco${i}`, "caixa", 340 + i * 300, 340, rot, NEUTRO, {
        w: 190,
        h: 130,
        quando: { processo: { novo: cor(AZUL, "ok", { dy: i % 2 ? -26 : 26 }), perdido: cor(VERMELHO, "erro", { giro: i * 8 - 12, dy: i * 20 }) } }
      })
    ),
    p("equipe", "pessoa", 420, 660, "Equipe", VIOLETA, { w: 100, h: 160, quando: { equipe: { ok: selo("ok"), resistente: selo("alerta", { treme: true }) } } }),
    p("guia", "documento", 1180, 650, "Guia novo", NEUTRO, { w: 100, h: 140, base: { opacidade: 0.35 }, quando: { guia: { ok: cor(VERDE, "ok", { opacidade: 1 }), sem: selo("alerta", { opacidade: 1 }) } } })
  ]
};

/** ADM-08: o documento com camadas de acesso que se fecham, e o cadeado da confidencialidade. */
const informacaoNaoEraSua: MundoDecl = {
  id: "adm-informacao-sigilo",
  planos: { documento: plano(800, 340, 1.4), cadeado: plano(1100, 340, 1.7), colega: plano(420, 640, 1.6), gestor: plano(1180, 640, 1.6), registro: plano(800, 650, 1.7) },
  estadoInicial: { acesso: "", colega: "", gestor: "", registro: "" },
  intro: "Um documento com dados de outra pessoa, em camadas de acesso, e um cadeado ao lado.",
  frases: {
    acesso: { fechado: "O acesso foi fechado e o conteúdo, protegido.", vazado: "O conteúdo vazou para quem não devia ver." },
    colega: { ok: "O colega foi orientado com respeito.", irritado: "O colega se sentiu exposto e se irritou." },
    gestor: { ok: "O gestor responsável foi avisado.", irritado: "O gestor soube tarde e se irritou." },
    registro: { ok: "O incidente ficou registrado.", sem: "Nada foi registrado." },
    clima
  },
  pecas: [
    p("documento", "documento", 800, 340, "Dados de terceiros", AMBAR, { w: 190, h: 240, base: selo("alerta"), quando: { acesso: { fechado: cor(VERDE, "ok"), vazado: cor(VERMELHO, "erro", { giro: 6, dx: -30 }) } } }),
    p("cadeado", "cadeado", 1100, 350, "Acesso", AMBAR, { w: 120, h: 140, base: selo("alerta"), quando: { acesso: { fechado: cor(VERDE, "ok"), vazado: cor(VERMELHO, "erro") } } }),
    p("colega", "pessoa", 420, 660, "Colega", VIOLETA, { w: 100, h: 160, quando: { colega: { ok: selo("ok"), irritado: selo("alerta", { treme: true }) } } }),
    p("gestor", "pessoa", 1180, 660, "Gestor", AZUL, { w: 100, h: 160, quando: { gestor: { ok: selo("ok"), irritado: selo("alerta", { treme: true }) } } }),
    p("registro", "documento", 800, 650, "Registro", NEUTRO, { w: 90, h: 120, base: { opacidade: 0.35 }, quando: { registro: { ok: cor(VERDE, "ok", { opacidade: 1 }), sem: selo("alerta", { opacidade: 1 }) } } })
  ]
};

/** ADM-09: a mesa do colega sobrecarregado, com pilhas de papéis que crescem ou se dividem. */
const colegaSobrecarregado: MundoDecl = {
  id: "adm-colega-sobrecarregado",
  planos: { pilha: plano(500, 380, 1.5), colega: plano(420, 400, 1.6), ajuda: plano(800, 380, 1.5), voce: plano(1180, 400, 1.6), gestor: plano(1380, 650, 1.6) },
  estadoInicial: { carga: "", colega: "", ajuda: "", gestor: "" },
  intro: "A mesa de um colega com pilhas de papéis, e você do outro lado, com uma mão estendida.",
  frases: {
    carga: { dividida: "A carga foi dividida e as pilhas diminuíram.", aumenta: "A carga continua e as pilhas crescem." },
    colega: { ok: "O colega respira e retoma o ritmo.", cansado: "O colega está exausto." },
    ajuda: { ok: "A ajuda combinada segue um critério claro.", sem: "Não há combinação de ajuda." },
    gestor: { ok: "O gestor foi envolvido e redistribuiu.", irritado: "O gestor foi acionado tarde e se irritou." },
    clima
  },
  pecas: [
    p("pilha1", "pilha", 500, 400, "Pedidos", AMBAR, { w: 220, h: 170, base: selo("alerta"), quando: { carga: { dividida: cor(VERDE, "ok", { escala: 0.7 }), aumenta: cor(VERMELHO, "erro", { escala: 1.3 }) } } }),
    p("pilha2", "pilha", 280, 420, "Relatórios", AMBAR, { w: 180, h: 140, base: selo("alerta"), quando: { carga: { dividida: cor(VERDE, "ok", { escala: 0.55, dx: 480, dy: 10 }), aumenta: cor(VERMELHO, "erro", { escala: 1.2 }) } } }),
    p("colega", "pessoa", 640, 660, "Colega", VIOLETA, { w: 100, h: 160, quando: { colega: { ok: selo("ok"), cansado: selo("alerta", { treme: true }) } } }),
    p("ajuda", "seta", 920, 560, "Ajuda", NEUTRO, { w: 280, base: { opacidade: 0.3 }, quando: { ajuda: { ok: cor(VERDE, "ok", { opacidade: 1 }), sem: selo("alerta", { opacidade: 1 }) } } }),
    p("voce", "pessoa", 1180, 660, "Você", AZUL, { w: 100, h: 160 }),
    p("gestor", "pessoa", 1420, 400, "Gestor", AMBAR, { w: 80, h: 130, base: { opacidade: 0.4 }, quando: { gestor: { ok: { opacidade: 1, selo: "ok" }, irritado: { opacidade: 1, selo: "alerta", treme: true } } } })
  ]
};

/** ADM-10: dois cartões de cadastro sobrepostos, que se fundem ou se apagam. */
const cadastroDuplicado: MundoDecl = {
  id: "adm-cadastro-duplicado",
  planos: { cartoes: plano(800, 350, 1.5), dados: plano(800, 350, 1.8), historico: plano(1220, 640, 1.7), regra: plano(420, 640, 1.8), responsavel: plano(800, 650, 1.6) },
  estadoInicial: { cadastro: "", historico: "", regra: "", responsavel: "" },
  intro: "Dois cartões de cadastro quase idênticos, sobrepostos, com o histórico do colaborador ao lado.",
  frases: {
    cadastro: { unificado: "Os dois cadastros foram unificados em um só, com os dados conferidos.", apagado: "Um cadastro foi apagado sem conferir e dados se perderam." },
    historico: { ok: "O histórico foi preservado.", perdido: "O histórico se perdeu." },
    regra: { ok: "Há uma validação que impede novos duplicados.", sem: "Nada impede novos duplicados." },
    responsavel: { ok: "O responsável pelo cadastro foi avisado.", irritado: "O responsável soube tarde e se irritou." },
    clima
  },
  pecas: [
    p("cadastroA", "cartao", 780, 350, "Cadastro 1", AZUL, { w: 250, h: 150, base: selo("alerta"), quando: { cadastro: { unificado: cor(VERDE, "ok", { rotulo: "Unificado", dx: 20 }), apagado: cor(VERMELHO, "erro", { opacidade: 0.5 }) } } }),
    p("cadastroB", "cartao", 840, 380, "Cadastro 2", VIOLETA, { w: 250, h: 150, base: selo("alerta"), quando: { cadastro: { unificado: { opacidade: 0, dx: -40 }, apagado: { opacidade: 0.15, dy: 40 } } } }),
    p("historico", "documento", 1220, 650, "Histórico", NEUTRO, { w: 100, h: 140, base: { opacidade: 0.45 }, quando: { historico: { ok: cor(VERDE, "ok", { opacidade: 1 }), perdido: cor(VERMELHO, "erro", { opacidade: 1 }) } } }),
    p("regra", "cadeado", 420, 650, "Validação", NEUTRO, { w: 100, h: 120, base: { opacidade: 0.4 }, quando: { regra: { ok: cor(VERDE, "ok", { opacidade: 1 }), sem: selo("alerta", { opacidade: 1 }) } } }),
    p("responsavel", "pessoa", 800, 670, "Responsável", AMBAR, { w: 90, h: 140, quando: { responsavel: { ok: selo("ok"), irritado: selo("alerta", { treme: true }) } } })
  ]
};

export const mundosAdm: readonly MundoDecl[] = [
  documentoVencido,
  planilhaErrada,
  colaboradorIrritado,
  fechamentoPonto,
  pagamentoForaDoFluxo,
  processoMudou,
  informacaoNaoEraSua,
  colegaSobrecarregado,
  cadastroDuplicado
];
