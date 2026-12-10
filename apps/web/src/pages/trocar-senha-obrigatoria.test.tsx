// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TrocarSenhaObrigatoria } from "./trocar-senha-obrigatoria";

const request = vi.fn();
const saveSession = vi.fn();
vi.mock("../features/my-flux/client", () => ({
  ApiError: class extends Error {
    code?: string;
  },
  request: (...a: unknown[]) => request(...a),
  saveSession: (...a: unknown[]) => saveSession(...a)
}));

const preencher = (rotulo: string, valor: string) =>
  fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } });
const salvar = () => fireEvent.click(screen.getByRole("button", { name: "Salvar e continuar" }));

describe("troca obrigatória de senha", () => {
  const aoConcluir = vi.fn();
  beforeEach(() => {
    request.mockReset().mockResolvedValue({ accessToken: "a", refreshToken: "r" });
    render(
      <TrocarSenhaObrigatoria email="p@teste.local" aoConcluir={aoConcluir} aoSair={vi.fn()} />
    );
  });
  afterEach(cleanup);

  it("não envia senha fraca, igual à provisória nem confirmação diferente", () => {
    preencher("Senha provisória", "Abcd-2345-Efgh");
    preencher("Nova senha", "fraca");
    preencher("Confirme a nova senha", "fraca");
    salvar();
    expect(screen.getByText("A nova senha ainda não atende a todos os requisitos.")).toBeTruthy();
    preencher("Nova senha", "Abcd-2345-Efgh");
    preencher("Confirme a nova senha", "Abcd-2345-Efgh");
    salvar();
    expect(screen.getByText("A nova senha precisa ser diferente da provisória.")).toBeTruthy();
    preencher("Nova senha", "Minha-senha-propria-7");
    salvar();
    expect(screen.getByText("As duas senhas não são iguais.")).toBeTruthy();
    expect(request).not.toHaveBeenCalled();
  });

  it("envia, guarda a sessão nova e libera o sistema", async () => {
    preencher("Senha provisória", "Abcd-2345-Efgh");
    preencher("Nova senha", "Minha-senha-propria-7");
    preencher("Confirme a nova senha", "Minha-senha-propria-7");
    salvar();
    await waitFor(() => expect(aoConcluir).toHaveBeenCalled());
    expect(request).toHaveBeenCalledWith("/auth/trocar-senha", "POST", {
      senhaAtual: "Abcd-2345-Efgh",
      novaSenha: "Minha-senha-propria-7"
    });
    expect(saveSession).toHaveBeenCalledWith("a", "r");
  });
});
