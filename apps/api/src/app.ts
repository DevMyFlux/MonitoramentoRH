import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { registrarModulosOcultos } from "./_hidden/registrar.js";
import { registerWorkspaceRoutes } from "./modules/operations/workspace-routes.js";
import cors from "@fastify/cors";
import fastifyStatic from "@fastify/static";
import { apiPrefix } from "@my-flux/config";
import type { ApiErrorShape, HealthStatus } from "@my-flux/types";
import { healthStatusSchema } from "@my-flux/validation";
import Fastify, { type FastifyInstance } from "fastify";
import { ZodError } from "zod";
import { HttpError } from "./lib/http-error.js";
import { prisma } from "./lib/prisma.js";
import { AptitudeRepository } from "./modules/aptitude/aptitude-repository.js";
import { registerAptitudeRoutes } from "./modules/aptitude/aptitude-routes.js";
import { AuditRepository } from "./modules/audit/audit-repository.js";
import { registerAuditRoutes } from "./modules/audit/audit-routes.js";
import { registerAuthRoutes } from "./modules/auth/auth-routes.js";
import { registerBettingRoutes } from "./modules/betting/odds-routes.js";
import { CalendarRepository } from "./modules/calendar/calendar-repository.js";
import { registerCalendarRoutes } from "./modules/calendar/calendar-routes.js";
import { DashboardRepository } from "./modules/dashboard/dashboard-repository.js";
import { registerDashboardRoutes } from "./modules/dashboard/dashboard-routes.js";
import { EmployeeRepository } from "./modules/employees/employee-repository.js";
import { registerEmployeeRoutes } from "./modules/employees/employee-routes.js";
import { EvaluationRepository } from "./modules/evaluations/evaluation-repository.js";
import { registerEvaluationRoutes } from "./modules/evaluations/evaluation-routes.js";
import { ImportRepository } from "./modules/imports/import-repository.js";
import { registerImportRoutes } from "./modules/imports/import-routes.js";
import { OperationalRepository } from "./modules/operations/operational-repository.js";
import { registerOperationalRoutes } from "./modules/operations/operational-routes.js";
import { ReportRepository } from "./modules/reports/report-repository.js";
import { registerReportRoutes } from "./modules/reports/report-routes.js";
import { ScheduleRepository } from "./modules/scheduling/schedule-repository.js";
import { registerScheduleRoutes } from "./modules/scheduling/schedule-routes.js";
import { registerEmployeeScheduleRoutes } from "./modules/scheduling/employee-schedule-routes.js";
import { UserRepository } from "./modules/users/user-repository.js";
import { registrarRotasDoSuporte } from "./modules/suporte/suporte-routes.js";
import {
  prepararAcessoTotalDoDev,
  prepararDemonstracao
} from "./modules/leadership-lab/demonstracao/preparar.js";
import {
  criarMotorDoLab,
  type InjecaoDoLab,
  usaModoDemonstracao
} from "./modules/leadership-lab/lab-modulo.js";
import { registrarRotasDoLab } from "./modules/leadership-lab/lab-routes.js";
import { registrarTravaDoComum } from "./modules/identity/comum-guard.js";
import { registrarRotasDeCadastroDaConta } from "./modules/users/user-account-routes.js";
import { registrarRotasDeSenha } from "./modules/users/senha-routes.js";
import { registrarTravaDaSenhaProvisoria } from "./modules/auth/senha-provisoria-guard.js";
import { ConfiguracaoDosTreinamentos } from "./modules/treinamentos/treinamentos-configuracao.js";
import { registrarRotasDosTreinamentos } from "./modules/treinamentos/treinamentos-routes.js";
import {
  type ConfigDosTreinamentos,
  configDoAmbiente as configDosTreinamentos,
  ServicoDeTreinamentos
} from "./modules/treinamentos/treinamentos-servico.js";

const version = "0.0.0";

function getErrorStatusCode(error: unknown): number {
  if (typeof error === "object" && error !== null && "statusCode" in error) {
    const statusCode = (error as { statusCode?: unknown }).statusCode;

    if (typeof statusCode === "number") {
      return statusCode;
    }
  }

  return 500;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "Requisicao invalida.";
}

// `lab` só existe para testes: injeta a IA e a configuração do Leadership Lab no lugar da leitura
// do ambiente. Em produção, buildApp() é chamado sem argumentos.
// `treinamentos` também só existe para testes (configuração e relógio no lugar do ambiente).
export async function buildApp(
  opcoes: {
    lab?: InjecaoDoLab;
    treinamentos?: {
      config?: ConfigDosTreinamentos;
      agora?: () => Date;
      abertoParaComum?: boolean;
    };
  } = {}
): Promise<FastifyInstance> {
  const app = Fastify({
    logger: { redact: ["req.headers.authorization", "req.headers.cookie"] }
  });

  await app.register(cors, {
    origin: process.env.WEB_ORIGIN ?? "http://localhost:5175",
    methods: ["GET", "HEAD", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    // Content-Disposition isn't in the CORS default-exposed header set, so the
    // browser can't read the export's suggested filename without this.
    exposedHeaders: ["Content-Disposition"]
  });

  app.addHook("onSend", async (_request, reply, payload) => {
    reply.header("X-Content-Type-Options", "nosniff");
    reply.header("X-Frame-Options", "DENY");
    reply.header("Referrer-Policy", "no-referrer");
    reply.header("Permissions-Policy", "camera=(), microphone=(), geolocation=()");

    return payload;
  });

  app.setErrorHandler((error, _request, reply) => {
    if (typeof error === 'object' && error && 'code' in error && ['P2002','P2003','P2025','P2034','P2004'].includes(String(error.code))) return reply.status(409).send({code:'DATA_CONFLICT',message:'Conflito de dados, v�nculo ou atualiza��o simult�nea. Recarregue e verifique o registro.'});
    if (error instanceof HttpError) {
      const payload: ApiErrorShape = {
        code: error.code,
        message: error.message,
        details: error.details
      };

      return reply.status(error.statusCode).send(payload);
    }

    if (error instanceof ZodError) {
      const payload: ApiErrorShape = {
        code: "VALIDATION_ERROR",
        message: "Payload invalido.",
        details: { issues: error.issues }
      };

      return reply.status(400).send(payload);
    }

    const statusCode = getErrorStatusCode(error);
    const payload: ApiErrorShape = {
      code: statusCode >= 500 ? "INTERNAL_SERVER_ERROR" : "REQUEST_ERROR",
      message: statusCode >= 500 ? "Erro interno do servidor." : getErrorMessage(error),
      details: {}
    };

    return reply.status(statusCode).send(payload);
  });

  app.get(`${apiPrefix}/health`, async () => {
    const health: HealthStatus = {
      service: "my-flux-api",
      status: "ok",
      version
    };

    return healthStatusSchema.parse(health);
  });

  const attempts = new Map<string, {count:number; reset:number}>();
  app.addHook('onRequest', async (request, reply) => {
    if (request.url.startsWith(`${apiPrefix}/auth/`) && request.method === 'POST') {
      const now=Date.now(); const key=request.ip; const previous=attempts.get(key);
      const entry=previous && previous.reset>now ? previous : {count:0,reset:now+60000};
      entry.count++; attempts.set(key,entry);
      if (attempts.size > 10000) for(const [k,v] of attempts) if(v.reset<now)attempts.delete(k);
      if(entry.count>30)return reply.status(429).send({code:'RATE_LIMITED',message:'Muitas tentativas. Aguarde um minuto.'});
    }
  });
  const userRepository = new UserRepository(prisma);
  // Senha provisória: nada além de criar a senha própria, em nenhum perfil.
  registrarTravaDaSenhaProvisoria(app, userRepository, apiPrefix);
  // O COMUM só alcança o Leadership Lab (e o que é global): negado por padrão, antes de a rota rodar.
  registrarTravaDoComum(app, userRepository, apiPrefix);
  const operationalRepository = new OperationalRepository(prisma);
  const employeeRepository = new EmployeeRepository(prisma);
  const importRepository = new ImportRepository(prisma, employeeRepository);
  const aptitudeRepository = new AptitudeRepository(prisma);
  const evaluationRepository = new EvaluationRepository(prisma);
  const calendarRepository = new CalendarRepository(prisma);
  const scheduleRepository = new ScheduleRepository(prisma);
  const dashboardRepository = new DashboardRepository(prisma);
  const reportRepository = new ReportRepository(prisma);
  const auditRepository = new AuditRepository(prisma);
  await app.register(async (versionedApp) => registerAuthRoutes(versionedApp, userRepository), {
    prefix: apiPrefix
  });
  await app.register(async (versionedApp) => registerBettingRoutes(versionedApp), {
    prefix: apiPrefix
  });
  await app.register(
    async (versionedApp) =>
      registerOperationalRoutes(versionedApp, userRepository, operationalRepository),
    {
      prefix: apiPrefix
    }
  );
  await app.register(
    async (versionedApp) => registerImportRoutes(versionedApp, userRepository, importRepository),
    {
      prefix: apiPrefix
    }
  );
  await app.register(
    async (versionedApp) =>
      registerEmployeeRoutes(versionedApp, userRepository, employeeRepository),
    {
      prefix: apiPrefix
    }
  );
  await app.register(
    async (versionedApp) =>
      registerAptitudeRoutes(versionedApp, userRepository, aptitudeRepository),
    {
      prefix: apiPrefix
    }
  );
  await app.register(
    async (versionedApp) =>
      registerEvaluationRoutes(versionedApp, userRepository, evaluationRepository),
    {
      prefix: apiPrefix
    }
  );
  await app.register(
    async (versionedApp) =>
      registerCalendarRoutes(versionedApp, userRepository, calendarRepository),
    {
      prefix: apiPrefix
    }
  );
  await app.register(
    async (versionedApp) =>
      registerScheduleRoutes(versionedApp, userRepository, scheduleRepository),
    {
      prefix: apiPrefix
    }
  );
  await app.register(
    async (versionedApp) =>
      registerDashboardRoutes(versionedApp, userRepository, dashboardRepository),
    {
      prefix: apiPrefix
    }
  );
  await app.register(
    async (versionedApp) => registerReportRoutes(versionedApp, userRepository, reportRepository),
    {
      prefix: apiPrefix
    }
  );
  await app.register(
    async (versionedApp) => registerAuditRoutes(versionedApp, userRepository, auditRepository),
    {
      prefix: apiPrefix
    }
  );

  // QLP e Recrutamento: ocultos (rotas só existem se o módulo estiver ativo no registro).
  await registrarModulosOcultos(app, { users: userRepository, prisma, apiPrefix });
  await app.register(async a => registrarRotasDeCadastroDaConta(a, userRepository, prisma), { prefix: apiPrefix });
  await app.register(async (a) => registrarRotasDeSenha(a, userRepository, prisma), {
    prefix: apiPrefix
  });
  await app.register(async a => registerWorkspaceRoutes(a, userRepository, prisma), { prefix: apiPrefix });
  await app.register(async a => registerEmployeeScheduleRoutes(a, userRepository, prisma), { prefix: apiPrefix });

  // Leadership Lab: só liga com LAB_IA_URL definida; ligado e mal configurado, a subida falha com a
  // mensagem do que falta. Desligado, as rotas simplesmente não existem.
  const motorDoLab = criarMotorDoLab({
    db: prisma,
    env: process.env,
    logger: app.log,
    ...(opcoes.lab ? { injecao: opcoes.lab } : {})
  });
  if (motorDoLab) {
    await app.register(
      async (versionedApp) =>
        registrarRotasDoLab(versionedApp, userRepository, { db: prisma, motor: motorDoLab }),
      { prefix: `${apiPrefix}/leadership-lab` }
    );
    // Modo demonstração (LAB_MODO_DEMO, sem IA real): deixa o participante de demonstração pronto.
    // Nunca derruba a subida do servidor.
    if (!opcoes.lab && usaModoDemonstracao(process.env)) {
      app.log.warn(
        "Leadership Lab em MODO DEMONSTRAÇÃO: IA de exemplo, sem serviço de IA real (LAB_MODO_DEMO)."
      );
      try {
        await prepararDemonstracao(prisma, {
          info: (mensagem) => app.log.info(mensagem),
          warn: (mensagem) => app.log.warn(mensagem)
        });
      } catch (erro) {
        app.log.error({ erro }, "Leadership Lab (demonstração): falha ao preparar o participante.");
      }
    } else if (!opcoes.lab) {
      // Com a IA real: o perfil DEV usa o módulo inteiro (participante, curador, gestão e
      // configuração) sem trocar de conta. Nunca derruba a subida do servidor.
      try {
        await prepararAcessoTotalDoDev(prisma, {
          info: (mensagem) => app.log.info(mensagem),
          warn: (mensagem) => app.log.warn(mensagem)
        });
      } catch (erro) {
        app.log.error({ erro }, "Leadership Lab: falha ao preparar o acesso total do DEV.");
      }
    }
  } else {
    app.log.info("Leadership Lab desativado: LAB_IA_URL não definida.");
  }

  // Assistente de suporte (todas as telas, todos os perfis). Usa a IA do Lab; sem ela, responde 503.
  await app.register(
    async (versionedApp) =>
      registrarRotasDoSuporte(versionedApp, userRepository, { db: prisma, motor: motorDoLab }),
    { prefix: `${apiPrefix}/suporte` }
  );

  // Treinamentos Interativos: sempre ligados (não usam IA nem o motor do Lab; só as turmas e os
  // participantes dele, que estão no banco).
  const servicoDeTreinamentos = new ServicoDeTreinamentos(
    prisma,
    opcoes.treinamentos?.config ?? configDosTreinamentos(process.env),
    opcoes.treinamentos?.agora
  );
  const configuracaoDosTreinamentos = new ConfiguracaoDosTreinamentos(
    prisma,
    opcoes.treinamentos?.agora,
    Number(process.env.LAB_TESTE_CENARIOS) >= 1 ? Number(process.env.LAB_TESTE_CENARIOS) : undefined
  );
  await app.register(
    async (versionedApp) =>
      registrarRotasDosTreinamentos(
        versionedApp,
        userRepository,
        servicoDeTreinamentos,
        configuracaoDosTreinamentos,
        { abertoParaComum: opcoes.treinamentos?.abertoParaComum === true }
      ),
    { prefix: `${apiPrefix}/treinamentos` }
  );

  // Production deploy serves the built web app (apps/web/dist, copied to
  // dist/public alongside this bundled server — see scripts/bundle.mjs) from
  // this same service, same-origin, instead of a separate static host. Local
  // dev never has this directory (the web app runs on its own Vite server
  // there), so this whole block is a no-op outside a real deploy.
  const publicDir = fileURLToPath(new URL("./public/", import.meta.url));
  if (existsSync(publicDir)) {
    await app.register(fastifyStatic, { root: publicDir });
    app.setNotFoundHandler((request, reply) => {
      if (request.raw.url?.startsWith(apiPrefix)) {
        const payload: ApiErrorShape = {
          code: "NOT_FOUND",
          message: "Rota nao encontrada.",
          details: {}
        };
        return reply.status(404).send(payload);
      }
      // Client-side routes (React Router) all resolve through index.html.
      return reply.sendFile("index.html");
    });
  }

  return app;
}
