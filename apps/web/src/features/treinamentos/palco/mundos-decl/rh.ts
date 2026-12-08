// Os mundos do RH (declarativos). RH-02 tem mundo próprio (rh-redemoinho).
import type { MundoDecl } from "../declarativo";
import { AMBAR, apagada, AZUL, checa, cor, FRASES_CLIMA as clima, humor, NEUTRO, p, plano, selo, VERDE, VERMELHO, VIOLETA } from "./base";

/** RH-01: a sala com duas cadeiras; a fala de cada pessoa vira onda de luz entre elas. */
const conversaDificil: MundoDecl = {
  id: "rh-conversa-dificil",
  planos: { gestor: plano(460, 400, 1.6), conversa: plano(800, 380, 1.5), causa: plano(1140, 400, 1.6), plano: plano(800, 650, 1.7), revisao: plano(800, 380, 1.4) },
  estadoInicial: { conversa: "", gestor: "", analista: "", causa: "", plano: "" },
  intro: "Uma sala minimalista com duas cadeiras: o gestor ansioso de um lado e a analista do outro.",
  frases: {
    conversa: { aberta: "A fala vira ondas de luz abertas e a conversa evolui.", vaga: "A fala é vaga e as ondas se dissipam.", dura: "A crítica seca vira ondas duras que a analista rebate." },
    gestor: { ok: "O gestor está organizado, com fatos e objetivo.", irritado: "O gestor perde a autoridade e se irrita." },
    analista: { ok: "A analista se abre e explica o que acontece.", irritado: "A analista se defende e se fecha." },
    causa: { ok: "A causa foi tratada com sigilo e apoio.", vazada: "A causa foi exposta à equipe e a confiança se quebrou." },
    plano: { ok: "Há metas, apoio combinado e data de revisão.", sem: "Nada foi registrado e cada lado lembra de um jeito." },
    clima
  },
  pecas: [
    p("gestor", "pessoa", 460, 420, "Gestor", AZUL, { w: 110, h: 180, quando: humor("gestor") }),
    p("analista", "pessoa", 1140, 420, "Analista", VIOLETA, { w: 110, h: 180, quando: humor("analista") }),
    p("conversa", "onda", 800, 380, "", AMBAR, { w: 300, h: 300, quando: { conversa: { aberta: cor(VERDE, "ok", { escala: 1 }), vaga: cor(NEUTRO, "alerta", { escala: 0.6 }), dura: cor(VERMELHO, "erro", { escala: 1.1, treme: true }) } } }),
    p("causa", "documento", 1140, 680, "Sigilo", NEUTRO, { w: 90, h: 120, base: apagada, quando: { causa: { ok: cor(VERDE, "ok", { opacidade: 1 }), vazada: cor(VERMELHO, "erro", { opacidade: 1 }) } } }),
    p("plano", "documento", 460, 680, "Plano", NEUTRO, { w: 90, h: 120, base: apagada, quando: checa("plano") })
  ]
};

/** RH-03: currículos flutuando, o filtro de critérios e o funil que chega a três finalistas. */
const vagaCritica: MundoDecl = {
  id: "rh-vaga-critica",
  planos: { perfil: plano(460, 350, 1.5), triagem: plano(800, 350, 1.4), entrevistas: plano(1140, 350, 1.5), decisao: plano(800, 650, 1.5), onboarding: plano(1220, 650, 1.6) },
  estadoInicial: { perfil: "", curriculos: "", finalistas: "", prazo: "", gestor: "", onboarding: "" },
  intro: "Seis currículos flutuam diante de um funil de critérios, com um relógio de vinte dias e um gestor apressado.",
  frases: {
    perfil: { ok: "O perfil e os critérios foram definidos com o gestor.", antigo: "O perfil copiado está desatualizado.", vago: "A vaga divulgada sem detalhe atrai perfis inadequados." },
    curriculos: { filtrados: "Os critérios separaram os perfis aderentes.", todos: "Todos os currículos viraram entrevista e o tempo some.", vies: "A triagem seguiu a simpatia, com viés." },
    finalistas: { tres: "Três finalistas se destacam.", comparados: "Os finalistas foram comparados com roteiro igual para todos." },
    prazo: { ok: "O prazo de vinte dias está sob controle.", estourado: "O prazo está estourando." },
    gestor: { ok: "O gestor decidiu com os critérios.", irritado: "O gestor está irritado com as exigências." },
    onboarding: { ok: "O novo contratado tem plano de 30 dias e um padrinho.", perdido: "O novo contratado está perdido." },
    clima
  },
  pecas: [
    p("perfil", "documento", 420, 340, "Perfil", AZUL, { w: 110, h: 150, base: selo("alerta"), quando: { perfil: { ok: cor(VERDE, "ok"), antigo: cor(VERMELHO, "erro"), vago: cor(AMBAR, "alerta") } } }),
    ...[0, 1, 2, 3, 4, 5].map((i) =>
      p(`cv${i}`, "documento", 640 + (i % 3) * 150, 290 + Math.floor(i / 3) * 130, "CV", NEUTRO, {
        w: 80,
        h: 100,
        quando: { curriculos: { filtrados: i < 3 ? cor(VERDE, "ok") : { opacidade: 0.2 }, todos: cor(AMBAR, "alerta", { dy: (i % 2) * 20 }), vies: i % 2 ? cor(VERMELHO, "erro") : { opacidade: 0.4 } } }
      })
    ),
    ...[0, 1, 2].map((i) => p(`fin${i}`, "cartao", 1050 + i * 130, 350, "", NEUTRO, { w: 110, h: 90, base: { opacidade: 0.2 }, quando: { finalistas: { tres: cor(AZUL, undefined, { opacidade: 1 }), comparados: cor(VERDE, "ok", { opacidade: 1 }) } } })),
    p("prazo", "relogio", 460, 680, "20 dias", AMBAR, { w: 150, h: 150, quando: { prazo: { ok: cor(VERDE, "ok"), estourado: cor(VERMELHO, "erro", { treme: true }) } } }),
    p("gestor", "pessoa", 800, 690, "Gestor", AZUL, { w: 90, h: 140, quando: humor("gestor") }),
    p("onboarding", "pessoa", 1220, 690, "Novo", VIOLETA, { w: 90, h: 140, base: apagada, quando: { onboarding: { ok: { opacidade: 1, selo: "ok" }, perdido: { opacidade: 1, selo: "alerta", treme: true } } } })
  ]
};

/** RH-04: a escada com degraus que faltam e a figura que hesita no último. */
const talentoQuerSair: MundoDecl = {
  id: "rh-talento-quer-sair",
  planos: { andre: plano(1000, 330, 1.5), escada: plano(800, 450, 1.3), gestor: plano(420, 650, 1.6), marcos: plano(800, 650, 1.6), retencao: plano(1220, 650, 1.6) },
  estadoInicial: { escada: "", andre: "", gestor: "", marcos: "", retencao: "" },
  intro: "Uma escada luminosa com degraus faltando; André hesita no último, com uma proposta de fora na mão.",
  frases: {
    escada: { plano: "O plano de desenvolvimento completa os degraus.", promessa: "A promoção sem prazo é um degrau que não existe." },
    andre: { ok: "André está engajado em ficar.", hesita: "André hesita e se afasta.", saindo: "André já está de saída." },
    gestor: { ok: "O gestor está preparado e assume ações concretas.", irritado: "O gestor improvisa, e a conversa fica rasa." },
    marcos: { ok: "Há marcos de 30, 60 e 90 dias.", sem: "O prazo ficou em aberto e a ansiedade cresce." },
    retencao: { ok: "Os aprendizados foram registrados.", sem: "Nenhum aprendizado foi registrado." },
    clima
  },
  pecas: [
    ...[0, 1, 2, 3, 4].map((i) =>
      p(`degrau${i}`, "cartao", 360 + i * 160, 560 - i * 70, ["Hoje", "Novas resp.", "30 dias", "60 dias", "90 dias"][i]!, AZUL, {
        w: 140,
        h: 70,
        base: i > 1 ? { opacidade: 0.3 } : undefined,
        quando: { escada: { plano: cor(VERDE, "ok", { opacidade: 1 }), promessa: i > 1 ? cor(VERMELHO, "erro", { opacidade: 0.5 }) : {} } }
      })
    ),
    p("andre", "pessoa", 1030, 300, "André", VIOLETA, { w: 100, h: 170, quando: { andre: { ok: selo("ok"), hesita: selo("alerta", { treme: true }), saindo: cor(VERMELHO, "erro", { dx: 260, opacidade: 0.5 }) } } }),
    p("gestor", "pessoa", 420, 690, "Gestor", AMBAR, { w: 90, h: 140, quando: humor("gestor") }),
    p("marcos", "relogio", 800, 680, "30 · 60 · 90", NEUTRO, { w: 140, h: 140, base: apagada, quando: checa("marcos") }),
    p("retencao", "documento", 1220, 680, "Aprendizados", NEUTRO, { w: 90, h: 120, base: apagada, quando: checa("retencao") })
  ]
};

/** RH-05: o ambiente contido, a porta que se abre ao canal oficial e a apuração imparcial. */
const relatoVozBaixa: MundoDecl = {
  id: "rh-relato-voz-baixa",
  planos: { acolhimento: plano(460, 400, 1.6), canal: plano(1100, 400, 1.6), apuracao: plano(800, 650, 1.6), conclusao: plano(800, 350, 1.5), cultura: plano(800, 650, 1.5) },
  estadoInicial: { colab: "", relato: "", canal: "", apuracao: "", lideranca: "" },
  intro: "Um ambiente suave e contido: a colaboradora em silhueta, uma porta ao lado e um relato em voz baixa.",
  frases: {
    colab: { ok: "A colaboradora se sente segura e acolhida.", retraida: "A colaboradora se sente desacreditada e se retrai." },
    relato: { registrado: "O relato foi registrado no canal oficial.", informal: "O assunto foi tratado de modo informal, e a apuração fica comprometida.", arquivado: "O caso foi arquivado sem retorno." },
    canal: { aberto: "A porta do canal oficial está aberta.", fechado: "A porta do canal oficial se fechou." },
    apuracao: { ok: "A apuração ouve as partes com imparcialidade e registro.", sem: "A apuração perdeu validade." },
    lideranca: { ok: "A liderança foi orientada e o canal reforçado.", sem: "Não há prevenção; a situação pode se repetir." },
    clima
  },
  pecas: [
    p("colab", "pessoa", 460, 430, "Colaboradora", VIOLETA, { w: 110, h: 180, base: { opacidade: 0.85 }, quando: humor("colab", "retraida") }),
    p("relato", "documento", 800, 400, "Relato", AMBAR, { w: 110, h: 150, quando: { relato: { registrado: cor(VERDE, "ok"), informal: cor(VERMELHO, "erro"), arquivado: cor(NEUTRO, "erro", { opacidade: 0.5 }) } } }),
    p("canal", "porta", 1100, 410, "Canal oficial", NEUTRO, { w: 150, h: 240, quando: { canal: { aberto: cor(VERDE, "ok"), fechado: cor(VERMELHO, "erro") } } }),
    p("apuracao", "cadeado", 600, 680, "Apuração", NEUTRO, { w: 100, h: 120, base: apagada, quando: checa("apuracao") }),
    p("lideranca", "pessoa", 1000, 690, "Liderança", AZUL, { w: 90, h: 140, base: apagada, quando: { lideranca: { ok: { opacidade: 1, selo: "ok" }, sem: { opacidade: 1, selo: "alerta" } } } })
  ]
};

/** RH-06: o corredor de portas do primeiro mês, com o crachá que ganha brilho a cada passo. */
const primeiroMes: MundoDecl = {
  id: "rh-primeiro-mes",
  planos: { coord: plano(460, 400, 1.6), plano: plano(800, 360, 1.4), gestor: plano(1140, 400, 1.6), checkins: plano(800, 650, 1.6), roteiro: plano(800, 650, 1.5) },
  estadoInicial: { coord: "", trilha: "", gestor: "", plano: "", checkins: "", roteiro: "" },
  intro: "Um corredor com quatro portas, uma por semana do primeiro mês, e a nova coordenadora com o crachá ainda sem brilho.",
  frases: {
    coord: { ok: "A coordenadora lista as lacunas e se sente ouvida.", desanimada: "A coordenadora se sente ignorada e desanimada." },
    trilha: { plano: "As portas se acendem uma a uma, com um plano de 60 dias.", perdida: "As portas continuam fechadas e ela não sabe por onde ir." },
    gestor: { ok: "O gestor assume a sua parte no acolhimento.", irritado: "O gestor se defende e se irrita." },
    plano: { ok: "Há um plano de 60 dias com metas e apoio.", sem: "Nenhum plano foi alinhado." },
    checkins: { ok: "Há check-ins quinzenais com ela e o gestor.", sem: "Ninguém acompanha, e os ajustes demoram." },
    roteiro: { ok: "O roteiro de onboarding vale para todas as chegadas.", sem: "O problema pode se repetir na próxima chegada." },
    clima
  },
  pecas: [
    ...["Sem. 1", "Sem. 2", "Sem. 3", "Sem. 4"].map((rot, i) => p(`porta${i}`, "porta", 560 + i * 160, 380, rot, NEUTRO, { w: 120, h: 200, quando: { trilha: { plano: cor(VERDE, "ok", { opacidade: 1 }), perdida: cor(VERMELHO, "erro") } } })),
    p("coord", "pessoa", 360, 430, "Coordenadora", VIOLETA, { w: 100, h: 170, quando: humor("coord", "desanimada") }),
    p("gestor", "pessoa", 1300, 430, "Gestor", AZUL, { w: 100, h: 170, quando: humor("gestor") }),
    p("plano", "documento", 460, 690, "60 dias", NEUTRO, { w: 90, h: 120, base: apagada, quando: checa("plano") }),
    p("checkins", "relogio", 800, 690, "Quinzenal", NEUTRO, { w: 130, h: 130, base: apagada, quando: checa("checkins") }),
    p("roteiro", "documento", 1140, 690, "Roteiro", NEUTRO, { w: 90, h: 120, base: apagada, quando: checa("roteiro") })
  ]
};

/** RH-07: o banco de horas como relógio com ponteiros em camadas e três barras de área. */
const bancoHoras: MundoDecl = {
  id: "rh-banco-horas",
  planos: { banco: plano(800, 360, 1.4), gestores: plano(420, 650, 1.6), equipe: plano(800, 650, 1.6), justica: plano(1220, 650, 1.6), indicadores: plano(800, 360, 1.3) },
  estadoInicial: { banco: "", areas: "", gestores: "", equipe: "", justica: "", indicadores: "" },
  intro: "Um relógio com ponteiros em camadas, o banco de horas, e três barras de área acima do limite legal.",
  frases: {
    banco: { mapeado: "Os casos críticos foram mapeados, com o risco legal à vista.", controlado: "O banco está dentro do limite, com plano de compensação.", estourado: "O banco passou do limite, com risco trabalhista." },
    areas: { equilibradas: "As áreas voltaram para dentro do limite.", estouradas: "As áreas seguem acima do limite, sem coordenação." },
    gestores: { ok: "Os gestores colaboram com o plano.", irritado: "Os gestores resistem à negativa sem alternativa." },
    equipe: { ok: "A equipe aceita as regras e as opções de compensação.", irritado: "A equipe desconfia e o boato cresce." },
    justica: { ok: "Os critérios iguais foram publicados.", sem: "Há favorecimento ou desigualdade entre gestores." },
    indicadores: { ok: "Indicadores mensais acompanham o dimensionamento.", sem: "Ninguém acompanha, e o ciclo se repete." },
    clima
  },
  pecas: [
    p("banco", "relogio", 800, 360, "Banco de horas", AMBAR, { w: 230, h: 230, base: selo("alerta"), quando: { banco: { mapeado: cor(AZUL, "alerta"), controlado: cor(VERDE, "ok"), estourado: cor(VERMELHO, "erro", { treme: true }) } } }),
    ...["Área A", "Área B", "Área C"].map((rot, i) => p(`area${i}`, "barra", 1160 + i * 120, 480, rot, AMBAR, { w: 70, h: 190 - i * 20, base: selo("alerta"), quando: { areas: { equilibradas: cor(VERDE, "ok", { escala: 0.65 }), estouradas: cor(VERMELHO, "erro", { escala: 1.2 }) } } })),
    p("gestores", "pessoa", 420, 690, "Gestores", AZUL, { w: 90, h: 140, quando: humor("gestores") }),
    p("equipe", "pessoa", 800, 690, "Equipe", VIOLETA, { w: 90, h: 140, quando: humor("equipe") }),
    p("justica", "documento", 1220, 690, "Regras", NEUTRO, { w: 90, h: 120, base: apagada, quando: checa("justica") }),
    p("indicadores", "tela", 460, 350, "Indicadores", NEUTRO, { w: 220, h: 130, base: apagada, quando: checa("indicadores") })
  ]
};

/** RH-08: a estrada com bifurcação, o letreiro de saída e o cuidado com quem fica e com quem sai. */
const desligar: MundoDecl = {
  id: "rh-desligar",
  planos: { historico: plano(460, 360, 1.5), conversa: plano(800, 380, 1.5), colab: plano(1140, 400, 1.6), verbas: plano(800, 650, 1.6), equipe: plano(1220, 650, 1.6) },
  estadoInicial: { historico: "", conversa: "", colab: "", verbas: "", equipe: "" },
  intro: "Uma estrada com uma bifurcação iluminada: de um lado o histórico documentado, do outro a porta de saída.",
  frases: {
    historico: { ok: "O histórico de feedbacks, metas e apoio está documentado.", fraco: "A decisão não tem base documentada e há risco jurídico." },
    conversa: { digna: "A conversa de desligamento termina com dignidade.", tensa: "A conversa é tensa e constrangedora." },
    colab: { ok: "O colaborador sai informado e respeitado.", abalado: "O colaborador está abalado e sem informação." },
    verbas: { ok: "Verbas, prazos e apoio de transição foram explicados.", sem: "Os detalhes ficaram para depois e geram ansiedade." },
    equipe: { ok: "A equipe permanece estável.", inquieta: "A equipe está inquieta, com rumores." },
    clima
  },
  pecas: [
    p("historico", "documento", 460, 370, "Histórico", AZUL, { w: 120, h: 160, base: selo("alerta"), quando: { historico: { ok: cor(VERDE, "ok"), fraco: cor(VERMELHO, "erro") } } }),
    p("saida", "porta", 800, 390, "Saída", NEUTRO, { w: 150, h: 240, quando: { conversa: { digna: cor(VERDE, "ok"), tensa: cor(VERMELHO, "erro", { treme: true }) } } }),
    p("colab", "pessoa", 1140, 420, "Colaborador", VIOLETA, { w: 100, h: 170, quando: humor("colab", "abalado") }),
    p("verbas", "documento", 800, 690, "Verbas", NEUTRO, { w: 90, h: 120, base: apagada, quando: checa("verbas") }),
    p("equipe", "pessoa", 1220, 690, "Equipe", AZUL, { w: 90, h: 140, quando: humor("equipe", "inquieta") })
  ]
};

/** RH-09: quatro barras de confiança por área, uma em queda forte, que vira plano e nova medição. */
const pesquisaClima: MundoDecl = {
  id: "rh-pesquisa-clima",
  planos: { areas: plano(800, 420, 1.3), devolutiva: plano(460, 650, 1.6), plano: plano(800, 650, 1.6), progresso: plano(1220, 650, 1.6), pulso: plano(800, 420, 1.4) },
  estadoInicial: { pesquisa: "", equipe: "", plano: "", progresso: "", pulso: "" },
  intro: "Um termômetro em quatro barras, uma por área, com a confiança na liderança em queda forte na primeira.",
  frases: {
    pesquisa: { padrao: "Um padrão claro aparece ao analisar por área e comentários.", diluida: "A queda foi atribuída ao clima geral e a causa se perdeu.", culpa: "A conclusão precipitada culpa o gestor da área.", melhorou: "A confiança na área melhorou na nova medição." },
    equipe: { ok: "A equipe se sente ouvida na devolutiva.", receosa: "A equipe teme a exposição e desconfia." },
    plano: { ok: "Poucas ações concretas, com responsáveis e prazos.", sem: "Não há plano e a pesquisa perde sentido." },
    progresso: { ok: "O progresso é comunicado e ajustado com a equipe.", sem: "Ninguém acompanha e a equipe esquece a pesquisa." },
    pulso: { ok: "Uma pulsação curta mediu o efeito.", sem: "O efeito não foi medido." },
    clima
  },
  pecas: [
    ...["Área A", "Área B", "Área C", "Área D"].map((rot, i) =>
      p(`area${i}`, "barra", 480 + i * 210, 560, rot, i === 0 ? VERMELHO : AZUL, {
        w: 100,
        h: i === 0 ? 120 : 220 - i * 15,
        base: i === 0 ? selo("erro") : undefined,
        quando: i === 0 ? { pesquisa: { padrao: cor(AMBAR, "alerta"), culpa: cor(VERMELHO, "erro", { treme: true }), melhorou: cor(VERDE, "ok", { escala: 1.7 }) } } : { pesquisa: { diluida: cor(AMBAR, "alerta", { escala: 0.85 }) } }
      })
    ),
    p("equipe", "pessoa", 460, 690, "Equipe", VIOLETA, { w: 90, h: 140, quando: humor("equipe", "receosa") }),
    p("plano", "documento", 800, 690, "Plano", NEUTRO, { w: 90, h: 120, base: apagada, quando: checa("plano") }),
    p("progresso", "relogio", 1060, 690, "Progresso", NEUTRO, { w: 130, h: 130, base: apagada, quando: checa("progresso") }),
    p("pulso", "tela", 1330, 680, "Pulsação", NEUTRO, { w: 180, h: 110, base: apagada, quando: checa("pulso") })
  ]
};

/** RH-10: a balança que oscila entre dois perfis, até os critérios claros a nivelarem. */
const promocaoContestada: MundoDecl = {
  id: "rh-promocao-contestada",
  planos: { contestacao: plano(460, 400, 1.6), balanca: plano(800, 360, 1.4), resultado: plano(1140, 400, 1.6), plano: plano(800, 650, 1.6), processo: plano(800, 650, 1.5) },
  estadoInicial: { balanca: "", colab: "", criterios: "", plano: "", equipe: "" },
  intro: "Uma balança luminosa que oscila entre o colaborador promovido e o mais antigo, que contesta.",
  frases: {
    balanca: { criterios: "A balança se nivela com critérios claros e casos semelhantes.", viesada: "A balança pende por tempo de casa ou afinidade, sem critério." },
    colab: { ok: "O colaborador se sente respeitado e se engaja.", irritado: "O colaborador se sente ignorado e continua insatisfeito." },
    criterios: { ok: "Os critérios de promoção estão publicados e padronizados.", sem: "Os critérios seguem na mão de cada gestor." },
    plano: { ok: "Há metas, treinamentos e revisão com o gestor.", sem: "Não há plano de crescimento." },
    equipe: { irritado: "A comparação criou rivalidade na equipe.", ok: "A equipe segue estável." },
    clima
  },
  pecas: [
    p("promovido", "cartao", 640, 330, "Promovido", AZUL, { w: 200, h: 110, quando: { balanca: { "": { dy: -26, treme: true }, criterios: cor(VERDE, "ok"), viesada: cor(AMBAR, "alerta", { dy: -60 }) } } }),
    p("antigo", "cartao", 960, 330, "Mais antigo", VIOLETA, { w: 200, h: 110, quando: { balanca: { "": { dy: 26 }, criterios: cor(VERDE, "ok"), viesada: cor(VERMELHO, "erro", { dy: 70 }) } } }),
    p("colab", "pessoa", 460, 690, "Colaborador", VIOLETA, { w: 90, h: 140, quando: humor("colab") }),
    p("criterios", "documento", 800, 690, "Critérios", NEUTRO, { w: 90, h: 120, base: apagada, quando: checa("criterios") }),
    p("plano", "documento", 1140, 690, "Plano", NEUTRO, { w: 90, h: 120, base: apagada, quando: checa("plano") }),
    p("equipe", "pessoa", 1380, 690, "Equipe", AZUL, { w: 90, h: 140, quando: humor("equipe") })
  ]
};

export const mundosRh: readonly MundoDecl[] = [conversaDificil, vagaCritica, talentoQuerSair, relatoVozBaixa, primeiroMes, bancoHoras, desligar, pesquisaClima, promocaoContestada];
