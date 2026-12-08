// @vitest-environment jsdom
// O cenário do formato 2 na tela: abertura, 5 perguntas de 3 alternativas, a ponte pela resposta
// anterior, a reação só depois de responder, a retomada e os erros. As respostas do "servidor" vêm
// das mesmas funções puras do pacote compartilhado.
import {
  type LabCenarioDoTesteV2,
  type LabRespostaDeCenario,
  ponteDaProximaV2,
  reacaoV2,
  validarEnvelopeV2,
  visaoDoParticipanteV2
} from "@my-flux/shared";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CenarioFormato2, type PropsDoCenarioFormato2 } from "./cenario-formato2";

afterEach(() => cleanup());

const relatorio = validarEnvelopeV2(
  JSON.parse(
    readFileSync(
      resolve(process.cwd(), "../../docs/cenarios-lab-v2/cenarios_leadership.json"),
      "utf8"
    )
  )
);
if (!relatorio.ok || !relatorio.itens[0]?.ok) throw new Error("fixture inválida");
const bruto = relatorio.itens[0].cenario;

const visao = (escolhas: Record<string, number> = {}) =>
  visaoDoParticipanteV2(bruto, escolhas) as LabCenarioDoTesteV2;

/** O servidor de mentira: a reação e a ponte saem do motor puro, como no servidor de verdade. */
const servidor = () =>
  vi.fn(
    async (_t: string, perguntaId: string, alternativa: number): Promise<LabRespostaDeCenario> => ({
      perguntaId,
      alternativa,
      reacao: reacaoV2(bruto, perguntaId, alternativa),
      respondidas: Number(perguntaId.slice(1)),
      ponteDaProxima: ponteDaProximaV2(bruto, perguntaId, alternativa)
    })
  );

function montar(extra: Partial<PropsDoCenarioFormato2> = {}) {
  const aoResponder = extra.aoResponder ?? servidor();
  const aoFinalizar = extra.aoFinalizar ?? vi.fn(async () => undefined);
  render(
    <MemoryRouter>
      <CenarioFormato2
        cenario={visao()}
        tentativa={{ id: "t1", respostas: [] }}
        eyebrow="Teste do Leadership Lab · cenário 1 de 3"
        aoResponder={aoResponder}
        aoFinalizar={aoFinalizar}
        {...extra}
      />
    </MemoryRouter>
  );
  return { aoResponder: vi.mocked(aoResponder), aoFinalizar: vi.mocked(aoFinalizar) };
}

const escolher = async (indice: number) => {
  const opcoes = screen.getAllByRole("radio");
  await userEvent.click(opcoes[indice]!);
};
const confirmar = () => userEvent.click(screen.getByTestId("confirmar-resposta"));

describe("o cenário do formato 2", () => {
  it("abre pela apresentação (título, tema, introdução e a legenda da cena) e só então mostra a pergunta", async () => {
    montar();
    expect(screen.getByRole("heading", { name: bruto.title })).toBeTruthy();
    expect(screen.getByText(bruto.tema)).toBeTruthy();
    expect(screen.getByText(bruto.intro)).toBeTruthy();
    expect(screen.getByLabelText("Descrição da cena").textContent).toBe(bruto.visual);
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
    await userEvent.click(screen.getByTestId("comecar-cenario"));
    expect(screen.getByRole("heading", { name: bruto.questions[0]!.pergunta })).toBeTruthy();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    expect(screen.queryByTestId("ponte")).toBeNull(); // a 1ª pergunta não tem ponte
  });

  it("o botão só habilita com uma alternativa escolhida; responder mostra só a reação dela", async () => {
    const { aoResponder } = montar();
    await userEvent.click(screen.getByTestId("comecar-cenario"));
    const botao = screen.getByTestId("confirmar-resposta") as HTMLButtonElement;
    expect(botao.disabled).toBe(true);
    const aderente = bruto.questions[0]!.alternativas.findIndex((a) => a.aderente);
    await escolher(aderente);
    expect(botao.disabled).toBe(false);
    await confirmar();
    expect(aoResponder).toHaveBeenCalledWith("t1", "q1", aderente);
    const reacao = await screen.findByTestId("reacao");
    expect(reacao.textContent).toContain("Aderente.");
    expect(reacao.textContent).toContain(bruto.questions[0]!.alternativas[aderente]!.reacao);
    // Depois de responder, vem o momento da consequência: as alternativas saem (não dá para trocar a
    // resposta) e fica a escolha feita, com a reação.
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
    expect(screen.getByText(/Você escolheu:/)).toBeTruthy();
    // A reação mora numa região que o leitor de tela anuncia.
    expect(screen.getByTestId("reacao").closest('[role="status"]')).toBeTruthy();
  });

  it("uma escolha fora do aderente é dita em texto ('Não aderente'), não só pela cor", async () => {
    montar();
    await userEvent.click(screen.getByTestId("comecar-cenario"));
    const errada = bruto.questions[0]!.alternativas.findIndex((a) => !a.aderente);
    await escolher(errada);
    await confirmar();
    expect((await screen.findByTestId("reacao")).textContent).toContain("Não aderente.");
  });

  it("a história ramifica: a pergunta seguinte chega da resposta com cena e alternativas próprias", async () => {
    const aoResponder = vi.fn(
      async (_t: string, perguntaId: string, alternativa: number): Promise<LabRespostaDeCenario> => ({
        perguntaId,
        alternativa,
        reacao: reacaoV2(bruto, perguntaId, alternativa),
        respondidas: 1,
        ponteDaProxima: "Ponte da história.",
        proximaPergunta: {
          id: "q2",
          cena: "Corredor, o chefe espera.",
          prompt: "Pergunta da variante tensa?",
          ponte: "Ponte da história.",
          alternatives: [
            { indice: 0, text: "Variante A" },
            { indice: 1, text: "Variante B" },
            { indice: 2, text: "Variante C" }
          ]
        }
      })
    );
    montar({ aoResponder });
    await userEvent.click(screen.getByTestId("comecar-cenario"));
    await escolher(0);
    await confirmar();
    await userEvent.click(await screen.findByTestId("proxima-pergunta"));
    expect(screen.getByRole("heading", { name: "Pergunta da variante tensa?" })).toBeTruthy();
    expect(screen.getByText("Corredor, o chefe espera.")).toBeTruthy();
    expect(screen.getByText("Variante B")).toBeTruthy();
    expect(screen.queryByText(bruto.questions[1]!.pergunta)).toBeNull();
  });

  it("a ponte da pergunta seguinte é a ligada à alternativa escolhida; as outras não aparecem", async () => {
    montar();
    await userEvent.click(screen.getByTestId("comecar-cenario"));
    await escolher(1); // B
    await confirmar();
    await userEvent.click(await screen.findByTestId("proxima-pergunta"));
    const ponte = bruto.questions[1]!.ponte!;
    expect(screen.getByTestId("ponte").textContent).toBe(ponte.B);
    expect(screen.queryByText(ponte.A)).toBeNull();
    expect(screen.queryByText(ponte.C)).toBeNull();
    expect(screen.getByRole("heading", { name: bruto.questions[1]!.pergunta })).toBeTruthy();
  });

  it("retoma na primeira pergunta sem resposta, sem repetir a abertura, com a ponte que o servidor mandou", () => {
    const respostas = [
      { perguntaId: "q1", alternativa: 0, reacao: reacaoV2(bruto, "q1", 0) },
      { perguntaId: "q2", alternativa: 2, reacao: reacaoV2(bruto, "q2", 2) }
    ];
    montar({
      cenario: visao({ q1: 0, q2: 2 }),
      tentativa: { id: "t1", respostas }
    });
    expect(screen.queryByTestId("comecar-cenario")).toBeNull();
    expect(screen.getByRole("heading", { name: bruto.questions[2]!.pergunta })).toBeTruthy();
    expect(screen.getByTestId("ponte").textContent).toBe(bruto.questions[2]!.ponte!.C);
    expect(screen.getByText(/Pergunta 3 de 5/)).toBeTruthy();
  });

  it("as 5 respondidas: 'Ver o fechamento' leva a 'Concluir o cenário', que chama o servidor", async () => {
    const { aoFinalizar } = montar();
    await userEvent.click(screen.getByTestId("comecar-cenario"));
    for (let i = 0; i < 5; i++) {
      await escolher(0);
      await confirmar();
      await userEvent.click(await screen.findByTestId("proxima-pergunta"));
    }
    expect(screen.getByText(/Você respondeu as 5 perguntas/)).toBeTruthy();
    await userEvent.click(screen.getByTestId("concluir-cenario"));
    expect(aoFinalizar).toHaveBeenCalledWith("t1");
  });

  it("retomar com as 5 já respondidas vai direto ao fechamento", () => {
    const respostas = bruto.questions.map((_, i) => ({
      perguntaId: `q${i + 1}`,
      alternativa: 0,
      reacao: reacaoV2(bruto, `q${i + 1}`, 0)
    }));
    montar({ tentativa: { id: "t1", respostas } });
    expect(screen.getByTestId("concluir-cenario")).toBeTruthy();
  });

  it("falha ao responder: mostra o erro, não avança e deixa tentar de novo", async () => {
    const aoResponder = vi
      .fn<PropsDoCenarioFormato2["aoResponder"]>()
      .mockRejectedValueOnce(new Error("rede"))
      .mockImplementation(servidor());
    montar({ aoResponder });
    await userEvent.click(screen.getByTestId("comecar-cenario"));
    await escolher(0);
    await confirmar();
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.queryByTestId("reacao")).toBeNull();
    expect(screen.getByRole("heading", { name: bruto.questions[0]!.pergunta })).toBeTruthy();
    await confirmar();
    expect(await screen.findByTestId("reacao")).toBeTruthy();
  });

  it("falha ao concluir: mostra o erro e o botão volta a funcionar", async () => {
    const aoFinalizar = vi
      .fn<PropsDoCenarioFormato2["aoFinalizar"]>()
      .mockRejectedValueOnce(new Error("rede"))
      .mockResolvedValue(undefined);
    const respostas = bruto.questions.map((_, i) => ({
      perguntaId: `q${i + 1}`,
      alternativa: 0,
      reacao: reacaoV2(bruto, `q${i + 1}`, 0)
    }));
    montar({ tentativa: { id: "t1", respostas }, aoFinalizar });
    await userEvent.click(screen.getByTestId("concluir-cenario"));
    expect(await screen.findByRole("alert")).toBeTruthy();
    const botao = screen.getByTestId("concluir-cenario") as HTMLButtonElement;
    expect(botao.disabled).toBe(false);
    await userEvent.click(botao);
    expect(aoFinalizar).toHaveBeenCalledTimes(2);
  });
});
