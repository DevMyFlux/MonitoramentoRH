// Enquanto a senha é provisória, a conta só consegue entrar, saber quem é, sair e criar a senha
// própria. Todo o resto da API responde 403 ANTES de a rota rodar (não é só a tela que esconde).
// O banco decide a cada requisição, então uma redefinição vale na hora, mesmo com a pessoa logada.
import { moduloDaRotaApi } from "@my-flux/shared";
import type { FastifyInstance } from "fastify";
import { HttpError } from "../../lib/http-error.js";
import type { UserRepository } from "../users/user-repository.js";
import { verifyAccessToken } from "./token-service.js";

const LIBERADAS = new Set([
  "/health",
  "/auth/login",
  "/auth/refresh",
  "/auth/logout",
  "/auth/me",
  "/auth/trocar-senha",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/accept-invitation"
]);

export function registrarTravaDaSenhaProvisoria(
  app: FastifyInstance,
  users: Pick<UserRepository, "findById">,
  apiPrefix: string
): void {
  app.addHook("onRequest", async (request) => {
    const caminho = request.url.split("?")[0] ?? "";
    if (!caminho.startsWith(`${apiPrefix}/`)) return;
    const rota = caminho.slice(apiPrefix.length);
    // Módulo oculto não existe para ninguém: segue para o 404, como numa rota inventada.
    if (LIBERADAS.has(rota) || moduloDaRotaApi(rota)?.status === "hidden") return;
    const autorizacao = request.headers.authorization;
    if (!autorizacao?.startsWith("Bearer ")) return;
    // Sem token válido a trava não responde: a própria rota devolve 401.
    const token = verifyAccessToken(autorizacao.slice("Bearer ".length));
    if (!token) return;
    const usuario = await users.findById(token.sub);
    if (usuario?.senhaProvisoria)
      throw new HttpError(
        403,
        "SENHA_PROVISORIA",
        "Crie a sua senha pessoal para continuar usando o sistema."
      );
  });
}
