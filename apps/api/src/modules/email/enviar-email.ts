// Envio de e-mail por SMTP, sem dependência externa. Configuração pelo ambiente:
//   SMTP_HOST, SMTP_PORT (587 com STARTTLS, padrão; 465 com TLS direto), SMTP_USER, SMTP_PASS,
//   EMAIL_REMETENTE (se vazio, usa SMTP_USER).
// Sem SMTP_HOST o envio fica desligado e quem chamou mostra a informação na tela.
// A conexão é sempre cifrada; só um servidor na própria máquina (testes) pode ficar sem TLS.
import { connect as conectarTcp, type Socket } from "node:net";
import { connect as conectarTls } from "node:tls";

export type Mensagem = { para: string; assunto: string; texto: string };

export type ConfigDeEmail = {
  host: string;
  porta: number;
  usuario: string;
  senha: string;
  remetente: string;
};

export function configDeEmail(env: NodeJS.ProcessEnv = process.env): ConfigDeEmail | null {
  const host = env.SMTP_HOST?.trim();
  const usuario = env.SMTP_USER?.trim() ?? "";
  const remetente = env.EMAIL_REMETENTE?.trim() || usuario;
  if (!host || !remetente) return null;
  return {
    host,
    porta: Number(env.SMTP_PORT) || 587,
    usuario,
    senha: env.SMTP_PASS ?? "",
    remetente
  };
}

const PRAZO_MS = 10_000;
const ehLocal = (host: string) => host === "127.0.0.1" || host === "localhost";

/** Um endereço nunca pode trazer quebra de linha nem <>: seria um comando SMTP a mais. */
function endereco(valor: string): string {
  if (!/^[^\s<>@]+@[^\s<>@]+$/.test(valor)) throw new Error("Endereço de e-mail inválido.");
  return valor;
}

const base64 = (texto: string) => Buffer.from(texto, "utf8").toString("base64");

export function montarMensagem(remetente: string, { para, assunto, texto }: Mensagem): string {
  const corpo = base64(texto).replace(/.{76}/g, "$&\r\n");
  return [
    `From: MY FLUX <${endereco(remetente)}>`,
    `To: <${endereco(para)}>`,
    `Subject: =?UTF-8?B?${base64(assunto)}?=`,
    `Date: ${new Date().toUTCString()}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    corpo
  ].join("\r\n");
}

/** Lê respostas do servidor, uma por comando (as de várias linhas terminam em "250 "). */
function leitor(socket: Socket) {
  let acumulado = "";
  let aguardando: { ok: (r: string) => void; falha: (e: Error) => void } | null = null;
  const entregar = () => {
    const fim = /^\d{3} [^\n]*\n/m.exec(acumulado);
    if (!fim || !aguardando) return;
    const resposta = acumulado.slice(0, fim.index + fim[0].length);
    acumulado = acumulado.slice(resposta.length);
    const { ok } = aguardando;
    aguardando = null;
    ok(resposta);
  };
  const falhar = (erro: Error) => {
    aguardando?.falha(erro);
    aguardando = null;
  };
  socket.on("data", (dados) => {
    acumulado += dados.toString("utf8");
    entregar();
  });
  socket.on("error", falhar);
  socket.on("close", () => falhar(new Error("O servidor de e-mail fechou a conexão.")));
  socket.setTimeout(PRAZO_MS, () =>
    socket.destroy(new Error("Tempo esgotado no envio de e-mail."))
  );

  return async (comando: string | null, esperado: number): Promise<string> => {
    const resposta = await new Promise<string>((ok, falha) => {
      aguardando = { ok, falha };
      if (comando !== null) socket.write(`${comando}\r\n`);
      entregar();
    });
    const codigo = Number(/^(\d{3}) /m.exec(resposta)?.[1]);
    // A mensagem de erro leva só o código: o comando pode conter a senha.
    if (codigo !== esperado) throw new Error(`O servidor de e-mail recusou o envio (${codigo}).`);
    return resposta;
  };
}

const aoConectar = (socket: Socket, evento: "connect" | "secureConnect") =>
  new Promise<void>((ok, falha) => {
    socket.setTimeout(PRAZO_MS, () =>
      socket.destroy(new Error("Servidor de e-mail não respondeu."))
    );
    socket.once(evento, () => ok());
    socket.once("error", falha);
  });

export async function enviarPorSmtp(config: ConfigDeEmail, mensagem: Mensagem): Promise<void> {
  const conteudo = montarMensagem(config.remetente, mensagem);
  const direto = config.porta === 465;
  let socket: Socket = direto
    ? conectarTls({ host: config.host, port: config.porta, servername: config.host })
    : conectarTcp({ host: config.host, port: config.porta });
  try {
    await aoConectar(socket, direto ? "secureConnect" : "connect");
    let falar = leitor(socket);
    await falar(null, 220);
    let capacidades = await falar("EHLO myflux", 250);
    if (!direto) {
      if (/STARTTLS/i.test(capacidades)) {
        await falar("STARTTLS", 220);
        socket.removeAllListeners("data");
        socket = conectarTls({ socket, servername: config.host });
        await aoConectar(socket, "secureConnect");
        falar = leitor(socket);
        capacidades = await falar("EHLO myflux", 250);
      } else if (!ehLocal(config.host)) {
        throw new Error("O servidor de e-mail não oferece conexão cifrada.");
      }
    }
    if (config.usuario)
      await falar(`AUTH PLAIN ${base64(`\u0000${config.usuario}\u0000${config.senha}`)}`, 235);
    await falar(`MAIL FROM:<${endereco(config.remetente)}>`, 250);
    await falar(`RCPT TO:<${endereco(mensagem.para)}>`, 250);
    await falar("DATA", 354);
    // O corpo vai em base64, então nenhuma linha começa com "." por acidente.
    await falar(`${conteudo}\r\n.`, 250);
    socket.write("QUIT\r\n");
  } finally {
    socket.end();
  }
}
