// Os mundos do Supervisor (declarativos). SUP-05 tem mundo próprio (sup-kanban-3d).
import type { MundoDecl } from "../declarativo";
import { AMBAR, apagada, AZUL, checa, cor, FRASES_CLIMA as clima, humor, LARANJA, NEUTRO, p, plano, selo, VERDE, VERMELHO, VIOLETA } from "./base";

/** SUP-01: o corredor hospitalar à noite, o chiller em alarme e a temperatura que sobe. */
const chillerMadrugada: MundoDecl = {
  id: "sup-chiller-madrugada",
  planos: { chiller: plano(560, 380, 1.5), carga: plano(560, 380, 1.5), avisos: plano(1100, 380, 1.5), peca: plano(1100, 650, 1.6), registro: plano(800, 650, 1.6) },
  estadoInicial: { chiller: "", temp: "", uti: "", gerencia: "", comunicacao: "", peca: "", registro: "" },
  intro: "Um corredor de hospital às 3h12: o chiller em alarme, a temperatura subindo e a UTI logo ali.",
  frases: {
    chiller: { reiniciado: "O chiller reiniciou, mas a causa segue escondida.", desligado: "O chiller principal foi desligado e áreas ficaram sem climatização.", reserva: "O chiller reserva assumiu parte da carga." },
    temp: { limite: "A temperatura cruzou o limite crítico.", baixa: "A carga caiu e a temperatura baixou." },
    uti: { ok: "A UTI está avisada e preparada.", irritado: "A UTI foi pega de surpresa." },
    gerencia: { ok: "A gerência acompanha.", irritado: "Ninguém sabe onde o supervisor está e a gerência se irrita." },
    comunicacao: { ok: "As áreas recebem fato, ação e próxima atualização.", vago: "A informação vaga gera ansiedade e ligações." },
    peca: { chegou: "A peça chegou em vinte minutos, com registro.", demora: "A peça demora e o reserva opera no limite.", incidente: "A peça veio rápido, mas houve um incidente de segurança." },
    registro: { ok: "A linha do tempo, a causa e as ações estão registradas.", sem: "Nada foi registrado e o problema volta." },
    clima
  },
  pecas: [
    p("chiller", "caixa", 560, 380, "Chiller", AMBAR, { w: 230, h: 180, base: selo("alerta", { treme: true }), quando: { chiller: { reiniciado: cor(AMBAR, "alerta"), desligado: cor(VERMELHO, "erro"), reserva: cor(VERDE, "ok") } } }),
    p("temp", "barra", 840, 480, "Temp.", AMBAR, { w: 70, h: 160, base: selo("alerta"), quando: { temp: { limite: cor(VERMELHO, "erro", { escala: 1.4 }), baixa: cor(VERDE, "ok", { escala: 0.6 }) } } }),
    p("uti", "porta", 1120, 390, "UTI", AZUL, { w: 130, h: 220, quando: { uti: { ok: cor(VERDE, "ok"), irritado: cor(VERMELHO, "erro", { treme: true }) } } }),
    p("gerencia", "pessoa", 420, 690, "Gerência", AZUL, { w: 90, h: 140, quando: humor("gerencia") }),
    p("comunicacao", "balao", 760, 690, "Avisos", NEUTRO, { w: 220, h: 100, base: apagada, quando: { comunicacao: { ok: cor(VERDE, "ok", { opacidade: 1 }), vago: cor(AMBAR, "alerta", { opacidade: 1 }) } } }),
    p("peca", "caixa", 1100, 690, "Peça", NEUTRO, { w: 140, h: 110, base: apagada, quando: { peca: { chegou: cor(VERDE, "ok", { opacidade: 1 }), demora: cor(AMBAR, "alerta", { opacidade: 1 }), incidente: cor(VERMELHO, "erro", { opacidade: 1 }) } } }),
    p("registro", "documento", 1380, 690, "Registro", NEUTRO, { w: 80, h: 110, base: apagada, quando: checa("registro") })
  ]
};

/** SUP-02: a oficina laranja, o quadro elétrico, a luva que não serve e os dois técnicos novos que observam. */
const epiMarcos: MundoDecl = {
  id: "sup-epi-marcos",
  planos: { marcos: plano(560, 400, 1.6), conversa: plano(560, 400, 1.6), luva: plano(1060, 400, 1.7), novos: plano(1100, 650, 1.6), ronda: plano(800, 650, 1.6) },
  estadoInicial: { marcos: "", novos: "", luva: "", ronda: "" },
  intro: "Uma oficina em tons de laranja: Marcos diante do quadro elétrico sem luva, e dois técnicos novos que observam.",
  frases: {
    marcos: { ok: "Marcos usa o EPI e vira referência.", irritado: "Marcos se sente exposto e fica irritado." },
    novos: { ok: "Os técnicos novos veem o padrão valer.", duvida: "Os técnicos novos concluem que a regra é opcional." },
    luva: { tamanho: "O teste de tamanhos mostrou a luva adequada.", mercado: "A luva comprada no mercado local gera problema de conformidade.", improviso: "O improviso com a luva grande aumenta o risco." },
    ronda: { ok: "As rondas e o reconhecimento consolidam o hábito.", sem: "Sem acompanhamento, a prática volta ao antigo." },
    clima
  },
  pecas: [
    p("quadro", "caixa", 700, 360, "Quadro", LARANJA, { w: 220, h: 190, base: selo("alerta") }),
    p("marcos", "pessoa", 480, 420, "Marcos", AMBAR, { w: 110, h: 180, quando: humor("marcos") }),
    p("luva", "caixa", 1060, 420, "Luva", NEUTRO, { w: 140, h: 110, base: selo("alerta"), quando: { luva: { tamanho: cor(VERDE, "ok"), mercado: cor(AMBAR, "alerta"), improviso: cor(VERMELHO, "erro") } } }),
    p("novo1", "pessoa", 1000, 690, "Novo 1", VIOLETA, { w: 80, h: 130, quando: humor("novos", "duvida") }),
    p("novo2", "pessoa", 1160, 690, "Novo 2", VIOLETA, { w: 80, h: 130, quando: humor("novos", "duvida") }),
    p("ronda", "relogio", 640, 690, "Ronda", NEUTRO, { w: 130, h: 130, base: apagada, quando: checa("ronda") })
  ]
};

/** SUP-03: o cronograma em cascata, com as barras que se deslocam, e o dossiê da auditoria. */
const terceirizadaAtrasa: MundoDecl = {
  id: "sup-terceirizada-atrasa",
  planos: { atrasos: plano(700, 380, 1.4), cronograma: plano(700, 380, 1.5), acesso: plano(1200, 420, 1.6), dossie: plano(800, 650, 1.6), auditoria: plano(1200, 650, 1.6) },
  estadoInicial: { cronograma: "", terceira: "", acesso: "", dossie: "", auditor: "" },
  intro: "Um cronograma em cascata com três preventivas atrasadas, o acesso à UTI e a auditoria na semana que vem.",
  frases: {
    cronograma: { plano: "O cronograma tem dias, equipe e responsável.", parado: "O cronograma travou, sem avanço." },
    terceira: { ok: "A terceirizada reconheceu o problema e promete um plano.", irritado: "A relação com a terceirizada azedou." },
    acesso: { ok: "As janelas de acesso foram alinhadas com a área clínica.", conflito: "A área clínica reclama do acesso sem aviso." },
    dossie: { completo: "O dossiê tem checklist, fotos e assinatura.", lacuna: "O dossiê tem lacunas.", forjado: "O checklist foi preenchido por você, com risco de integridade dos registros." },
    auditor: { ok: "O auditor reconhece a gestão ativa.", irritado: "O auditor cobra a gestão do contrato." },
    clima
  },
  pecas: [
    ...[0, 1, 2].map((i) =>
      p(`prev${i}`, "cartao", 420 + i * 220, 330 + i * 70, `Preventiva ${i + 1}`, AMBAR, {
        w: 190,
        h: 90,
        base: selo("alerta", { dx: i * 30 }),
        quando: { cronograma: { plano: cor(VERDE, "ok", { dx: 0 }), parado: cor(VERMELHO, "erro", { dx: i * 50 }) } }
      })
    ),
    p("terceira", "pessoa", 440, 690, "Terceirizada", VIOLETA, { w: 90, h: 140, quando: humor("terceira") }),
    p("acesso", "porta", 1200, 420, "UTI", AZUL, { w: 130, h: 210, base: apagada, quando: { acesso: { ok: cor(VERDE, "ok", { opacidade: 1 }), conflito: cor(VERMELHO, "erro", { opacidade: 1 }) } } }),
    p("dossie", "documento", 800, 690, "Dossiê", NEUTRO, { w: 90, h: 120, base: apagada, quando: { dossie: { completo: cor(VERDE, "ok", { opacidade: 1 }), lacuna: cor(AMBAR, "alerta", { opacidade: 1 }), forjado: cor(VERMELHO, "erro", { opacidade: 1 }) } } }),
    p("auditor", "pessoa", 1200, 690, "Auditor", AZUL, { w: 90, h: 140, quando: humor("auditor") })
  ]
};

/** SUP-04: dois turnos em lados opostos de um relógio dividido (dia claro, noite escura). */
const passagemPlantao: MundoDecl = {
  id: "sup-passagem-plantao",
  planos: { turnos: plano(800, 390, 1.4), modelo: plano(800, 390, 1.5), lancamento: plano(800, 650, 1.6), os: plano(1200, 420, 1.6), fechamento: plano(800, 390, 1.4) },
  estadoInicial: { passagem: "", noite: "", manha: "", modelo: "", pendencia: "", reconhecimento: "" },
  intro: "Um relógio dividido ao meio: o turno da noite de um lado, o da manhã do outro, e as pendências sem dono entre eles.",
  frases: {
    passagem: { modelo: "A passagem de plantão segue um modelo escrito, com confirmação.", opcional: "O modelo é opcional: metade usa, metade ignora." },
    noite: { ok: "O turno da noite se sente ouvido.", irritado: "O turno da noite está irritado." },
    manha: { ok: "O turno da manhã se sente ouvido.", irritado: "O turno da manhã está irritado." },
    modelo: { ok: "O modelo tem adesão alta.", sem: "O modelo não pegou." },
    pendencia: { esquecida: "Uma OS crítica foi esquecida na passagem.", tratada: "A pendência foi tratada como falha de processo e o campo foi ajustado." },
    reconhecimento: { ok: "Os dois turnos foram reunidos e o avanço reconhecido.", sem: "O ganho passou despercebido." },
    clima
  },
  pecas: [
    p("passagem", "relogio", 800, 380, "Passagem", AMBAR, { w: 250, h: 250, base: selo("alerta"), quando: { passagem: { modelo: cor(VERDE, "ok"), opcional: cor(AMBAR, "alerta") } } }),
    p("noite", "pessoa", 440, 420, "Turno da noite", VIOLETA, { w: 110, h: 180, quando: humor("noite") }),
    p("manha", "pessoa", 1160, 420, "Turno da manhã", AMBAR, { w: 110, h: 180, quando: humor("manha") }),
    p("modelo", "documento", 640, 690, "Modelo", NEUTRO, { w: 90, h: 120, base: apagada, quando: checa("modelo") }),
    p("pendencia", "aviso", 1200, 690, "OS crítica", NEUTRO, { w: 130, h: 115, base: { opacidade: 0 }, quando: { pendencia: { esquecida: cor(VERMELHO, "erro", { opacidade: 1 }), tratada: cor(VERDE, "ok", { opacidade: 1 }) } } }),
    p("reconhecimento", "seta", 920, 690, "Integração", NEUTRO, { w: 240, base: apagada, quando: checa("reconhecimento") })
  ]
};

/** SUP-06: a prancheta do auditor, os laudos com lacunas, o extintor vencido e a equipe nervosa. */
const auditoriaSurpresa: MundoDecl = {
  id: "sup-auditoria-surpresa",
  planos: { auditor: plano(460, 400, 1.6), laudos: plano(800, 370, 1.5), extintor: plano(1140, 400, 1.6), equipe: plano(800, 650, 1.6), encerramento: plano(800, 650, 1.5) },
  estadoInicial: { auditor: "", laudos: "", extintor: "", equipe: "", plano: "" },
  intro: "Um auditor com a prancheta na porta, dois laudos faltando no arquivo e um extintor vencido na área técnica.",
  frases: {
    auditor: { ok: "A auditoria começa em bom clima.", irritado: "O auditor desconfia e fica irritado." },
    laudos: { lacuna: "A lacuna foi informada, com contexto e prazo.", fraude: "Laudos foram reconstruídos, o que é fraude documental." },
    extintor: { corretiva: "O extintor vencido gerou ação corretiva registrada.", ignorado: "A responsabilidade pelo extintor voltou para você.", adulterado: "O lacre foi trocado sem trocar o equipamento, o que agrava a situação." },
    equipe: { ok: "A equipe responde com a verdade e só o que sabe.", tensa: "A equipe está tensa e as respostas se contradizem." },
    plano: { ok: "Há plano de ação com prazos e responsáveis.", sem: "Os prazos são irreais e ninguém é responsável." },
    clima
  },
  pecas: [
    p("auditor", "pessoa", 460, 420, "Auditor", AZUL, { w: 110, h: 180, quando: humor("auditor") }),
    ...[0, 1, 2].map((i) =>
      p(`laudo${i}`, "documento", 700 + i * 130, 370, i < 2 ? "Falta" : "Laudo", i < 2 ? AMBAR : NEUTRO, {
        w: 90,
        h: 120,
        base: i < 2 ? selo("alerta") : undefined,
        quando: i < 2 ? { laudos: { lacuna: cor(AZUL, "alerta"), fraude: cor(VERMELHO, "erro") } } : undefined
      })
    ),
    p("extintor", "caixa", 1140, 410, "Extintor", VERMELHO, { w: 120, h: 130, base: selo("erro"), quando: { extintor: { corretiva: cor(VERDE, "ok"), ignorado: cor(VERMELHO, "erro"), adulterado: cor(VERMELHO, "erro", { treme: true }) } } }),
    p("equipe", "pessoa", 460, 690, "Equipe", VIOLETA, { w: 90, h: 140, quando: humor("equipe", "tensa") }),
    p("plano", "documento", 1140, 690, "Plano", NEUTRO, { w: 90, h: 120, base: apagada, quando: checa("plano") })
  ]
};

/** SUP-07: o mapa logístico com a rota interrompida, a bomba parada e os 5 dias. */
const pecaNaoChega: MundoDecl = {
  id: "sup-peca-nao-chega",
  planos: { rota: plano(700, 380, 1.4), bomba: plano(1100, 400, 1.6), aprovacao: plano(460, 650, 1.6), instalacao: plano(1100, 400, 1.6), troca: plano(800, 380, 1.4) },
  estadoInicial: { rota: "", bomba: "", prazo: "", aprovacao: "" },
  intro: "Um mapa logístico com a rota da peça interrompida, a bomba de água parada e um relógio de cinco dias.",
  frases: {
    rota: { alternativa: "Surgem três caminhos viáveis: equivalente, reparo ou locação." },
    bomba: { locada: "A bomba locada mantém a operação com custo conhecido.", reparo: "O reparo improvisado cede em dias.", falha: "Uma falha de instalação para tudo.", definitiva: "A peça definitiva foi trocada fora do pico." },
    prazo: { ok: "A operação segue dentro do prazo de cinco dias.", estourado: "O prazo de cinco dias estourou." },
    aprovacao: { ok: "A aprovação saiu no mesmo dia, com custo, risco e prazo.", sem: "Há problema de compliance na contratação." },
    clima
  },
  pecas: [
    p("origem", "caixa", 360, 380, "Peça (20 dias)", NEUTRO, { w: 170, h: 130 }),
    p("rota", "seta", 700, 380, "Rota", VERMELHO, { w: 300, base: selo("erro", { opacidade: 0.5 }), quando: { rota: { alternativa: cor(VERDE, "ok", { opacidade: 1 }) } } }),
    p("bomba", "caixa", 1100, 400, "Bomba", AMBAR, { w: 200, h: 160, base: selo("alerta"), quando: { bomba: { locada: cor(VERDE, "ok"), reparo: cor(VERMELHO, "erro"), falha: cor(VERMELHO, "erro", { treme: true }), definitiva: cor(VERDE, "ok", { escala: 1.15 }) } } }),
    p("prazo", "relogio", 800, 690, "5 dias", AMBAR, { w: 140, h: 140, quando: { prazo: { ok: cor(VERDE, "ok"), estourado: cor(VERMELHO, "erro", { treme: true }) } } }),
    p("aprovacao", "documento", 460, 690, "Aprovação", NEUTRO, { w: 90, h: 120, base: apagada, quando: checa("aprovacao") })
  ]
};

/** SUP-08: duas cadeiras sob um holofote suave e os balões de conversa. */
const feedbackVeterano: MundoDecl = {
  id: "sup-feedback-veterano",
  planos: { abertura: plano(800, 390, 1.4), causa: plano(1140, 400, 1.6), acordo: plano(800, 650, 1.6), revisao: plano(1140, 650, 1.6), ciclo: plano(800, 390, 1.4) },
  estadoInicial: { conversa: "", helena: "", acordo: "", revisao: "" },
  intro: "Duas cadeiras sob um holofote suave: você e Helena, técnica de quinze anos de casa, com os balões da conversa entre vocês.",
  frases: {
    conversa: { clara: "A conversa traz fatos observáveis e ouve a visão dela.", vaga: "A conversa é vaga e ela não entende o problema.", dura: "O balão é duro e ela fecha o diálogo." },
    helena: { ok: "Helena se sente respeitada e fala.", irritado: "Helena se defende e se irrita." },
    acordo: { ok: "O combinado está registrado por escrito, com data de revisão.", sem: "O combinado depende da memória dos dois." },
    revisao: { ok: "A revisão reconhece avanços e ajusta o apoio.", sem: "A revisão se perdeu ou só apontou falhas." },
    clima
  },
  pecas: [
    p("voce", "pessoa", 460, 430, "Você", AZUL, { w: 110, h: 180 }),
    p("helena", "pessoa", 1140, 430, "Helena", VIOLETA, { w: 110, h: 180, quando: humor("helena") }),
    p("conversa", "balao", 800, 330, "Conversa", NEUTRO, { w: 260, h: 110, quando: { conversa: { clara: cor(VERDE, "ok", { rotulo: "Fatos e escuta" }), vaga: cor(AMBAR, "alerta", { rotulo: "Vago" }), dura: cor(VERMELHO, "erro", { rotulo: "Cobrança dura" }) } } }),
    p("acordo", "documento", 800, 690, "Acordo", NEUTRO, { w: 90, h: 120, base: apagada, quando: checa("acordo") }),
    p("revisao", "relogio", 1140, 690, "Revisão", NEUTRO, { w: 130, h: 130, base: apagada, quando: checa("revisao") })
  ]
};

/** SUP-09: a chave que escorrega em câmera lenta e para a centímetros do técnico. */
const quaseAconteceu: MundoDecl = {
  id: "sup-quase-aconteceu",
  planos: { tecnico: plano(560, 400, 1.6), registro: plano(1000, 400, 1.6), causa: plano(800, 380, 1.5), acao: plano(1100, 650, 1.6), cultura: plano(800, 650, 1.5) },
  estadoInicial: { area: "", tecnico: "", registro: "", causa: "", equipe: "", cultura: "" },
  intro: "Uma peça solta parada a centímetros de um técnico em altura: ninguém se feriu, mas o susto é visível.",
  frases: {
    area: { isolada: "A área foi isolada e todos estão em segurança." },
    tecnico: { ok: "O técnico se sente amparado e aceita registrar.", abalado: "O técnico segue abalado e inseguro." },
    registro: { ok: "O quase-acidente foi registrado, sem punição.", sem: "Nada foi registrado, e o risco permanece escondido." },
    causa: { achada: "A causa foi levantada com a equipe: faltava trava no equipamento.", corrigida: "A trava e o procedimento foram corrigidos e a equipe treinada.", oculta: "A causa ficou escondida e o risco se repete." },
    equipe: { ok: "A equipe relata o que vê, sem medo.", calada: "A equipe se cala e ninguém mais relata." },
    cultura: { ok: "O caso foi compartilhado sem expor ninguém.", sem: "O aprendizado se perdeu." },
    clima
  },
  pecas: [
    p("peca", "caixa", 700, 330, "Peça solta", AMBAR, { w: 150, h: 120, base: selo("alerta", { treme: true }), quando: { area: { isolada: cor(VERDE, "ok") } } }),
    p("tecnico", "pessoa", 480, 440, "Técnico", VIOLETA, { w: 110, h: 180, quando: humor("tecnico", "abalado") }),
    p("registro", "documento", 1000, 400, "Registro", NEUTRO, { w: 110, h: 150, base: apagada, quando: checa("registro") }),
    p("causa", "cadeado", 1140, 690, "Trava", NEUTRO, { w: 100, h: 120, base: apagada, quando: { causa: { achada: cor(AZUL, "alerta", { opacidade: 1 }), corrigida: cor(VERDE, "ok", { opacidade: 1 }), oculta: cor(VERMELHO, "erro", { opacidade: 1 }) } } }),
    p("equipe", "pessoa", 480, 700, "Equipe", AZUL, { w: 90, h: 140, quando: humor("equipe", "calada") }),
    p("cultura", "documento", 800, 700, "Aprendizado", NEUTRO, { w: 90, h: 120, base: apagada, quando: checa("cultura") })
  ]
};

/** SUP-10: o calendário do feriado com dias acendendo e apagando e o painel de escala. */
const feriadoComBaixa: MundoDecl = {
  id: "sup-feriado-baixa",
  planos: { escala: plano(800, 380, 1.4), convocacao: plano(800, 380, 1.5), turno: plano(1140, 650, 1.6), equipe: plano(460, 650, 1.6), registro: plano(800, 650, 1.6) },
  estadoInicial: { escala: "", equipe: "", turno: "", registro: "" },
  intro: "O calendário do feriado prolongado com quatro dias de escala, três técnicos ausentes e a cobertura mínima em risco.",
  frases: {
    escala: { parcial: "A cobertura mínima foi levantada e o buraco está claro.", coberta: "A escala está coberta com voluntários e compensação clara." },
    equipe: { ok: "A equipe se sente reconhecida.", cansada: "A equipe está cansada e o risco de erro cresce." },
    turno: { critico: "Os serviços críticos foram priorizados e o resto reprogramado.", vazio: "Um turno ficou vazio e um alarme está sem resposta." },
    registro: { ok: "O registro das horas e o plano dos próximos feriados estão fechados.", sem: "Nada foi fechado e o problema volta." },
    clima
  },
  pecas: [
    ...["Sex", "Sáb", "Dom", "Seg"].map((rot, i) => p(`dia${i}`, "cartao", 420 + i * 240, 370, rot, AMBAR, { w: 190, h: 120, base: selo("erro", { cor: VERMELHO }), quando: { escala: { parcial: cor(AMBAR, "alerta"), coberta: cor(VERDE, "ok") } } })),
    p("equipe", "pessoa", 460, 690, "Equipe", AZUL, { w: 90, h: 140, quando: humor("equipe", "cansada") }),
    p("turno", "aviso", 1140, 690, "Alarme", NEUTRO, { w: 130, h: 115, base: { opacidade: 0 }, quando: { turno: { vazio: cor(VERMELHO, "erro", { opacidade: 1 }), critico: cor(VERDE, "ok", { opacidade: 1 }) } } }),
    p("registro", "documento", 800, 690, "Registro", NEUTRO, { w: 90, h: 120, base: apagada, quando: checa("registro") })
  ]
};

export const mundosSup: readonly MundoDecl[] = [chillerMadrugada, epiMarcos, terceirizadaAtrasa, passagemPlantao, auditoriaSurpresa, pecaNaoChega, feedbackVeterano, quaseAconteceu, feriadoComBaixa];
