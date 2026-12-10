// O e-mail que leva a senha provisória. Nunca derruba o cadastro: se não sair, quem cadastrou vê a
// senha na tela e entrega por outro meio.
import { configDeEmail, enviarPorSmtp } from "./enviar-email.js";

export type Entrega = { emailEnviado: true } | { emailEnviado: false; senhaProvisoria: string };

export async function entregarSenhaProvisoria(
  dados: { nome: string; email: string; senha: string; motivo: "conta-nova" | "redefinicao" },
  log: { warn: (obj: object, msg: string) => void },
  env: NodeJS.ProcessEnv = process.env
): Promise<Entrega> {
  const naTela: Entrega = { emailEnviado: false, senhaProvisoria: dados.senha };
  const config = configDeEmail(env);
  if (!config) return naTela;
  const endereco = env.APP_URL?.trim() || env.WEB_ORIGIN?.trim();
  const texto = [
    `Olá, ${dados.nome}.`,
    "",
    dados.motivo === "conta-nova"
      ? "Sua conta no MY FLUX foi criada."
      : "Sua senha do MY FLUX foi redefinida.",
    "",
    `E-mail de acesso: ${dados.email}`,
    `Senha provisória: ${dados.senha}`,
    ...(endereco ? [`Endereço: ${endereco}`] : []),
    "",
    "No primeiro acesso o sistema vai pedir que você crie a sua própria senha. A senha provisória deixa de valer depois disso.",
    "Se você não esperava este e-mail, avise o administrador do sistema."
  ].join("\n");
  try {
    await enviarPorSmtp(config, {
      para: dados.email,
      assunto:
        dados.motivo === "conta-nova"
          ? "Seu acesso ao MY FLUX"
          : "Sua nova senha provisória do MY FLUX",
      texto
    });
    return { emailEnviado: true };
  } catch (erro) {
    log.warn(
      { motivo: erro instanceof Error ? erro.message : "desconhecido" },
      "Não foi possível enviar o e-mail com a senha provisória."
    );
    return naTela;
  }
}
