// Leadership Lab — um cenário do FORMATO 2 no teste por cenários: um cartão neutro (sem cena animada).
// Abertura (título, tema, introdução e a descrição visual como legenda), 5 perguntas de 3 alternativas
// e, entre uma e outra, a PONTE (o texto que o servidor liga à resposta anterior). Depois de responder,
// aparece só a reação da alternativa escolhida. O gabarito nunca chega aqui antes da resposta.
//
// Acessibilidade: as alternativas são um grupo de opções (radio) navegável por teclado; a reação e a
// ponte ficam numa região `aria-live`; a reação diz "Aderente" ou "Não aderente" em texto (não só cor).
import type { LabCenarioDoTesteV2, LabRespostaDeCenario } from "@my-flux/shared";
import { ArrowRight, Check, X } from "lucide-react";
import { useState } from "react";
import { descreverErro } from "../erros";
import { Button, MensagemDeErro } from "../ui";
import { Cartao } from "./cartao";

type Reacao = { tone: "good" | "warn" | "bad"; title: string; text: string };
type RespostaDaTentativa = { perguntaId: string; alternativa: number; reacao: Reacao };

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
  const [respondidas, setRespondidas] = useState(tentativa.respostas.length);
  // Retomar: quem já respondeu algo não vê a abertura de novo.
  const [aberto, setAberto] = useState(tentativa.respostas.length > 0);
  const [pontes, setPontes] = useState<Record<string, string | null>>(() =>
    Object.fromEntries(cenario.questions.map((q) => [q.id, q.ponte]))
  );
  const [escolha, setEscolha] = useState<number | null>(null);
  /** A reação da pergunta que acabou de ser respondida (some ao passar para a próxima). */
  const [revelada, setRevelada] = useState<Reacao | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<ReturnType<typeof descreverErro> | null>(null);

  const pergunta = cenario.questions[respondidas];
  const terminou = respondidas >= total && revelada === null;

  async function confirmar() {
    if (!pergunta || escolha === null) return;
    setErro(null);
    setEnviando(true);
    try {
      const r = await aoResponder(tentativa.id, pergunta.id, escolha);
      setRevelada(r.reacao);
      const seguinte = cenario.questions[respondidas + 1];
      if (seguinte) setPontes((p) => ({ ...p, [seguinte.id]: r.ponteDaProxima ?? null }));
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
    <MensagemDeErro className="mt-4" titulo={erro.titulo}>
      <p className="mt-1">{erro.descricao}</p>
    </MensagemDeErro>
  ) : null;

  if (!aberto)
    return (
      <Cartao className="mx-auto max-w-3xl" titulo={cenario.title}>
        <p className="text-lab-legenda text-lab-tinta-2">{eyebrow}</p>
        <p className="mt-2 text-lab-pequeno font-semibold text-lab-tinta-2">{cenario.tema}</p>
        <p className="mt-3 text-lab-corpo leading-7 text-lab-tinta">{cenario.intro}</p>
        <p
          aria-label="Descrição da cena"
          className="mt-3 text-lab-pequeno italic leading-6 text-lab-tinta-2"
        >
          {cenario.visual}
        </p>
        {cenario.exemplo ? (
          <p className="mt-3 text-lab-legenda text-lab-tinta-2">
            Texto de exemplo, ainda em validação pelas áreas responsáveis.
          </p>
        ) : null}
        <Button className="mt-5" onClick={() => setAberto(true)} data-testid="comecar-cenario">
          Começar o cenário
        </Button>
      </Cartao>
    );

  // Cenário respondido por inteiro (ou retomado nesse ponto): só falta concluir.
  if (terminou)
    return (
      <Cartao className="mx-auto max-w-3xl" titulo={cenario.title}>
        <p className="text-lab-corpo leading-7 text-lab-tinta">
          Você respondeu as {total} perguntas deste cenário.
        </p>
        {erroNaTela}
        <Button
          className="mt-5"
          disabled={enviando}
          onClick={() => void concluir()}
          data-testid="concluir-cenario"
        >
          {enviando ? "Concluindo..." : "Concluir o cenário"}
        </Button>
      </Cartao>
    );

  // A pergunta que está na tela: a que acaba de ser respondida (com a reação) ou a próxima.
  const indiceNaTela = revelada ? respondidas - 1 : respondidas;
  const naTela = cenario.questions[indiceNaTela];
  if (!naTela) return null;
  const ponte = pontes[naTela.id] ?? null;

  return (
    <Cartao className="mx-auto max-w-3xl" titulo={cenario.title}>
      <p className="text-lab-legenda text-lab-tinta-2">
        {eyebrow} · Pergunta {indiceNaTela + 1} de {total}
      </p>
      {ponte ? (
        <p
          role="note"
          data-testid="ponte"
          className="mt-3 rounded-lab-md border border-lab-borda bg-lab-info-suave p-3 text-lab-pequeno italic leading-6 text-lab-info-texto"
        >
          {ponte}
        </p>
      ) : null}
      <p className="mt-3 text-lab-pequeno font-semibold text-lab-tinta-2">{naTela.cena}</p>
      <h3 className="mt-1 text-lab-h3 text-lab-tinta">{naTela.prompt}</h3>

      <div role="radiogroup" aria-label={naTela.prompt} className="mt-4 space-y-2">
        {naTela.alternatives.map((a) => (
          <label
            key={a.indice}
            className="flex cursor-pointer items-start gap-3 rounded-lab-md border border-lab-borda p-3 text-lab-corpo text-lab-tinta has-[:checked]:border-lab-tinta has-[:disabled]:cursor-default"
          >
            <input
              type="radio"
              name={`pergunta-${naTela.id}`}
              value={a.indice}
              checked={revelada ? false : escolha === a.indice}
              disabled={revelada !== null || enviando}
              onChange={() => setEscolha(a.indice)}
              className="mt-1"
            />
            <span>{a.text}</span>
          </label>
        ))}
      </div>

      <div aria-live="polite" role="status" className="mt-4">
        {revelada ? (
          <p
            data-testid="reacao"
            className={
              revelada.tone === "good"
                ? "flex items-start gap-2 rounded-lab-md bg-lab-sucesso-suave p-3 text-lab-pequeno leading-6 text-lab-sucesso-texto"
                : "flex items-start gap-2 rounded-lab-md bg-lab-perigo-suave p-3 text-lab-pequeno leading-6 text-lab-perigo-texto"
            }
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
        ) : null}
      </div>
      {erroNaTela}

      {revelada ? (
        <Button
          className="mt-5"
          onClick={() => setRevelada(null)}
          data-testid="proxima-pergunta"
          disabled={enviando}
        >
          {respondidas >= total ? "Ver o fechamento" : "Próxima pergunta"}{" "}
          <ArrowRight size={16} aria-hidden="true" />
        </Button>
      ) : (
        <Button
          className="mt-5"
          disabled={escolha === null || enviando}
          onClick={() => void confirmar()}
          data-testid="confirmar-resposta"
        >
          {enviando ? "Enviando..." : "Confirmar resposta"}
        </Button>
      )}
    </Cartao>
  );
}
