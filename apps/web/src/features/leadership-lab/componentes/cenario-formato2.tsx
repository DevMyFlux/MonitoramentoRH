// Leadership Lab — um cenário do FORMATO 2 no teste por cenários, dentro do PALCO animado (o mesmo
// quadro cinematográfico do formato 1: mundo em SVG, câmera, partículas, HUD e tela cheia). O texto e as
// 3 alternativas ficam num painel de vidro DENTRO do quadro; a câmera passa por um plano a cada pergunta
// e o objeto da cena daquele plano reage ao tom da resposta (aderente = ok, atenção = alerta, risco =
// falha), sem o servidor mandar comandos de cena. Com "reduzir movimento", tudo fica parado.
// Abertura (título, tema, introdução e a descrição visual como legenda), 5 perguntas de 3 alternativas
// e, entre uma e outra, a PONTE (o texto que o servidor liga à resposta anterior). Depois de responder,
// aparece só a reação da alternativa escolhida. O gabarito nunca chega aqui antes da resposta.
//
// Acessibilidade: as alternativas são um grupo de opções (radio) navegável por teclado; a reação e a
// ponte ficam numa região `aria-live`; a reação diz "Aderente" ou "Não aderente" em texto (não só cor).
import type { LabCenarioDoTesteV2, LabRespostaDeCenario } from "@my-flux/shared";
import { ArrowRight, Check, X } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { aplicarCena, type EstadoDaCena } from "../../treinamentos/fluxo";
import { Palco } from "../../treinamentos/palco/palco";
import { pacoteDeCena } from "../../treinamentos/palco/pacotes";
import { useTelaCheia } from "../../treinamentos/palco/use-tela-cheia";
import { descreverErro } from "../erros";

type Tom = "good" | "warn" | "bad";
type Reacao = { tone: Tom; title: string; text: string; scene?: Readonly<Record<string, string>> };
type RespostaDaTentativa = { perguntaId: string; alternativa: number; reacao: Reacao };

const COMANDO_DO_TOM: Record<Tom, string> = { good: "ok", warn: "alerta", bad: "falha" };
const PLANOS_GERAIS = ["geral", "wide", "sala"];
/** O pacote padrão do formato 2 não tem mundo próprio: usa o escritório de gestão. */
const PACOTE_PADRAO_DO_FORMATO_2 = "escritorio-gestao";

const botaoDoPalco =
  "mt-5 min-h-11 rounded-mf-controle bg-[rgb(var(--palco-brilho))] px-5 text-sm font-semibold text-[rgb(var(--palco-fundo))] disabled:opacity-50";

export type PropsDoCenarioFormato2 = {
  cenario: LabCenarioDoTesteV2;
  tentativa: { id: string; respostas: RespostaDaTentativa[] };
  /** Texto pequeno acima do título (ex.: "Teste do Leadership Lab · cenário 1 de 3"). */
  eyebrow: string;
  aoResponder: (
    tentativaId: string,
    perguntaId: string,
    alternativa: number
  ) => Promise<LabRespostaDeCenario>;
  /** Conclui o cenário (o servidor calcula o desfecho). Se falhar, o erro aparece aqui e dá para repetir. */
  aoFinalizar: (tentativaId: string) => Promise<void>;
};

export function CenarioFormato2({
  cenario,
  tentativa,
  eyebrow,
  aoResponder,
  aoFinalizar
}: PropsDoCenarioFormato2) {
  const total = cenario.questions.length;
  const idDoPacote =
    cenario.scenePack === "formato-2" ? PACOTE_PADRAO_DO_FORMATO_2 : cenario.scenePack;
  const pacote = pacoteDeCena(idDoPacote);
  // Um plano de câmera por pergunta, em roda, sem repetir o plano geral (que é o da abertura).
  const planos = Object.keys(pacote.planos).filter((p) => !PLANOS_GERAIS.includes(p));
  const planoDa = (indice: number) => (planos.length ? planos[indice % planos.length] : undefined);

  const [respondidas, setRespondidas] = useState(tentativa.respostas.length);
  // Retomar: quem já respondeu algo não vê a abertura de novo.
  const [aberto, setAberto] = useState(tentativa.respostas.length > 0);
  const [pontes, setPontes] = useState<Record<string, string | null>>(() =>
    Object.fromEntries(cenario.questions.map((q) => [q.id, q.ponte]))
  );
  // A história ramifica: a pergunta seguinte pode chegar da resposta já com cena e alternativas próprias.
  const [variantes, setVariantes] = useState<
    Record<string, LabCenarioDoTesteV2["questions"][number]>
  >({});
  // O tom de cada resposta já dada (ao retomar, vem das reações): é o que a cena mostra.
  const [tons, setTons] = useState<Record<string, Tom>>(() =>
    Object.fromEntries(tentativa.respostas.map((r) => [r.perguntaId, r.reacao.tone]))
  );
  // O que a história já fez na cena (os efeitos de cada resposta, em ordem); retomar reconstrói.
  const [cena, setCena] = useState<EstadoDaCena>(() =>
    tentativa.respostas.reduce<EstadoDaCena>((e, r) => aplicarCena(e, r.reacao.scene ?? {}), {})
  );
  const [transicao, setTransicao] = useState(0);
  const [escolha, setEscolha] = useState<number | null>(null);
  /** A reação da pergunta que acabou de ser respondida (some ao passar para a próxima). */
  const [revelada, setRevelada] = useState<Reacao | null>(null);
  /** O texto da alternativa escolhida: fica no painel do momento da consequência. */
  const [escolhida, setEscolhida] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<ReturnType<typeof descreverErro> | null>(null);
  const [tremor, setTremor] = useState(0);
  const modulo = useRef<HTMLDivElement>(null);
  const telaCheia = useTelaCheia(modulo);

  const daHistoria = (i: number) => {
    const base = cenario.questions[i];
    return base ? (variantes[base.id] ?? base) : undefined;
  };
  const pergunta = daHistoria(respondidas);
  const terminou = respondidas >= total && revelada === null;
  // A pergunta que está na tela: a que acaba de ser respondida (com a reação) ou a próxima.
  const indiceNaTela = revelada ? respondidas - 1 : Math.min(respondidas, total - 1);
  const naTela = daHistoria(indiceNaTela);

  // Sem mundo próprio (o padrão do formato 2), o objeto do plano de cada pergunta respondida reage ao
  // tom da resposta. Com mundo próprio, quem manda na cena são os efeitos das alternativas.
  const derivado = Object.fromEntries(
    idDoPacote === PACOTE_PADRAO_DO_FORMATO_2
      ? cenario.questions.flatMap((q, i) => {
          const plano = planoDa(i);
          const tom = tons[q.id];
          return plano && tom ? [[plano, COMANDO_DO_TOM[tom]] as const] : [];
        })
      : []
  );
  const estado: EstadoDaCena = { ...derivado, ...cena };

  async function confirmar() {
    if (!pergunta || escolha === null) return;
    setErro(null);
    setEnviando(true);
    try {
      const r = await aoResponder(tentativa.id, pergunta.id, escolha);
      setEscolhida(pergunta.alternatives[escolha]?.text ?? "");
      setRevelada(r.reacao);
      setTons((t) => ({ ...t, [pergunta.id]: r.reacao.tone }));
      setCena((c) => aplicarCena(c, r.reacao.scene ?? {}));
      if (r.reacao.tone === "bad") setTremor((n) => n + 1);
      const seguinte = cenario.questions[respondidas + 1];
      if (seguinte) setPontes((p) => ({ ...p, [seguinte.id]: r.ponteDaProxima ?? null }));
      if (seguinte && r.proximaPergunta)
        setVariantes((v) => ({ ...v, [seguinte.id]: r.proximaPergunta! }));
      setRespondidas((n) => n + 1);
      setEscolha(null);
    } catch (e) {
      setErro(descreverErro(e));
    } finally {
      setEnviando(false);
    }
  }

  async function concluir() {
    setErro(null);
    setEnviando(true);
    try {
      await aoFinalizar(tentativa.id);
    } catch (e) {
      setErro(descreverErro(e));
      setEnviando(false);
    }
  }

  const erroNaTela = erro ? (
    <div
      role="alert"
      className="mt-4 rounded-lab-md border border-[rgb(var(--palco-risco))] bg-black/30 p-3 text-sm text-white"
    >
      <p className="font-semibold">{erro.titulo}</p>
      <p className="mt-1">{erro.descricao}</p>
    </div>
  ) : null;

  const painel = (conteudo: ReactNode) => (
    <section className="palco-vidro min-h-0 overflow-y-auto rounded-mf-cartao p-4 sm:p-5 md:p-4">
      {conteudo}
    </section>
  );

  let tela: ReactNode;
  if (!aberto) {
    tela = painel(
      <>
        <p className="text-xs text-slate-300">{eyebrow}</p>
        <h2 className="mt-1 font-display text-xl font-bold text-white">{cenario.title}</h2>
        <p className="mt-2 text-sm font-semibold text-[rgb(var(--palco-brilho-2))]">
          {cenario.tema}
        </p>
        <p className="mt-3 text-base leading-7 text-slate-100">{cenario.intro}</p>
        <p aria-label="Descrição da cena" className="mt-3 text-sm italic leading-6 text-slate-300">
          {cenario.visual}
        </p>
        {cenario.exemplo ? (
          <p className="mt-3 text-xs text-slate-300">
            Texto de exemplo, ainda em validação pelas áreas responsáveis.
          </p>
        ) : null}
        <button
          type="button"
          className={botaoDoPalco}
          onClick={() => {
            setAberto(true);
            setTransicao((n) => n + 1);
          }}
          data-testid="comecar-cenario"
        >
          Começar o cenário
        </button>
      </>
    );
  } else if (terminou || !naTela) {
    // Cenário respondido por inteiro (ou retomado nesse ponto): só falta concluir.
    tela = painel(
      <>
        <h2 className="font-display text-xl font-bold text-white">{cenario.title}</h2>
        <p className="mt-2 text-base leading-7 text-slate-100">
          Você respondeu as {total} perguntas deste cenário.
        </p>
        {erroNaTela}
        <button
          type="button"
          className={botaoDoPalco}
          disabled={enviando}
          onClick={() => void concluir()}
          data-testid="concluir-cenario"
        >
          {enviando ? "Concluindo..." : "Concluir o cenário"}
        </button>
      </>
    );
  } else {
    const ponte = pontes[naTela.id] ?? null;
    const reacaoNaTela = revelada ? (
      <div aria-live="polite" role="status">
        <p
          data-testid="reacao"
          className="flex items-start gap-2 rounded-mf-controle bg-black/30 p-3 text-sm leading-6 text-white"
          style={{
            borderLeft: `4px solid rgb(var(${revelada.tone === "good" ? "--palco-brilho" : revelada.tone === "warn" ? "--palco-atencao" : "--palco-risco"}))`
          }}
        >
          {revelada.tone === "good" ? (
            <Check size={16} aria-hidden="true" className="mt-1 shrink-0" />
          ) : (
            <X size={16} aria-hidden="true" className="mt-1 shrink-0" />
          )}
          <span>
            <strong>{revelada.title}.</strong> {revelada.text}
          </span>
        </p>
      </div>
    ) : null;
    // O momento da CONSEQUÊNCIA: o painel encolhe (a escolha e a reação) e a cena fica à vista, reagindo.
    tela = revelada
      ? painel(
          <>
            <h2 className="sr-only">{cenario.title}</h2>
            <p className="text-xs text-slate-300">
              {eyebrow} · Pergunta {indiceNaTela + 1} de {total}
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              Você escolheu: <span className="text-slate-100">{escolhida}</span>
            </p>
            <div className="mt-3">{reacaoNaTela}</div>
            {erroNaTela}
            <button
              type="button"
              className={botaoDoPalco}
              onClick={() => {
                setRevelada(null);
                setTransicao((n) => n + 1);
              }}
              data-testid="proxima-pergunta"
              disabled={enviando}
            >
              {respondidas >= total ? "Ver o fechamento" : "Próxima pergunta"}{" "}
              <ArrowRight size={16} aria-hidden="true" className="inline" />
            </button>
          </>
        )
      : painel(
          <>
            <h2 className="sr-only">{cenario.title}</h2>
            {/* Em quadro largo (16:9) o painel vira duas colunas: o contexto à esquerda e as alternativas à direita, para a cena ficar à vista. */}
            <div className="md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-start md:gap-5">
              <div>
                <p className="text-xs text-slate-300">
                  {eyebrow} · Pergunta {indiceNaTela + 1} de {total}
                </p>
                {ponte ? (
                  <p
                    role="note"
                    data-testid="ponte"
                    className="mt-3 rounded-lab-md border border-white/15 bg-white/10 p-3 text-sm italic leading-6 text-slate-100"
                  >
                    {ponte}
                  </p>
                ) : null}
                <p className="mt-3 text-sm font-semibold text-[rgb(var(--palco-brilho-2))]">
                  {naTela.cena}
                </p>
                <h3 className="mt-1 font-display text-lg font-bold leading-snug text-white sm:text-xl">
                  {naTela.prompt}
                </h3>
              </div>
              <div>
                <div
                  role="radiogroup"
                  aria-label={naTela.prompt}
                  className="mt-4 space-y-2 md:mt-0 md:space-y-1.5"
                >
                  {naTela.alternatives.map((a) => (
                    <label
                      key={a.indice}
                      className="flex min-h-11 cursor-pointer items-start gap-3 rounded-mf-controle border border-white/15 bg-white/5 p-3 text-sm md:min-h-10 md:p-2.5 leading-5 text-slate-100 hover:border-white/35 has-[:checked]:border-[rgb(var(--palco-brilho))] has-[:checked]:bg-[rgb(var(--palco-brilho)/0.16)] has-[:disabled]:cursor-default"
                    >
                      <input
                        type="radio"
                        name={`pergunta-${naTela.id}`}
                        value={a.indice}
                        checked={escolha === a.indice}
                        disabled={enviando}
                        onChange={() => setEscolha(a.indice)}
                        className="mt-0.5"
                      />
                      <span>{a.text}</span>
                    </label>
                  ))}
                </div>
                {erroNaTela}
                <button
                  type="button"
                  className={botaoDoPalco}
                  disabled={escolha === null || enviando}
                  onClick={() => void confirmar()}
                  data-testid="confirmar-resposta"
                >
                  {enviando ? "Enviando..." : "Confirmar resposta"}
                </button>
              </div>
            </div>
          </>
        );
  }

  return (
    <div
      ref={modulo}
      className={telaCheia.planoB ? "palco-tela-cheia bg-[#020617]" : "bg-[#020617]"}
    >
      <Palco
        pacote={idDoPacote}
        estado={estado}
        plano={aberto && !terminou ? planoDa(indiceNaTela) : undefined}
        tremor={tremor}
        transicao={transicao}
        hud={{ titulo: cenario.title }}
        telaCheia={telaCheia}
      >
        {tela}
      </Palco>
    </div>
  );
}
