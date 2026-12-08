# Leadership Lab — narrativa ramificada (piloto de 4 cenários)

Status: etapa 1 (motor e contrato) implementada; 4 pilotos com mundos próprios em `docs/cenarios-lab-v2/pilotos/` e os outros 36 cenários ramificados em `docs/cenarios-lab-v2/ramificados/` (mundos declarativos, kit em `apps/web/src/features/treinamentos/palco/declarativo.ts`); nada commitado nem importado. Piloto: um cenário de dificuldade média por
público — `ADM-02`, `COO-03`, `RH-02`, `SUP-05` (de `docs/cenarios-lab-v2/`).

## Princípios
1. Cada decisão muda o que acontece depois: **a situação seguinte, a cena e as consequências visíveis**, não só um texto.
2. Sem ramificação de enfeite: dois caminhos que levam à mesma tela, sem diferença perceptível, não contam como ramo.
3. Uma história só por cenário: mesmos personagens, ambiente-base e objeto-chave do início ao fim; só o **estado** muda.
4. Conteúdo de treinamento tem dono: os textos novos são **rascunhos** para as áreas validarem (como os atuais).
5. O gabarito continua no servidor. O navegador só recebe o nó em que o participante está.

## Modelo (compatível com os 40 atuais)
- **Nó** = uma situação: ambiente, plano de câmera, texto de contexto, pergunta e 3 alternativas (1 aderente).
  Hoje o cenário tem 5 nós fixos. No piloto, a partir do 2º decisão, **o nó seguinte depende do estado**.
- **Estado narrativo** (poucas variáveis, por cenário): `rumo` (favorável / tenso / crítico, calculado pelas
  respostas até aqui) e **marcas** nomeadas (ex.: `chefes-alinhados`, `entrega-com-erro`) ligadas à alternativa.
- **Efeito** de cada alternativa: comandos de cena (o que acende, racha, reorganiza) + marcas. Já existe no formato 1
  (`scene`); no formato 2 passa a existir de forma opcional.
- **Variantes**: nó 1 é único; nós 2–5 têm até 3 variantes (por `rumo`), cada uma com cena e contexto próprios.
  As alternativas mantêm 3 opções e **1 aderente**, então a aderência por faixas (alto/médio/baixo) não muda.
- **Compatível**: cenário sem `ramificacao` roda como hoje (lista linear de 5 nós).
- Servidor: função pura `proximoNo(cenario, respostas)` no motor (testável). API devolve só o nó atual.
- Web: o Palco recebe do nó o ambiente, a câmera e a transição; cada cenário piloto tem **mundo SVG próprio**.

## Cenas exclusivas (a imagem de cada cenário vem do campo `visual` autoral)
| Cenário | Mundo | Consequências visíveis |
|---|---|---|
| ADM-02 Dois chefes, duas urgências | Dois ponteiros disputando o relógio; cartões de tarefa luminosos | Priorizar: cartões se reorganizam numa fila única; meio-termo: cartões rachados; favoritismo: um ponteiro "engole" o outro |
| COO-03 Duas áreas, um recurso | Esfera luminosa disputada, paleta quente × fria | Janelas de uso: a esfera se divide em duas metades que acendem; poder político: esfera fica toda de um lado; conflito: faíscas |
| RH-02 Dois colegas, uma crise | Redemoinho de duas cores, câmera circundando a mesa | Escuta separada: o redemoinho desacelera; acordo: duas cores viram um fio só; recaída: o redemoinho volta |
| SUP-05 Preventiva ou corretiva? | Kanban 3D em camadas, cartões sobem e descem por urgência | Critério de risco: cartões críticos sobem; pressão: o cartão barulhento fura a fila; emergência: cartão vermelho cai no meio |

## Exemplo completo: ADM-02 (rascunho)
- **Nó 1** (único) — dois pedidos às 16h. Alternativas como hoje. Efeitos: A → `chefes-alinhados`, cartões se fundem
  numa fila; B → `entrega-pela-metade`, cartões rachados; C → `favoritismo`, um ponteiro cresce sobre o outro.
- **Nó 2** (3 variantes, pela resposta ao nó 1): cena e contexto diferentes — (A) sala dos dois gestores, tom de
  negociação; (B) dois e-mails cobrando, cartões pela metade na tela; (C) corredor, o chefe preterido espera você.
- **Nós 3–5** (3 variantes por `rumo`): favorável = escritório calmo, luz quente, foco em qualidade/prevenção;
  tenso = relógio em contagem, cartões em ritmo mais rápido; crítico = telas com avisos, chefe na porta, cartões
  caindo. A pergunta de cada nó segue o tema do atual (execução, comunicação, prevenção), reescrita para o estado.
- **Desfecho**: continua em 3 faixas, mas a cena final mostra **o que sobrou da sua trajetória** (marcas).

## Etapas (com revisão sua entre elas)
1. **Motor e contrato**: `ramificacao` opcional no schema v2, `proximoNo`, efeitos, testes; conversão dos 40 = sem mudança.
2. **Piloto ADM-02** de ponta a ponta (conteúdo + mundo SVG + transições). Você avalia a qualidade.
3. Ajustes e **os outros 3 pilotos** (COO-03, RH-02, SUP-05).
4. Só então: commit/PR e discussão de levar aos demais 36.

## Riscos
- Conteúdo: ~13 nós por cenário (hoje 5) → mais texto a validar pelas áreas.
- Arte: cada mundo SVG é desenho próprio; o desempenho e "reduzir movimento" são requisitos, não extras.
- Cenários já feitos por participantes: a mudança de estrutura precisa manter o resultado antigo legível.
