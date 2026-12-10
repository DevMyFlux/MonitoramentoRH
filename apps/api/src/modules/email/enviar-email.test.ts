// O envio por SMTP contra um servidor de mentira, na própria máquina.
import { createServer, type Server } from "node:net";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { montarMensagem } from "./enviar-email.js";
import { entregarSenhaProvisoria } from "./senha-provisoria.js";

let servidor: Server | null = null;
afterEach(() => void servidor?.close());

async function servidorDeMentira(recusarLogin = false) {
  const recebido: string[] = [];
  servidor = createServer((socket) => {
    let emDados = false;
    let resto = "";
    socket.write("220 oi\r\n");
    socket.on("data", (d) => {
      resto += d.toString("utf8");
      let fim: number;
      while ((fim = resto.indexOf("\r\n")) >= 0) {
        const linha = resto.slice(0, fim);
        resto = resto.slice(fim + 2);
        recebido.push(linha);
        if (emDados) {
          if (linha === ".") {
            emDados = false;
            socket.write("250 aceito\r\n");
          }
        } else if (linha.startsWith("EHLO")) socket.write("250-oi\r\n250 AUTH PLAIN\r\n");
        else if (linha.startsWith("AUTH"))
          socket.write(recusarLogin ? "535 nao\r\n" : "235 ok\r\n");
        else if (linha === "DATA") {
          emDados = true;
          socket.write("354 manda\r\n");
        } else if (linha === "QUIT") socket.end("221 tchau\r\n");
        else socket.write("250 ok\r\n");
      }
    });
  });
  await new Promise<void>((ok) => servidor!.listen(0, "127.0.0.1", ok));
  const env = {
    SMTP_HOST: "127.0.0.1",
    SMTP_PORT: String((servidor!.address() as AddressInfo).port),
    SMTP_USER: "sistema@teste.local",
    SMTP_PASS: "segredo",
    APP_URL: "https://sistema.teste.local"
  };
  return { env, recebido };
}

const dados = {
  nome: "Pessoa",
  email: "pessoa@teste.local",
  senha: "Abcd-2345-Efgh",
  motivo: "conta-nova" as const
};
const log = { warn: () => {} };

describe("e-mail da senha provisória", () => {
  it("envia para o endereço do cadastro, com a senha e o endereço do sistema", async () => {
    const { env, recebido } = await servidorDeMentira();
    expect(await entregarSenhaProvisoria(dados, log, env)).toEqual({ emailEnviado: true });
    expect(recebido).toContain("RCPT TO:<pessoa@teste.local>");
    const inicio = recebido.indexOf("Content-Transfer-Encoding: base64") + 2;
    const corpo = Buffer.from(
      recebido.slice(inicio, recebido.indexOf(".", inicio)).join(""),
      "base64"
    ).toString("utf8");
    expect(corpo).toContain("Senha provisória: Abcd-2345-Efgh");
    expect(corpo).toContain("https://sistema.teste.local");
  });

  it("sem configuração, ou com o servidor recusando, devolve a senha para mostrar na tela", async () => {
    const naTela = { emailEnviado: false, senhaProvisoria: dados.senha };
    expect(await entregarSenhaProvisoria(dados, log, {})).toEqual(naTela);
    const { env } = await servidorDeMentira(true);
    expect(await entregarSenhaProvisoria(dados, log, env)).toEqual(naTela);
  });

  it("recusa endereço com quebra de linha (seria um cabeçalho a mais)", () => {
    expect(() =>
      montarMensagem("a@teste.local", {
        para: "b@teste.local\r\nBcc: c@teste.local",
        assunto: "x",
        texto: "y"
      })
    ).toThrow();
  });
});
