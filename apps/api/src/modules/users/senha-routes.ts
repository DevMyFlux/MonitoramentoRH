// Senhas e exclusão de contas.
//
//   POST   /auth/trocar-senha        { senhaAtual, novaSenha }  a própria pessoa (obrigatório quando
//                                    a senha é provisória)
//   POST   /users/:id/redefinir-senha   só DEV: gera nova senha provisória
//   DELETE /users/:id                   só DEV: exclui a conta
//
// "Excluir" não apaga a linha: auditoria e resultados de testes apontam para ela. A conta some da
// lista, nunca mais entra, e o e-mail fica livre para um novo cadastro.
import type { AuthenticatedUser } from "@my-flux/types";
import { idParamsSchema, trocarSenhaRequestSchema } from "@my-flux/validation";
import { Prisma, type PrismaClient } from "@prisma/client";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { HttpError } from "../../lib/http-error.js";
import { authenticateRequest } from "../auth/auth-routes.js";
import { gerarSenhaProvisoria, hashPassword, verifyPassword } from "../auth/password-service.js";
import { createAccessToken, createOpaqueToken } from "../auth/token-service.js";
import { entregarSenhaProvisoria } from "../email/senha-provisoria.js";
import type { UserRepository } from "./user-repository.js";

const NAO_ENCONTRADO = () => new HttpError(404, "USER_NOT_FOUND", "Usuário não encontrado.");

const erroNoCampo = (campo: string, codigo: string, mensagem: string) =>
  new HttpError(400, codigo, mensagem, { issues: [{ path: [campo], message: mensagem }] });

export async function registrarRotasDeSenha(
  app: FastifyInstance,
  users: UserRepository,
  db: PrismaClient
): Promise<void> {
  /** Redefinir e excluir são exclusivos do DEV, e nunca sobre a própria conta. */
  async function somenteDevSobreOutro(
    request: FastifyRequest
  ): Promise<{ dev: AuthenticatedUser; id: string }> {
    const dev = await authenticateRequest(request, users);
    if (dev.role !== "DEV")
      throw new HttpError(403, "FORBIDDEN", "Somente a conta de desenvolvedor pode fazer isso.");
    const { id } = idParamsSchema.parse(request.params);
    if (id === dev.id)
      throw new HttpError(409, "PROPRIA_CONTA", "Esta ação não vale para a sua própria conta.");
    return { dev, id };
  }

  const encerrarSessoes = (tx: Prisma.TransactionClient, userId: string) =>
    tx.refreshSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date(), status: "ARCHIVED" }
    });

  app.post("/auth/trocar-senha", async (request) => {
    const user = await authenticateRequest(request, users);
    const { senhaAtual, novaSenha } = trocarSenhaRequestSchema.parse(request.body);
    const conta = await users.findByEmail(user.email);
    if (!conta || !verifyPassword(senhaAtual, conta.passwordHash))
      // 400 e não 401: a sessão continua válida, o que está errado é o que foi digitado.
      throw erroNoCampo("senhaAtual", "SENHA_ATUAL_INCORRETA", "A senha atual não confere.");
    if (verifyPassword(novaSenha, conta.passwordHash))
      throw erroNoCampo(
        "novaSenha",
        "SENHA_REPETIDA",
        "A nova senha precisa ser diferente da atual."
      );
    const passwordHash = hashPassword(novaSenha);
    await db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          passwordHash,
          senhaProvisoria: false,
          senhaAlteradaEm: new Date(),
          updatedBy: user.id
        }
      });
      // Quem entrou com a senha antiga, em outro aparelho, precisa entrar de novo.
      await encerrarSessoes(tx, user.id);
      await tx.auditLog.create({
        data: {
          userId: user.id,
          userRole: user.role,
          action: "UPDATE",
          entity: "User",
          entityId: user.id,
          after: { senha: "alterada pela própria pessoa" },
          origin: "api"
        }
      });
    });
    const atualizado = await users.findById(user.id);
    if (!atualizado) throw NAO_ENCONTRADO();
    const refreshToken = createOpaqueToken();
    await users.createRefreshSession(user.id, refreshToken);
    return {
      data: { accessToken: createAccessToken(atualizado), refreshToken, user: atualizado }
    };
  });

  app.post("/users/:id/redefinir-senha", async (request) => {
    const { dev, id } = await somenteDevSobreOutro(request);
    const alvo = await db.user.findUnique({
      where: { id },
      select: { name: true, email: true, archivedAt: true }
    });
    if (!alvo || alvo.archivedAt) throw NAO_ENCONTRADO();
    const senha = gerarSenhaProvisoria();
    const passwordHash = hashPassword(senha);
    await db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: { passwordHash, senhaProvisoria: true, updatedBy: dev.id }
      });
      await encerrarSessoes(tx, id);
      await tx.passwordResetToken.updateMany({
        where: { userId: id, usedAt: null },
        data: { usedAt: new Date(), status: "ARCHIVED" }
      });
      await tx.auditLog.create({
        data: {
          userId: dev.id,
          userRole: dev.role,
          action: "UPDATE",
          entity: "User",
          entityId: id,
          after: { senha: "redefinida pelo desenvolvedor" },
          origin: "api"
        }
      });
    });
    return {
      data: await entregarSenhaProvisoria(
        { nome: alvo.name, email: alvo.email, senha, motivo: "redefinicao" },
        request.log
      )
    };
  });

  app.delete("/users/:id", async (request) => {
    const { dev, id } = await somenteDevSobreOutro(request);
    await db.$transaction(
      async (tx) => {
        const alvo = await tx.user.findUnique({
          where: { id },
          select: {
            email: true,
            isActive: true,
            archivedAt: true,
            role: { select: { name: true } },
            labParticipante: {
              select: {
                id: true,
                _count: {
                  select: {
                    sessoes: true,
                    termos: true,
                    perfilSkills: true,
                    tentativasDeTreino: true
                  }
                }
              }
            }
          }
        });
        if (!alvo || alvo.archivedAt) throw NAO_ENCONTRADO();
        if (
          alvo.role.name === "DEV" &&
          alvo.isActive &&
          (await tx.user.count({ where: { isActive: true, role: { name: "DEV" } } })) <= 1
        )
          throw new HttpError(409, "LAST_DEV", "O último DEV ativo deve ser preservado.");

        const participante = alvo.labParticipante;
        if (participante) {
          const semHistorico = Object.values(participante._count).every((n) => n === 0);
          if (semHistorico) {
            // Sem nada registrado, o vínculo sai e o colaborador pode receber uma conta nova.
            await tx.labTurmaParticipante.deleteMany({
              where: { participanteId: participante.id }
            });
            await tx.labParticipante.delete({ where: { id: participante.id } });
          } else
            await tx.labParticipante.update({
              where: { id: participante.id },
              data: { ativo: false }
            });
        }
        await tx.labPermissaoUsuario.deleteMany({ where: { userId: id } });
        await encerrarSessoes(tx, id);
        await tx.user.update({
          where: { id },
          data: {
            email: `excluido+${id}@excluido.invalid`,
            passwordHash: "excluida",
            isActive: false,
            status: "ARCHIVED",
            archivedAt: new Date(),
            updatedBy: dev.id
          }
        });
        await tx.auditLog.create({
          data: {
            userId: dev.id,
            userRole: dev.role,
            action: "ARCHIVE",
            entity: "User",
            entityId: id,
            before: { email: alvo.email, perfil: alvo.role.name },
            after: { excluido: true },
            origin: "api"
          }
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
    return { data: { id } };
  });
}
