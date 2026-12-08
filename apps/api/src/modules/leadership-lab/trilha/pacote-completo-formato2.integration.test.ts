// O pacote COMPLETO dos 40 cenários do formato 2, de ponta a ponta no ambiente local (buildApp() real, JWT
// real e PostgreSQL descartável): importa como rascunho, aprova e joga a trilha de cada público. Faz o papel
// de uma "homologação local": confere o conteúdo final (v1.2) e a rampa de dificuldade nos 4 públicos.
// Exige LAB_TEST_DATABASE_URL.
import { readFileSync } from "node:fs";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAccessToken } from "../../auth/token-service.js";
import { integrationEnabled } from "../db/test-database.js";
import { criarParticipante, criarUsuario, inserir } from "../db/test-fixtures.js";
import {
  type Banco,
  RelogioFalso,
  configDeTeste,
  encerrarBanco,
  prepararBanco
} from "../motor/cenario-de-teste.js";
import { IaFalsa } from "../motor/ia-falsa.js";

type Alt = { id: string; t: string; c: string; a: boolean };
type Bruto = {
  id: string;
  publico: string;
  dificuldade: number;
  perguntas: { alternativas: Alt[] }[];
  [chave: string]: unknown;
};
type Pessoa = { id: string; token: string; participanteId: string };

const LAB = "/api/v1/leadership-lab";
const TRE = "/api/v1/treinamentos";
const pacote = JSON.parse(
  readFileSync(
    new URL("../../../../../../docs/cenarios-lab-v2/cenarios_leadership.json", import.meta.url),
    "utf8"
  )
) as { cenarios: Bruto[] };
const porSlug = new Map(pacote.cenarios.map((c) => [c.id.toLowerCase(), c]));
// Valor do sistema de cada sigla do pacote (veja PUBLICO_DO_PACOTE_V2 no shared).
const PUBLICOS = {
  ADM: "administrativo-geral",
  COO: "coordenador-administrativo",
  RH: "rh",
  SUP: "supervisor-manutencao-adm"
} as const;

describe.skipIf(!integrationEnabled)("o pacote completo do formato 2 — importar, aprovar e jogar", () => {
  let banco: Banco;
  let app: FastifyInstance;
  let desligarPrisma: () => Promise<void>;
  let admin: { id: string; token: string };
  let rhRole = "";
  const relogio = new RelogioFalso();

  const sql = (texto: string, params: unknown[] = []) =>
    banco.db.client.query(texto, params).then((r) => r.rows);
  const tokenDe = (id: string, role: "RH" | "ADMIN") =>
    createAccessToken({ id, email: `${id}@teste.local`, name: "Pessoa", role, scopes: [] });
  const chamar = (token: string, metodo: "GET" | "POST", url: string, payload?: unknown) =>
    app.inject({
      method: metodo,
      url,
      headers: { authorization: `Bearer ${token}` },
      ...(payload === undefined ? {} : { payload: payload as object })
    });

  /** Uma pessoa do RH (teste interno: escolhe o público e não precisa do termo). */
  async function equipe(): Promise<Pessoa> {
    const ctx = await criarParticipante(banco.db.client, banco.base, { usuario: { roleId: rhRole } });
    return { id: ctx.userId, token: tokenDe(ctx.userId, "RH"), participanteId: ctx.participanteId };
  }

  beforeAll(async () => {
    banco = await prepararBanco();
    process.env.DATABASE_URL = banco.db.url;
    const { buildApp } = await import("../../../app.js");
    const { prisma } = await import("../../../lib/prisma.js");
    desligarPrisma = () => prisma.$disconnect();
    app = await buildApp({
      lab: {
        ia: new IaFalsa(),
        config: configDeTeste({ modoDoTeste: "cenarios", cenariosPorTeste: 3, formatoDoTeste: 2 }),
        agora: relogio.agora
      },
      treinamentos: { config: { limiteTentativasDia: null } }
    });
    const novoPapel = (name: string, level: number) =>
      inserir(banco.db.client, '"Role"', {
        id: crypto.randomUUID(),
        name,
        level,
        description: name,
        updatedAt: new Date().toISOString()
      });
    rhRole = await novoPapel("RH", 2);
    const adminRole = await novoPapel("ADMIN", 3);
    const adminId = await criarUsuario(banco.db.client, banco.base, { roleId: adminRole });
    admin = { id: adminId, token: tokenDe(adminId, "ADMIN") };
  }, 180_000);

  afterAll(async () => {
    await app?.close();
    await desligarPrisma?.();
    await encerrarBanco(banco);
  });

  it("importa os 40 como rascunho (e repetir não duplica), depois aprova todos", async () => {
    const imp = await chamar(admin.token, "POST", `${TRE}/cenarios/importar`, {
      cenarios: pacote.cenarios
    });
    expect(imp.statusCode, imp.body).toBe(200);
    expect(imp.json().data).toMatchObject({ criados: 40, jaExistem: 0, invalidos: 0 });
    const de_novo = await chamar(admin.token, "POST", `${TRE}/cenarios/importar`, {
      cenarios: pacote.cenarios
    });
    expect(de_novo.json().data).toMatchObject({ criados: 0, jaExistem: 40, invalidos: 0 });

    const lista = (await chamar(admin.token, "GET", `${TRE}/cenarios`)).json().data as {
      id: string;
      slug: string;
      status: string;
      versoes: { id: string }[];
    }[];
    expect(lista).toHaveLength(40);
    expect(lista.every((c) => c.status === "rascunho")).toBe(true);
    for (const c of lista) {
      const r = await chamar(admin.token, "POST", `${TRE}/cenarios/${c.id}/aprovar`, {
        versaoId: c.versoes[0]!.id
      });
      expect(r.statusCode, r.body).toBe(200);
    }
    const nivelNoBanco = await sql(
      `SELECT conteudo->>'dificuldade' AS d, count(*)::int AS n
         FROM treinamentos.cenario_versao GROUP BY 1 ORDER BY 1`
    );
    expect(nivelNoBanco).toEqual([
      { d: "1", n: 12 },
      { d: "2", n: 16 },
      { d: "3", n: 12 }
    ]);
  }, 180_000);

  for (const [sigla, publico] of Object.entries(PUBLICOS)) {
    it(`${publico}: a trilha vem comum, média e difícil, só do público, e as 5 perguntas de cada cenário rodam`, async () => {
      const slugsVistos = new Set<string>();
      for (const rodada of [1, 2]) {
        const quem = await equipe();
        const r = await chamar(quem.token, "POST", `${LAB}/teste`, { publico });
        expect(r.statusCode, r.body).toBe(200);
        let estado = r.json().data as {
          trilha: { total: number; publico: string };
          cenario: { slug: string; questions: unknown[] };
          tentativa: { id: string };
        } | null;
        expect(estado!.trilha).toMatchObject({ total: 3, publico });
        const niveis: number[] = [];
        while (estado) {
          const bruto = porSlug.get(estado.cenario.slug)!;
          expect(bruto.publico).toBe(sigla);
          expect(estado.cenario.questions).toHaveLength(5);
          expect(JSON.stringify(estado)).not.toContain('"dificuldade"');
          niveis.push(bruto.dificuldade);
          slugsVistos.add(estado.cenario.slug);
          for (const [i, p] of bruto.perguntas.entries()) {
            const alt = p.alternativas.findIndex((x) => x.a);
            const resp = await chamar(quem.token, "POST", `${LAB}/teste/${estado.tentativa.id}/respostas`, {
              perguntaId: `q${i + 1}`,
              alternativa: alt
            });
            expect(resp.statusCode, resp.body).toBe(200);
            relogio.avancar(10_000);
          }
          const fim = await chamar(quem.token, "POST", `${LAB}/teste/${estado.tentativa.id}/concluir`);
          expect(fim.statusCode, fim.body).toBe(200);
          estado = fim.json().data.proximo;
        }
        // A rampa: sempre um comum, depois um médio, depois um difícil.
        expect(niveis, `rodada ${rodada}`).toEqual([1, 2, 3]);
      }
      // Duas trilhas seguidas da mesma pessoa de equipe são pessoas diferentes aqui; o essencial é que
      // nenhuma trilha trouxe cenário de outro público (conferido acima) e que as duas completaram.
      expect(slugsVistos.size).toBeGreaterThanOrEqual(3);
    }, 180_000);
  }

  it("o ambiente no formato 1 (padrão) não serve nenhum dos 40: continua sem mudança para os participantes", async () => {
    const { buildApp } = await import("../../../app.js");
    const appV1 = await buildApp({
      lab: {
        ia: new IaFalsa(),
        config: configDeTeste({ modoDoTeste: "cenarios", cenariosPorTeste: 3 }),
        agora: relogio.agora
      },
      treinamentos: { config: { limiteTentativasDia: null } }
    });
    try {
      const quem = await equipe();
      const r = await appV1.inject({
        method: "POST",
        url: `${LAB}/teste`,
        headers: { authorization: `Bearer ${quem.token}` },
        payload: { publico: "rh" }
      });
      expect(r.statusCode).toBe(409);
      expect(r.json().code).toBe("LAB_SEM_CENARIOS");
    } finally {
      await appV1.close();
    }
  });
});
