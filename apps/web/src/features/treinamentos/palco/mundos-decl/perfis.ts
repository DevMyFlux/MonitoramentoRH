// Os mundos dos cenários por perfil profissional (docs/cenarios-lab-perfis). Cada cenário tem cinco
// objetos do dia a dia daquele cargo, um por decisão: a resposta acende o objeto em verde (✓) ou em
// vermelho (×, tremendo).
import type { Forma, MundoDecl, PecaDecl } from "../declarativo";
import { AZUL, cor, FRASES_CLIMA as clima, p, plano, VERDE, VERMELHO } from "./base";

type Objeto = readonly [id: string, forma: Forma, rotulo: string, bom: string, ruim: string];

const POSICOES = [
  [420, 330],
  [800, 290],
  [1180, 330],
  [560, 640],
  [1040, 640]
] as const;
const TAMANHOS: Partial<Record<Forma, readonly [number, number]>> = {
  pessoa: [100, 160],
  relogio: [150, 150],
  documento: [100, 130],
  tela: [180, 120],
  onda: [220, 200]
};

function mundo(id: string, intro: string, objetos: readonly Objeto[]): MundoDecl {
  const pecas: PecaDecl[] = objetos.map(([chave, forma, rotulo], i) => {
    const [x, y] = POSICOES[i]!;
    const [w, h] = TAMANHOS[forma] ?? [140, 110];
    return p(chave, forma, x, y, rotulo, AZUL, {
      w,
      h,
      base: { opacidade: 0.65 },
      quando: {
        [chave]: {
          ok: cor(VERDE, "ok", { opacidade: 1 }),
          ruim: cor(VERMELHO, "erro", { opacidade: 1, treme: true })
        }
      }
    });
  });
  return {
    id,
    intro,
    pecas,
    planos: Object.fromEntries(
      objetos.map(([chave], i) => [chave, plano(POSICOES[i]![0], POSICOES[i]![1], 1.5)])
    ),
    estadoInicial: Object.fromEntries(objetos.map(([chave]) => [chave, ""])),
    frases: {
      ...Object.fromEntries(objetos.map(([chave, , , ok, ruim]) => [chave, { ok, ruim }])),
      clima
    }
  };
}

export const mundosDosPerfis: readonly MundoDecl[] = [
  mundo(
    "cons-ficha-epi",
    "A mesa de documentos de um cliente: fichas de EPI com campos em branco que se acendem conforme são regularizados.",
    [
      [
        "ficha",
        "documento",
        "Fichas",
        "As lacunas das fichas estão mapeadas.",
        "As fichas seguem com lacunas."
      ],
      [
        "equipe",
        "pessoa",
        "Equipe",
        "A equipe está com o EPI correto.",
        "Há gente exposta sem o EPI certo."
      ],
      [
        "cliente",
        "pessoa",
        "Cliente",
        "O cliente entendeu o risco e vai agir.",
        "O cliente não entendeu o risco."
      ],
      [
        "controle",
        "tela",
        "Controle",
        "Há um controle de entrega e validade.",
        "Não há controle de entrega."
      ],
      [
        "parecer",
        "documento",
        "Parecer",
        "O parecer registra fatos e prazos.",
        "O parecer não sustenta nada."
      ]
    ]
  ),
  mundo(
    "cons-ponto-jornada",
    "Uma grade de horários idênticos que, ao ser investigada, revela intervalos vermelhos entre um turno e outro.",
    [
      [
        "padrao",
        "tela",
        "Ponto",
        "O padrão suspeito foi identificado.",
        "O padrão foi aceito como normal."
      ],
      [
        "evidencia",
        "documento",
        "Evidências",
        "As fontes foram cruzadas.",
        "Não há evidência confiável."
      ],
      [
        "descanso",
        "relogio",
        "Descanso",
        "O intervalo entre jornadas está sob controle.",
        "Há descanso desrespeitado."
      ],
      [
        "cliente",
        "pessoa",
        "Gestor",
        "O gestor aceitou corrigir a prática.",
        "O gestor mantém a prática."
      ],
      [
        "plano",
        "documento",
        "Plano",
        "Há plano de correção com prazos.",
        "Não há plano de correção."
      ]
    ]
  ),
  mundo(
    "cons-acidente-auditoria",
    "Um canteiro com a área isolada, uma linha do tempo que corre e três forças puxando: o prazo, o contrato e a pessoa ferida.",
    [
      [
        "vitima",
        "pessoa",
        "Vítima",
        "A pessoa ferida foi atendida e a área, protegida.",
        "O cuidado com a pessoa e a área ficou em segundo plano."
      ],
      [
        "registro",
        "documento",
        "CAT",
        "A comunicação do acidente seguiu o prazo.",
        "A comunicação do acidente está comprometida."
      ],
      ["causa", "aviso", "Causas", "As causas estão sendo apuradas.", "A causa ficou encoberta."],
      [
        "auditoria",
        "tela",
        "Auditoria",
        "A auditoria recebeu informação verdadeira.",
        "A auditoria foi conduzida com informação falha."
      ],
      [
        "contrato",
        "barra",
        "Contrato",
        "O risco do contrato tem um plano.",
        "O contrato está em risco sem plano."
      ]
    ]
  ),
  mundo(
    "dados-estoque-nao-bate",
    "Um corredor de estoque com prateleiras que acendem em verde ou vermelho quando a contagem fecha ou não com o sistema.",
    [
      [
        "contagem",
        "pilha",
        "Contagem",
        "A quantidade física foi confirmada.",
        "A quantidade real é uma incógnita."
      ],
      [
        "historico",
        "documento",
        "Movimentos",
        "A origem da diferença foi rastreada.",
        "A diferença segue sem explicação."
      ],
      [
        "ajuste",
        "tela",
        "Neovero",
        "O sistema reflete a prateleira, com motivo.",
        "O sistema não é confiável."
      ],
      ["os", "cartao", "OS", "A OS de amanhã está garantida.", "A OS de amanhã está em risco."],
      [
        "rotina",
        "relogio",
        "Rotina",
        "Há uma rotina de conferência.",
        "Não há rotina de conferência."
      ]
    ]
  ),
  mundo(
    "dados-consumo-agua",
    "Um gráfico de consumo que sobe como maré dentro de um prédio; a linha esfria quando a causa é encontrada.",
    [
      ["dado", "tela", "Leituras", "O dado foi validado.", "O dado não foi conferido."],
      [
        "padrao",
        "onda",
        "Padrão",
        "O padrão do consumo foi entendido.",
        "O padrão não foi analisado."
      ],
      ["os", "cartao", "OS", "Há OS aberta com a evidência.", "A ação em campo não foi acionada."],
      [
        "relatorio",
        "documento",
        "Relatório",
        "O relatório informa com clareza.",
        "O relatório confunde ou omite."
      ],
      [
        "meta",
        "seta",
        "Acompanhamento",
        "O efeito está sendo medido.",
        "Ninguém acompanha o resultado."
      ]
    ]
  ),
  mundo(
    "dados-relatorio-contraditorio",
    "Três painéis (OS, notas e consumo) que deveriam se encaixar como engrenagens e rangem onde os dados se contradizem.",
    [
      ["fontes", "tela", "Fontes", "As fontes foram cruzadas.", "Cada fonte conta uma história."],
      [
        "notas",
        "documento",
        "Notas",
        "As notas foram conferidas.",
        "Há risco de nota em duplicidade."
      ],
      [
        "diesel",
        "barra",
        "Diesel",
        "O consumo de diesel tem explicação.",
        "O diesel segue sem explicação."
      ],
      [
        "gestor",
        "pessoa",
        "Gestor",
        "O gestor decide sabendo os limites do dado.",
        "O gestor decide no escuro."
      ],
      [
        "processo",
        "relogio",
        "Processo",
        "As falhas de origem estão sendo corrigidas.",
        "As falhas vão se repetir."
      ]
    ]
  ),
  mundo(
    "com-primeiro-contato",
    "Um funil luminoso em que o novo contato avança de um anel a outro conforme a conversa descobre o que ele precisa.",
    [
      [
        "retorno",
        "balao",
        "Retorno",
        "O contato recebeu resposta rápida.",
        "O contato ficou esperando."
      ],
      [
        "necessidade",
        "onda",
        "Necessidade",
        "A necessidade real foi descoberta.",
        "A necessidade segue desconhecida."
      ],
      ["decisor", "pessoa", "Decisor", "Quem decide já está mapeado.", "Não se sabe quem decide."],
      [
        "proximo",
        "seta",
        "Próximo passo",
        "Há um próximo passo combinado.",
        "Não há próximo passo."
      ],
      [
        "crm",
        "tela",
        "Registro",
        "A oportunidade está registrada.",
        "A oportunidade não foi registrada."
      ]
    ]
  ),
  mundo(
    "com-desconto-ultima-hora",
    "Uma balança em que preço e valor oscilam: cada concessão sem troca desequilibra os pratos.",
    [
      [
        "proposta",
        "documento",
        "Concorrente",
        "As propostas foram comparadas item a item.",
        "A comparação ficou no preço."
      ],
      ["valor", "moeda", "Valor", "O valor entregue ficou claro.", "O valor não foi percebido."],
      [
        "troca",
        "seta",
        "Troca",
        "Cada concessão teve contrapartida.",
        "Concedeu-se sem receber nada."
      ],
      [
        "limite",
        "cadeado",
        "Alçada",
        "O limite de aprovação foi respeitado.",
        "A alçada foi ultrapassada ou ignorada."
      ],
      ["acordo", "mesa", "Acordo", "O combinado está registrado.", "O combinado ficou ambíguo."]
    ]
  ),
  mundo(
    "com-conta-chave",
    "Uma constelação de contratos com uma estrela principal perdendo brilho enquanto outras oportunidades piscam ao redor.",
    [
      [
        "escuta",
        "onda",
        "Escuta",
        "A insatisfação foi entendida na raiz.",
        "A causa real não foi ouvida."
      ],
      [
        "operacao",
        "pessoa",
        "Operação",
        "A operação assumiu o plano.",
        "A operação ficou de fora."
      ],
      [
        "conta",
        "moeda",
        "Conta",
        "A conta tem um plano de recuperação.",
        "A conta segue em risco."
      ],
      [
        "prospect",
        "seta",
        "Cliente novo",
        "A nova oportunidade foi dimensionada com realismo.",
        "A promessa excede a capacidade."
      ],
      [
        "carteira",
        "barra",
        "Carteira",
        "A carteira está menos dependente.",
        "A carteira segue concentrada."
      ]
    ]
  ),
  mundo(
    "apoio-mercadoria-chegou",
    "Uma doca de recebimento onde cada caixa ganha um selo conforme é conferida com o pedido e a nota.",
    [
      [
        "conferencia",
        "caixa",
        "Conferência",
        "A carga foi conferida.",
        "A carga não foi conferida."
      ],
      [
        "divergencia",
        "aviso",
        "Divergência",
        "A divergência está registrada.",
        "A divergência passou em branco."
      ],
      [
        "neovero",
        "tela",
        "Neovero",
        "O estoque reflete o que chegou.",
        "O estoque está errado no sistema."
      ],
      [
        "nota",
        "documento",
        "Nota",
        "A nota foi enviada corretamente pelo MyFlux.",
        "A nota está com problema."
      ],
      [
        "os",
        "cartao",
        "OS",
        "Quem esperava o material foi avisado.",
        "A OS segue sem saber do material."
      ]
    ]
  ),
  mundo(
    "apoio-escopo-compra",
    "Três propostas flutuando em formatos diferentes que se alinham em colunas quando o escopo fica claro.",
    [
      [
        "analise",
        "tela",
        "Cotações",
        "As diferenças entre as propostas foram entendidas.",
        "Compara-se só o preço."
      ],
      [
        "escopo",
        "documento",
        "Escopo",
        "O escopo descreve o que é necessário.",
        "O escopo continua vago."
      ],
      [
        "tecnico",
        "pessoa",
        "Manutenção",
        "A manutenção confirmou os dados técnicos.",
        "Os dados técnicos são chute."
      ],
      ["compra", "moeda", "Compra", "A escolha está justificada.", "A compra não se sustenta."],
      [
        "os",
        "cartao",
        "OS",
        "A OS tem prazo e solução provisória.",
        "A OS está parada sem previsão."
      ]
    ]
  ),
  mundo(
    "apoio-tres-urgencias",
    "Três relógios correndo em ritmos diferentes sobre uma mesa onde OS, notas e caixas disputam espaço.",
    [
      [
        "prioridade",
        "relogio",
        "Prioridade",
        "A ordem das urgências faz sentido.",
        "As urgências se atropelam."
      ],
      [
        "estoque",
        "pilha",
        "Estoque",
        "O paradeiro da peça foi apurado.",
        "A peça segue um mistério."
      ],
      [
        "peca",
        "caixa",
        "Peça",
        "Há um caminho autorizado para obter a peça.",
        "A solução para a peça é irregular ou inexistente."
      ],
      [
        "notas",
        "documento",
        "Notas",
        "As notas foram tratadas com correção.",
        "Há nota atrasada ou errada."
      ],
      [
        "equipe",
        "pessoa",
        "Gestor",
        "Quem precisa decidir está informado.",
        "O gestor vai ser surpreendido."
      ]
    ]
  ),
  // Os mundos genéricos de cada perfil: servem aos cenários das demais rodadas do teste (as chaves de
  // efeito são as mesmas em todos os cenários do perfil, uma por decisão).
  mundo(
    "cons-generico",
    "A mesa de um cliente da consultoria: registros, equipe, o responsável do cliente, o prazo e o plano de ação.",
    [
      [
        "registro",
        "documento",
        "Registros",
        "Os registros estão corretos e rastreáveis.",
        "Os registros têm falhas."
      ],
      [
        "equipe",
        "pessoa",
        "Equipe",
        "A equipe está protegida e informada.",
        "A equipe segue exposta ao risco."
      ],
      [
        "cliente",
        "pessoa",
        "Cliente",
        "O cliente entendeu o risco e vai agir.",
        "O cliente não entendeu o risco."
      ],
      [
        "prazo",
        "relogio",
        "Prazo",
        "O prazo legal está sob controle.",
        "O prazo legal está em risco."
      ],
      ["plano", "documento", "Plano", "Há plano de ação com dono e prazo.", "Não há plano de ação."]
    ]
  ),
  mundo(
    "dados-generico",
    "A bancada de um analista de dados: a base, as fontes, a análise, o gestor que decide e o relatório.",
    [
      [
        "base",
        "tela",
        "Dados",
        "O dado foi conferido antes de usado.",
        "O dado foi usado sem conferência."
      ],
      [
        "fonte",
        "documento",
        "Fontes",
        "As fontes foram cruzadas e a causa apareceu.",
        "Há conclusão sem prova."
      ],
      [
        "analise",
        "tela",
        "Análise",
        "A análise é rastreável e repetível.",
        "A análise não se sustenta."
      ],
      [
        "gestor",
        "pessoa",
        "Gestor",
        "Quem decide recebeu a informação certa.",
        "O gestor vai decidir no escuro."
      ],
      [
        "relatorio",
        "documento",
        "Relatório",
        "O relatório diz o que se sabe e o que não.",
        "O relatório esconde a dúvida."
      ]
    ]
  ),
  mundo(
    "com-generico",
    "A mesa de um representante de negócios: o cliente, a proposta, a conversa, o prazo e o registro no CRM.",
    [
      [
        "cliente",
        "pessoa",
        "Cliente",
        "O cliente se sente ouvido e confia.",
        "O cliente se afastou."
      ],
      [
        "proposta",
        "documento",
        "Proposta",
        "A proposta responde ao que o cliente precisa.",
        "A proposta não responde à necessidade."
      ],
      [
        "conversa",
        "balao",
        "Conversa",
        "A conversa avança com clareza.",
        "A conversa travou ou se perdeu."
      ],
      [
        "prazo",
        "relogio",
        "Prazo",
        "O próximo passo tem data combinada.",
        "Ninguém sabe qual é o próximo passo."
      ],
      [
        "registro",
        "tela",
        "CRM",
        "O registro está completo e honesto.",
        "O registro está vazio ou distorcido."
      ]
    ]
  ),
  mundo(
    "apoio-generico",
    "A mesa de um auxiliar administrativo: o pedido, quem fornece, o prazo, o controle e o registro no sistema.",
    [
      [
        "pedido",
        "documento",
        "Pedido",
        "O pedido está claro e conferido.",
        "O pedido segue com dúvida."
      ],
      [
        "fornecedor",
        "pessoa",
        "Contato",
        "Quem precisa saber está informado.",
        "Alguém será pego de surpresa."
      ],
      ["prazo", "relogio", "Prazo", "O prazo está sob controle.", "O prazo está em risco."],
      [
        "controle",
        "tela",
        "Controle",
        "O controle reflete a realidade.",
        "O controle mostra o que não é verdade."
      ],
      [
        "registro",
        "documento",
        "Registro",
        "Fica registrado quem decidiu o quê.",
        "Nada ficou registrado."
      ]
    ]
  )
];
