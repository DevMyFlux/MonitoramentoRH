// Senha provisória, troca obrigatória no primeiro acesso, redefinição e exclusão (só DEV).
// buildApp() real, JWT real e PostgreSQL real. Exige LAB_TEST_DATABASE_URL; sem ela, é ignorado.
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAccessToken } from "../auth/token-service.js";
import { integrationEnabled } from "../leadership-lab/db/test-database.js";
import { criarUsuario, inserir } from "../leadership-lab/db/test-fixtures.js";
import {
  type Banco,
  encerrarBanco,
  prepararBanco
} from "../leadership-lab/motor/cenario-de-teste.js";

type Papel = "DEV" | "ADMIN" | "RH" | "COMUM";
type Pessoa = { id: string; token: string };

describe.skipIf(!integrationEnabled)("senha provisória, redefinição e exclusão", () => {
  let banco: Banco;
  let app: FastifyInstance;
  let desligarPrisma: () => Promise<void>;
  const papeis = {} as Record<Papel, string>;
  let dev: Pessoa, admin: Pessoa, rh: Pessoa;
  let area: string;
  const NOVA = "Minha-senha-propria-7";

  const consulta = (sql: string, params: unknown[] = []) =>
    banco.db.client.query(sql, params).then((r) => r.rows);

  async function conta(role: Papel, extra: Record<string, unknown> = {}): Promise<Pessoa> {
    const id = await criarUsuario(banco.db.client, banco.base, { roleId: papeis[role], ...extra });
    await inserir(banco.db.client, '"UserScope"', {
      id: crypto.randomUUID(),
      userId: id,
      operationId: role === "DEV" ? null : banco.base.operationId,
      isGlobal: role === "DEV",
      updatedAt: new Date().toISOString()
    });
    const token = createAccessToken({
      id,
      email: `${id}@teste.local`,
      name: "Pessoa",
      role,
      scopes: []
    });
    return { id, token };
  }

  const chamar = (
    token: string | null,
    metodo: "GET" | "POST" | "PATCH" | "DELETE",
    caminho: string,
    corpo?: object
  ) =>
    app.inject({
      method: metodo,
      url: `/api/v1${caminho}`,
      // O limite de tentativas é por IP: cada chamada de autenticação vem de um endereço.
      remoteAddress: `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.1`,
      ...(token ? { headers: { authorization: `Bearer ${token}` } } : {}),
      ...(corpo === undefined ? {} : { payload: corpo })
    });

  const entrar = (email: string, password: string) =>
    chamar(null, "POST", "/auth/login", { email, password });

  async function cadastrar() {
    const email = `p${Math.random().toString(36).slice(2, 10)}@teste.local`;
    const r = await chamar(dev.token, "POST", "/users", {
      email,
      name: "Pessoa Nova",
      role: "COMUM",
      scopes: [{ operationId: banco.base.operationId, isGlobal: false }],
      cargo: "Auxiliar administrativo",
      nivelGovernanca: "assistente",
      areaId: area
    });
    expect(r.statusCode).toBe(200);
    const dados = r.json().data;
    return { id: dados.user.id as string, email, senha: dados.senhaProvisoria as string, dados };
  }

  beforeAll(async () => {
    banco = await prepararBanco();
    process.env.DATABASE_URL = banco.db.url;
    delete process.env.SMTP_HOST;
    const { buildApp } = await import("../../app.js");
    const { prisma } = await import("../../lib/prisma.js");
    desligarPrisma = () => prisma.$disconnect();
    app = await buildApp();
    papeis.COMUM = banco.base.roleId;
    for (const [nome, nivel] of [
      ["RH", 2],
      ["ADMIN", 3],
      ["DEV", 4]
    ] as const)
      papeis[nome] = await inserir(banco.db.client, '"Role"', {
        id: crypto.randomUUID(),
        name: nome,
        level: nivel,
        description: nome,
        updatedAt: new Date().toISOString()
      });
    dev = await conta("DEV");
    admin = await conta("ADMIN", { createdBy: dev.id });
    rh = await conta("RH", { createdBy: dev.id });
    area = (await consulta(`SELECT id FROM "Area" WHERE slug = 'administrativo'`))[0]!.id;
  }, 120_000);

  afterAll(async () => {
    await app?.close();
    await desligarPrisma?.();
    await encerrarBanco(banco);
  });

  it("conta nova nasce com senha provisória gerada; sem e-mail configurado, ela volta na resposta", async () => {
    const nova = await cadastrar();
    expect(nova.dados.emailEnviado).toBe(false);
    expect(nova.senha).toMatch(/^[A-Za-z2-9]{4}-[A-Za-z2-9]{4}-[A-Za-z2-9]{4}$/);
    expect(JSON.stringify(nova.dados.user)).not.toContain(nova.senha);
    const login = await entrar(nova.email, nova.senha);
    expect(login.statusCode).toBe(200);
    expect(login.json().data.user.senhaProvisoria).toBe(true);
  });

  it("com a senha provisória, tudo é barrado até criar a própria; depois, libera e a provisória morre", async () => {
    const nova = await cadastrar();
    const { accessToken, refreshToken } = (await entrar(nova.email, nova.senha)).json().data;

    for (const caminho of ["/leadership-lab/painel", "/employees", "/users", "/areas"]) {
      const r = await chamar(accessToken, "GET", caminho);
      expect([caminho, r.statusCode]).toEqual([caminho, 403]);
    }
    expect((await chamar(accessToken, "GET", "/areas")).json().code).toBe("SENHA_PROVISORIA");
    const eu = await chamar(accessToken, "GET", "/auth/me");
    expect(eu.json().data.user.senhaProvisoria).toBe(true);

    const trocar = (senhaAtual: string, novaSenha: string) =>
      chamar(accessToken, "POST", "/auth/trocar-senha", { senhaAtual, novaSenha });
    expect((await trocar("errada-errada", NOVA)).json().code).toBe("SENHA_ATUAL_INCORRETA");
    for (const fraca of ["curta1A", "semnumeroAAAAAA", "semmaiuscula123", "SEMMINUSCULA123"])
      expect((await trocar(nova.senha, fraca)).statusCode).toBe(400);
    expect((await trocar(nova.senha, nova.senha)).statusCode).toBe(400);

    const ok = await trocar(nova.senha, NOVA);
    expect(ok.statusCode).toBe(200);
    expect(ok.json().data.user.senhaProvisoria).toBeUndefined();

    const novoToken = ok.json().data.accessToken;
    expect((await chamar(novoToken, "GET", "/auth/me")).json().data.user.senhaProvisoria).toBe(
      undefined
    );
    expect((await entrar(nova.email, nova.senha)).statusCode).toBe(401);
    const depois = await entrar(nova.email, NOVA);
    expect(depois.statusCode).toBe(200);
    expect(depois.json().data.user.senhaProvisoria).toBeUndefined();
    // A sessão aberta com a senha provisória não se renova mais.
    expect((await chamar(null, "POST", "/auth/refresh", { refreshToken })).statusCode).toBe(401);
  });

  it("só o DEV redefine senha e exclui; ADMIN, RH e o próprio participante são recusados", async () => {
    const alvo = await cadastrar();
    const participante = await conta("COMUM");
    for (const quem of [admin, rh, participante]) {
      const redefinir = await chamar(quem.token, "POST", `/users/${alvo.id}/redefinir-senha`);
      expect(redefinir.statusCode).toBe(403);
      expect((await chamar(quem.token, "DELETE", `/users/${alvo.id}`)).statusCode).toBe(403);
    }
    expect((await chamar(null, "DELETE", `/users/${alvo.id}`)).statusCode).toBe(401);
    expect((await entrar(alvo.email, alvo.senha)).statusCode).toBe(200);
  });

  it("redefinir gera outra senha provisória, derruba a sessão e volta a exigir a troca", async () => {
    const alvo = await cadastrar();
    const primeiro = (await entrar(alvo.email, alvo.senha)).json().data;
    const trocada = (
      await chamar(primeiro.accessToken, "POST", "/auth/trocar-senha", {
        senhaAtual: alvo.senha,
        novaSenha: NOVA
      })
    ).json().data;

    const r = await chamar(dev.token, "POST", `/users/${alvo.id}/redefinir-senha`);
    expect(r.statusCode).toBe(200);
    const senha = r.json().data.senhaProvisoria as string;
    expect(senha).not.toBe(alvo.senha);

    // Quem estava logado já esbarra na trava, e não renova a sessão.
    expect((await chamar(trocada.accessToken, "GET", "/areas")).json().code).toBe(
      "SENHA_PROVISORIA"
    );
    expect(
      (await chamar(null, "POST", "/auth/refresh", { refreshToken: trocada.refreshToken }))
        .statusCode
    ).toBe(401);
    expect((await entrar(alvo.email, NOVA)).statusCode).toBe(401);
    expect((await entrar(alvo.email, senha)).json().data.user.senhaProvisoria).toBe(true);
  });

  it("excluir tira da lista, bloqueia o acesso, libera o e-mail e deixa registro", async () => {
    const alvo = await cadastrar();
    const { accessToken } = (await entrar(alvo.email, alvo.senha)).json().data;
    expect((await chamar(dev.token, "DELETE", `/users/${alvo.id}`)).statusCode).toBe(200);

    const lista = (await chamar(dev.token, "GET", "/users")).json().data as { id: string }[];
    expect(lista.some((u) => u.id === alvo.id)).toBe(false);
    expect((await entrar(alvo.email, alvo.senha)).statusCode).toBe(401);
    expect((await chamar(accessToken, "GET", "/auth/me")).statusCode).toBe(401);
    expect(
      (await chamar(dev.token, "PATCH", `/users/${alvo.id}/status`, { isActive: true })).statusCode
    ).toBe(404);
    expect((await chamar(dev.token, "DELETE", `/users/${alvo.id}`)).statusCode).toBe(404);
    const [registro] = await consulta(
      `SELECT "before" FROM "AuditLog" WHERE "entityId" = $1 AND action = 'ARCHIVE'`,
      [alvo.id]
    );
    expect(registro!.before.email).toBe(alvo.email);

    const deNovo = await chamar(dev.token, "POST", "/users", {
      email: alvo.email,
      name: "Pessoa Nova",
      role: "COMUM",
      scopes: [{ operationId: banco.base.operationId, isGlobal: false }],
      cargo: "Auxiliar administrativo",
      nivelGovernanca: "assistente",
      areaId: area
    });
    expect(deNovo.statusCode).toBe(200);
  });

  it("o DEV não exclui nem redefine a própria conta", async () => {
    expect((await chamar(dev.token, "DELETE", `/users/${dev.id}`)).statusCode).toBe(409);
    expect((await chamar(dev.token, "POST", `/users/${dev.id}/redefinir-senha`)).statusCode).toBe(
      409
    );
  });
});
