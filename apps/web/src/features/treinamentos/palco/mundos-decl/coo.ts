// Os mundos do Coordenador (declarativos). O vocabulário de cada mundo é o que as alternativas mandam.
import type { MundoDecl } from "../declarativo";
import { AMBAR, apagada, AZUL, checa, cor, FRASES_CLIMA as clima, humor, LARANJA, NEUTRO, p, plano, selo, VERDE, VERMELHO, VIOLETA } from "./base";

/** COO-01: três barras de gasto (fixos, obrigatórios, adiáveis) que o corte encolhe com ou sem critério. */
const corteOrcamento: MundoDecl = {
  id: "coo-corte-orcamento",
  planos: { barras: plano(800, 440, 1.3), criterio: plano(800, 440, 1.5), contratos: plano(1240, 650, 1.6), equipe: plano(420, 650, 1.6), diretoria: plano(800, 650, 1.6) },
  estadoInicial: { corte: "", contratos: "", equipe: "", diretoria: "" },
  intro: "Três barras de gasto, fixos, obrigatórios e adiáveis, sob um corte de quinze por cento do orçamento.",
  frases: {
    corte: { criterioso: "O corte atinge só o que é adiável, com critério.", proporcional: "O corte é igual em todas as áreas e atinge as críticas.", drastico: "Um serviço crítico foi cortado e parou." },
    contratos: { ok: "A renegociação de contratos gerou economia sem perder serviço.", multa: "Pagamentos adiados geraram multa." },
    equipe: { ok: "Os supervisores entendem os critérios.", irritado: "Os supervisores estão irritados." },
    diretoria: { ok: "A diretoria valoriza a transparência.", irritado: "A diretoria desconfia do relatório." },
    clima
  },
  pecas: [
    p("fixos", "barra", 480, 520, "Fixos", AZUL, { h: 230, quando: { corte: { criterioso: cor(AZUL, "ok"), proporcional: cor(AMBAR, "alerta", { escala: 0.8 }), drastico: cor(AMBAR, "alerta") } } }),
    p("obrigatorios", "barra", 800, 520, "Obrigatórios", VIOLETA, { h: 190, quando: { corte: { criterioso: cor(VIOLETA, "ok"), proporcional: cor(VERMELHO, "erro", { escala: 0.8 }), drastico: cor(VERMELHO, "erro", { escala: 0.4 }) } } }),
    p("adiaveis", "barra", 1120, 520, "Adiáveis", NEUTRO, { h: 160, quando: { corte: { criterioso: { escala: 0.55, selo: "ok" }, proporcional: { escala: 0.8, selo: "alerta" }, drastico: { escala: 0.8 } } } }),
    p("contratos", "moeda", 1240, 660, "Contratos", AMBAR, { w: 100, h: 100, base: apagada, quando: { contratos: { ok: cor(VERDE, "ok", { opacidade: 1 }), multa: cor(VERMELHO, "erro", { opacidade: 1 }) } } }),
    p("equipe", "pessoa", 420, 660, "Supervisores", AZUL, { w: 100, h: 160, quando: humor("equipe") }),
    p("diretoria", "pessoa", 800, 670, "Diretoria", AMBAR, { w: 90, h: 140, quando: humor("diretoria") })
  ]
};

/** COO-02: a pilha de contratos, o carimbo de prazo e as três propostas. */
const contratoVencendo: MundoDecl = {
  id: "coo-contrato-vencendo",
  planos: { proposta: plano(500, 350, 1.5), negociacao: plano(800, 350, 1.5), clausulas: plano(1100, 350, 1.6), aprovacao: plano(1240, 650, 1.6), acompanhamento: plano(420, 650, 1.6) },
  estadoInicial: { contrato: "", prazo: "", fornecedor: "", aprovacao: "", indicadores: "" },
  intro: "Uma pilha de documentos com o contrato de limpeza hospitalar e um relógio de prazo de doze dias.",
  frases: {
    contrato: { negociado: "O contrato foi renegociado com metas de qualidade.", vencido: "O contrato venceu sem solução." },
    prazo: { folga: "Há folga até o vencimento.", estourado: "O prazo estourou." },
    fornecedor: { ok: "O fornecedor está engajado.", irritado: "O fornecedor se irritou." },
    aprovacao: { ok: "A aprovação saiu a tempo.", irritada: "O responsável foi acionado à última hora e se irritou." },
    indicadores: { ok: "Os indicadores mensais estão sendo medidos.", sem: "Não há indicadores para cobrar." },
    clima
  },
  pecas: [
    p("contrato", "pilha", 780, 350, "Contrato", AMBAR, { w: 220, h: 170, base: selo("alerta"), quando: { contrato: { negociado: cor(VERDE, "ok"), vencido: cor(VERMELHO, "erro") } } }),
    p("prazo", "relogio", 380, 360, "12 dias", AMBAR, { w: 170, h: 170, quando: { prazo: { folga: cor(VERDE, "ok", { rotulo: "No prazo" }), estourado: cor(VERMELHO, "erro", { rotulo: "Vencido", treme: true }) } } }),
    p("fornecedor", "pessoa", 1180, 400, "Fornecedor", VIOLETA, { w: 100, h: 170, quando: humor("fornecedor") }),
    p("aprovacao", "pessoa", 1240, 670, "Alçada", AMBAR, { w: 90, h: 140, base: apagada, quando: { aprovacao: { ok: { opacidade: 1, selo: "ok" }, irritada: { opacidade: 1, selo: "alerta", treme: true } } } }),
    p("indicadores", "tela", 560, 680, "Indicadores", AZUL, { w: 230, h: 130, base: apagada, quando: checa("indicadores") })
  ]
};

/** COO-04: a planilha em 3D onde um número pisca (a divergência de R$ 18 mil). */
const numerosNaoFecham: MundoDecl = {
  id: "coo-numeros-nao-fecham",
  planos: { saldo: plano(800, 340, 1.5), lancamentos: plano(560, 340, 1.5), correcao: plano(1060, 340, 1.5), conferencia: plano(420, 650, 1.6), reuniao: plano(1200, 650, 1.6) },
  estadoInicial: { saldo: "", lancamento: "", financeiro: "", conferencia: "", diretoria: "" },
  intro: "Uma planilha com uma divergência de dezoito mil reais que pisca no saldo, a dois dias da reunião.",
  frases: {
    saldo: { origem: "A divergência foi isolada em três lançamentos.", corrigido: "O saldo foi corrigido por estorno documentado.", mascarado: "Um ajuste temporário mascara a divergência." },
    lancamento: { achado: "O lançamento duplicado foi encontrado.", apagado: "O lançamento foi apagado e a trilha de auditoria ficou comprometida." },
    financeiro: { ok: "O financeiro colabora com a conferência.", irritado: "O financeiro está irritado com a cobrança sem provas." },
    conferencia: { ok: "Há conferência dupla antes do fechamento.", sem: "Nada impede um novo erro." },
    diretoria: { ok: "A diretoria reconhece a maturidade.", irritada: "A diretoria perde a confiança." },
    clima
  },
  pecas: [
    p("saldo", "tela", 800, 330, "Saldo", AMBAR, { w: 320, h: 190, base: selo("alerta"), quando: { saldo: { origem: cor(AZUL, "alerta"), corrigido: cor(VERDE, "ok"), mascarado: cor(VERMELHO, "erro") } } }),
    p("lancamento", "documento", 520, 340, "Duplicado", AMBAR, { w: 100, h: 140, base: apagada, quando: { lancamento: { achado: cor(AMBAR, "alerta", { opacidade: 1 }), apagado: cor(VERMELHO, "erro", { opacidade: 0.5 }) } } }),
    p("financeiro", "pessoa", 1160, 400, "Financeiro", VIOLETA, { w: 100, h: 170, quando: humor("financeiro") }),
    p("conferencia", "cadeado", 420, 660, "Conferência", AZUL, { w: 100, h: 120, base: apagada, quando: checa("conferencia") }),
    p("diretoria", "pessoa", 1200, 670, "Diretoria", AMBAR, { w: 90, h: 140, quando: humor("diretoria", "irritada") })
  ]
};

/** COO-05: a ampulheta do fechamento, com as barras de carga da equipe. */
const fechamentoMes: MundoDecl = {
  id: "coo-fechamento-mes",
  planos: { carga: plano(800, 430, 1.4), prazos: plano(400, 360, 1.6), apoio: plano(800, 430, 1.5), erro: plano(1220, 400, 1.7), equipe: plano(800, 650, 1.6) },
  estadoInicial: { carga: "", prazos: "", equipe: "", erro: "" },
  intro: "Quatro barras de carga de trabalho, duas no limite, e um relógio de quatro dias para o fechamento.",
  frases: {
    carga: { equilibrada: "A carga foi redistribuída e as barras se igualaram.", estourada: "A carga estourou nas barras que já estavam no limite." },
    prazos: { negociado: "Os prazos do que não é crítico foram negociados.", estourado: "O prazo do fechamento estourou." },
    equipe: { ok: "A equipe se sente apoiada.", cansada: "A equipe está exausta." },
    erro: { corrigido: "O erro foi corrigido e o processo revisto.", escondido: "O erro foi escondido e vai aparecer depois." },
    clima
  },
  pecas: [
    ...[0, 1, 2, 3].map((i) =>
      p(`carga${i}`, "barra", 560 + i * 160, 560, ["Ana", "Davi", "Léa", "Rui"][i]!, i < 2 ? VERMELHO : AZUL, {
        w: 90,
        h: i < 2 ? 260 : 150,
        base: i < 2 ? selo("erro") : undefined,
        quando: { carga: { equilibrada: cor(VERDE, "ok", { escala: i < 2 ? 0.65 : 1.25 }), estourada: cor(VERMELHO, "erro", { escala: i < 2 ? 1.15 : 1.4 }) } }
      })
    ),
    p("prazos", "relogio", 380, 360, "4 dias", AMBAR, { w: 170, h: 170, quando: { prazos: { negociado: cor(VERDE, "ok"), estourado: cor(VERMELHO, "erro", { treme: true }) } } }),
    p("erro", "aviso", 1220, 400, "Erro", LARANJA, { w: 130, h: 115, base: { opacidade: 0 }, quando: { erro: { corrigido: cor(VERDE, "ok", { opacidade: 1 }), escondido: cor(VERMELHO, "erro", { opacidade: 1 }) } } }),
    p("equipe", "pessoa", 800, 670, "Equipe", AZUL, { w: 100, h: 150, quando: humor("equipe", "cansada") })
  ]
};

/** COO-06: a interface antiga se dissolvendo e a nova reaparecendo, com a adesão como barra. */
const sistemaNovo: MundoDecl = {
  id: "coo-sistema-novo",
  planos: { anuncio: plano(800, 350, 1.4), influente: plano(1160, 400, 1.6), treino: plano(560, 400, 1.6), erros: plano(800, 350, 1.5), adocao: plano(1240, 650, 1.6) },
  estadoInicial: { sistema: "", equipe: "", influente: "", treinamento: "", adocao: "" },
  intro: "A tela do sistema antigo, cinza, ao lado da tela nova, ainda apagada, com a equipe insegura.",
  frases: {
    sistema: { piloto: "O piloto do sistema novo está rodando.", no_ar: "O sistema novo está no ar e ganha uso.", abandonado: "A equipe voltou ao sistema antigo e o investimento se perdeu." },
    equipe: { ok: "A equipe entendeu o porquê da mudança.", resistente: "A equipe resiste à mudança." },
    influente: { aliado: "O colaborador influente virou aliado do piloto.", opositor: "O colaborador influente se opõe e a resistência se espalha." },
    treinamento: { ok: "A equipe foi treinada com casos reais.", sem: "A equipe ficou sem treinamento." },
    adocao: { alta: "A adoção é alta e foi comemorada.", baixa: "A adoção estagnou." },
    clima
  },
  pecas: [
    p("antigo", "tela", 520, 360, "Antigo", NEUTRO, { w: 300, h: 190, quando: { sistema: { piloto: { opacidade: 0.4 }, no_ar: { opacidade: 0.15 }, abandonado: cor(AMBAR, "alerta") } } }),
    p("novo", "tela", 1000, 360, "Novo", AZUL, { w: 300, h: 190, base: { opacidade: 0.3 }, quando: { sistema: { piloto: { opacidade: 0.8 }, no_ar: cor(VERDE, "ok", { opacidade: 1 }), abandonado: cor(VERMELHO, "erro", { opacidade: 0.25 }) } } }),
    p("equipe", "pessoa", 420, 680, "Equipe", AZUL, { w: 100, h: 150, quando: humor("equipe", "resistente") }),
    p("influente", "pessoa", 800, 680, "Influente", VIOLETA, { w: 100, h: 150, quando: { influente: { aliado: selo("ok"), opositor: selo("alerta", { treme: true }) } } }),
    p("treinamento", "documento", 1100, 670, "Treino", AZUL, { w: 90, h: 120, base: apagada, quando: checa("treinamento") }),
    p("adocao", "barra", 1340, 740, "Adoção", AZUL, { w: 80, h: 160, base: { escala: 0.5 }, quando: { adocao: { alta: cor(VERDE, "ok", { escala: 1.4 }), baixa: cor(VERMELHO, "erro", { escala: 0.35 }) } } })
  ]
};

/** COO-07: o relatório atrasado diante do diretor, com o fluxo de informação quebrado. */
const cobrancaDiretoria: MundoDecl = {
  id: "coo-cobranca-diretoria",
  planos: { reuniao: plano(800, 350, 1.4), causa: plano(520, 360, 1.5), retorno: plano(1080, 360, 1.5), execucao: plano(800, 650, 1.6), proxima: plano(800, 350, 1.6) },
  estadoInicial: { diretor: "", relatorio: "", fluxo: "", equipe: "", plano: "" },
  intro: "Uma reunião aberta: o diretor de um lado, o relatório incompleto no meio e a equipe ao fundo.",
  frases: {
    diretor: { ok: "O diretor percebe maturidade.", irritado: "O diretor está irritado." },
    relatorio: { reescrito: "O relatório foi reescrito às pressas, sem tratar a causa.", completo: "O relatório está completo e no prazo.", atrasado: "Os prazos escorregam e o relatório atrasa de novo." },
    fluxo: { ok: "O fluxo de informação foi consertado, com responsáveis e checkpoints.", quebrado: "O fluxo de informação continua quebrado." },
    equipe: { ok: "A equipe colabora.", cansada: "A equipe se retrai, sobrecarregada." },
    plano: { ok: "O plano com causa, correção e prevenção foi aprovado.", sem: "Não há plano concreto." },
    clima
  },
  pecas: [
    p("diretor", "pessoa", 1060, 400, "Diretor", AMBAR, { w: 110, h: 180, quando: humor("diretor") }),
    p("relatorio", "documento", 800, 360, "Relatório", AMBAR, { w: 130, h: 170, base: selo("alerta"), quando: { relatorio: { reescrito: cor(AMBAR, "alerta"), completo: cor(VERDE, "ok"), atrasado: cor(VERMELHO, "erro") } } }),
    p("fluxo", "seta", 540, 360, "Fluxo", VERMELHO, { w: 260, base: selo("erro"), quando: { fluxo: { ok: cor(VERDE, "ok") } } }),
    p("equipe", "pessoa", 420, 680, "Equipe", AZUL, { w: 100, h: 150, quando: humor("equipe", "cansada") }),
    p("plano", "documento", 1180, 670, "Plano", NEUTRO, { w: 90, h: 120, base: apagada, quando: checa("plano") })
  ]
};

/** COO-08: o carrinho holográfico com o item de R$ 42 mil, as cotações e os selos de aprovação. */
const compraEmergencial: MundoDecl = {
  id: "coo-compra-emergencial",
  planos: { item: plano(800, 350, 1.4), cotacoes: plano(520, 360, 1.5), decisao: plano(1080, 360, 1.5), entrega: plano(800, 650, 1.6), fechamento: plano(800, 650, 1.6) },
  estadoInicial: { fluxo: "", prazo: "", cotacoes: "", registro: "", entrega: "" },
  intro: "Uma caixa com o item de quarenta e dois mil reais, três cotações ao lado e o relógio da urgência.",
  frases: {
    fluxo: { ok: "O fluxo emergencial foi acionado com aprovação.", quebrado: "A compra saiu por fora do fluxo." },
    prazo: { ok: "O item chega a tempo.", estourado: "O prazo da urgência estourou." },
    cotacoes: { tres: "Três cotações foram comparadas.", uma: "Só uma cotação foi consultada, com preço acima do mercado.", amigo: "O fornecedor foi escolhido por amizade, com conflito de interesses." },
    registro: { ok: "A comparação e a justificativa estão registradas.", sem: "Não há registro da decisão." },
    entrega: { conferida: "O item foi conferido e documentado.", errada: "O item errado passou sem conferência.", atrasada: "A entrega atrasou e ninguém registrou." },
    clima
  },
  pecas: [
    p("item", "caixa", 800, 360, "R$ 42 mil", AMBAR, { w: 220, h: 170, base: selo("alerta"), quando: { entrega: { conferida: cor(VERDE, "ok"), errada: cor(VERMELHO, "erro"), atrasada: cor(AMBAR, "alerta") } } }),
    p("cotacoes", "pilha", 480, 360, "Cotações", AZUL, { w: 190, h: 150, base: apagada, quando: { cotacoes: { tres: cor(VERDE, "ok", { opacidade: 1 }), uma: cor(AMBAR, "alerta", { opacidade: 1 }), amigo: cor(VERMELHO, "erro", { opacidade: 1 }) } } }),
    p("prazo", "relogio", 1140, 360, "Urgência", AMBAR, { w: 170, h: 170, quando: { prazo: { ok: cor(VERDE, "ok"), estourado: cor(VERMELHO, "erro", { treme: true }) } } }),
    p("fluxo", "cadeado", 420, 670, "Fluxo", AZUL, { w: 100, h: 120, base: apagada, quando: { fluxo: { ok: cor(VERDE, "ok", { opacidade: 1 }), quebrado: cor(VERMELHO, "erro", { opacidade: 1 }) } } }),
    p("registro", "documento", 1180, 670, "Registro", AZUL, { w: 90, h: 120, base: apagada, quando: checa("registro") })
  ]
};

/** COO-09: a linha do tempo de pagamentos, com o ponto duplicado que brilha. */
const erroLancamento: MundoDecl = {
  id: "coo-erro-lancamento",
  planos: { duplicado: plano(900, 350, 1.4), colaborador: plano(420, 400, 1.6), reparacao: plano(1100, 350, 1.5), aprendizado: plano(420, 650, 1.6), validacao: plano(1240, 650, 1.6) },
  estadoInicial: { pagamento: "", colaborador: "", financeiro: "", validacao: "", equipe: "" },
  intro: "Uma linha do tempo de pagamentos com um ponto duplicado que brilha, e o colaborador júnior aflito na porta.",
  frases: {
    pagamento: { devolvido: "O pagamento duplicado foi devolvido em dois dias.", perdido: "O prejuízo cresce enquanto a devolução é adiada." },
    colaborador: { ok: "O colaborador se acalmou e fala com clareza.", aflito: "O colaborador está aflito." },
    financeiro: { ok: "O financeiro está engajado na devolução.", irritado: "O financeiro está irritado com o descontrole." },
    validacao: { ok: "Há validação dupla nos pagamentos acima de certo valor.", sem: "Nada impede um novo erro." },
    equipe: { ok: "A equipe relata erros sem medo.", receosa: "A equipe tem receio de relatar erros." },
    clima
  },
  pecas: [
    ...[0, 1, 2, 3, 4, 5].map((i) => p(`pag${i}`, "moeda", 380 + i * 170, 350, i === 3 ? "Duplicado" : `Pag. ${i + 1}`, i === 3 ? AMBAR : NEUTRO, { w: 90, h: 90, base: i === 3 ? selo("alerta") : undefined, quando: i === 3 ? { pagamento: { devolvido: cor(VERDE, "ok"), perdido: cor(VERMELHO, "erro", { escala: 1.2 }) } } : undefined })),
    p("colaborador", "pessoa", 420, 680, "Júnior", VIOLETA, { w: 100, h: 150, quando: humor("colaborador", "aflito") }),
    p("financeiro", "pessoa", 800, 680, "Financeiro", AZUL, { w: 90, h: 140, quando: humor("financeiro") }),
    p("validacao", "cadeado", 1240, 670, "Validação", AZUL, { w: 100, h: 120, base: apagada, quando: checa("validacao") }),
    p("equipe", "pessoa", 1000, 680, "Equipe", VIOLETA, { w: 90, h: 140, quando: humor("equipe", "receosa") })
  ]
};

/** COO-10: duas ondas de cor que se chocam; o diálogo as acalma num padrão novo. */
const supervisoresChoque: MundoDecl = {
  id: "coo-supervisores-choque",
  planos: { choque: plano(800, 350, 1.3), causa: plano(800, 350, 1.5), regra: plano(800, 350, 1.6), limite: plano(800, 650, 1.6), fechamento: plano(800, 350, 1.4) },
  estadoInicial: { choque: "", supA: "", supB: "", regra: "" },
  intro: "Duas ondas de cor, azul e violeta, se chocando no meio da sala, entre dois supervisores.",
  frases: {
    choque: { dialogo: "As ondas se acalmam e formam um padrão novo no centro.", pior: "As ondas se chocam com mais força." },
    supA: { ok: "O primeiro supervisor está tranquilo.", irritado: "O primeiro supervisor está irritado." },
    supB: { ok: "O segundo supervisor está tranquilo.", irritado: "O segundo supervisor está irritado." },
    regra: { ok: "A regra de alçada para horas extras está documentada.", sem: "Não há regra clara de alçada." },
    clima
  },
  pecas: [
    p("ondaA", "onda", 600, 360, "", AZUL, { w: 300, h: 300, quando: { choque: { dialogo: cor(VERDE, "ok", { escala: 0.6 }), pior: cor(VERMELHO, "erro", { escala: 1.2, treme: true }) } } }),
    p("ondaB", "onda", 1000, 360, "", VIOLETA, { w: 300, h: 300, quando: { choque: { dialogo: cor(VERDE, "ok", { escala: 0.6 }), pior: cor(VERMELHO, "erro", { escala: 1.2, treme: true }) } } }),
    p("supA", "pessoa", 360, 680, "Supervisor A", AZUL, { w: 100, h: 150, quando: humor("supA") }),
    p("supB", "pessoa", 1240, 680, "Supervisor B", VIOLETA, { w: 100, h: 150, quando: humor("supB") }),
    p("regra", "documento", 800, 690, "Alçada", NEUTRO, { w: 90, h: 120, base: apagada, quando: checa("regra") })
  ]
};

export const mundosCoo: readonly MundoDecl[] = [
  corteOrcamento,
  contratoVencendo,
  numerosNaoFecham,
  fechamentoMes,
  sistemaNovo,
  cobrancaDiretoria,
  compraEmergencial,
  erroLancamento,
  supervisoresChoque
];
