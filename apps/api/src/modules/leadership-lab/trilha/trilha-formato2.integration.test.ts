// O teste do Lab por cenários no FORMATO 2 (3 alternativas, ponte pela resposta anterior), de ponta a
// ponta: buildApp() real, JWT real e PostgreSQL descartável. Exige LAB_TEST_DATABASE_URL.
// Confere: o formato 2 só é servido quando o ambiente o liga (e o formato 1, só quando não liga), o
// gabarito nunca sai, a ponte só vem depois da resposta, o resultado é calculado no servidor, a
// idempotência e o acompanhamento do curador.
import { readdirSync, readFileSync } from "node:fs";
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

type Papel = "COMUM" | "RH" | "ADMIN" | "DEV";
type Pessoa = { id: string; token: string; participanteId: string | null };
type Alt = { id: string; t: string; c: string; a: boolean };
type Bruto = {
  id: string;
  publico: string;
  encerramento: { alto: string; medio: string; baixo: string };
  perguntas: { ponte?: string[]; alternativas: Alt[] }[];
  [chave: string]: unknown;
};
type BrutoV1 = { id: string; publico: string; [chave: string]: unknown };

const LAB = "/api/v1/leadership-lab";
const TRE = "/api/v1/treinamentos";
const lerJson = <T>(url: URL) => JSON.parse(readFileSync(url, "utf8")) as T;
const v2 = lerJson<{ cenarios: Bruto[] }>(
  new URL("../../../../../../docs/cenarios-lab-v2/cenarios_leadership.json", import.meta.url)
).cenarios.filter((c) => c.publico === "RH");
const PASTA_V1 = new URL("../../../../../../docs/cenarios-lab/", import.meta.url);
const v1 = readdirSync(PASTA_V1)
  .filter((n) => n.endsWith(".json") && n !== "_indice.json")
  .map((n) => lerJson<BrutoV1>(new URL(n, PASTA_V1)))
  .filter((c) => c.publico === "rh");
const porSlug = new Map(v2.map((c) => [c.id.toLowerCase(), c]));
const slugsV1 = new Set(v1.map((c) => c.id));

const aderente = (p: { alternativas: Alt[] }) => p.alternativas.findIndex((x) => x.a);
const errada = (p: { alternativas: Alt[] }) => p.alternativas.findIndex((x) => !x.a);

describe.skipIf(!integrationEnabled)("o teste do Lab por cenários — formato 2", () => {
  let banco: Banco;
  let appV2: FastifyInstance;
  let appV1: FastifyInstance;
  let relogio: RelogioFalso;
  let desligarPrisma: () => Promise<void>;
  const papeis = {} as Record<Papel, string>;
  let admin: Pessoa;

  const sql = (texto: string, params: unknown[] = []) =>
    banco.db.client.query(texto, params).then((r) => r.rows);
  const tokenDe = (id: string, role: Papel) =>
    createAccessToken({ id, email: `${id}@teste.local`, name: "Pessoa", role, scopes: [] });
  const chamar = (
    quem: Pessoa,
    metodo: "GET" | "POST",
    url: string,
    payload?: unknown,
    alvo: FastifyInstance = appV2
  ) =>
    alvo.inject({
      method: metodo,
      url,
      headers: { authorization: `Bearer ${quem.token}` },
      ...(payload === undefined ? {} : { payload: payload as object })
    });
  const lab = (
    quem: Pessoa,
    metodo: "GET" | "POST",
    caminho: string,
    payload?: unknown,
    alvo: FastifyInstance = appV2
  ) => chamar(quem, metodo, `${LAB}${caminho}`, payload, alvo);

  /** Uma pessoa do RH (cadastro: supervisor na área rh -> público "rh"), com vínculo e termo aceito. */
  async function pessoa(role: Papel = "COMUM"): Promise<Pessoa> {
    const ctx = await criarParticipante(banco.db.client, banco.base, {
      usuario: { roleId: papeis[role] }
    });
    await sql(
      `UPDATE "User" SET "cargo" = 'Cargo de teste', "nivelGovernanca" = 'supervisor'::"NivelGovernanca",
              "areaId" = (SELECT id FROM "Area" WHERE slug = 'rh') WHERE id = $1`,
      [ctx.userId]
    );
    await sql(
      `INSERT INTO leadership_lab.termo_aceite (participante_id, versao_termo) VALUES ($1, '2026-1')`,
      [ctx.participanteId]
    );
    return { id: ctx.userId, token: tokenDe(ctx.userId, role), participanteId: ctx.participanteId };
  }

  type Estado = {
    tipo: "cenario";
    trilha: { sessaoId: string; total: number; atual: number; publico: string };
    cenario: {
      formato?: number;
      slug: string;
      scenePack: string;
      questions: {
        id: string;
        ponte?: string | null;
        alternatives: { indice: number; text: string }[];
      }[];
    };
    tentativa: { id: string; respostas: { perguntaId: string; reacao: { text: string } }[] };
  };
  async function iniciar(quem: Pessoa, alvo: FastifyInstance = appV2): Promise<Estado> {
    const r = await lab(quem, "POST", "/teste", {}, alvo);
    expect(r.statusCode, r.body).toBe(200);
    return r.json().data as Estado;
  }
  /** Responde as 5 perguntas do cenário atual com `escolher(pergunta)` e conclui. */
  async function jogarCenario(
    quem: Pessoa,
    estado: Estado,
    escolher: (p: Bruto["perguntas"][number], i: number) => number
  ) {
    const bruto = porSlug.get(estado.cenario.slug)!;
    for (const [i, p] of bruto.perguntas.entries()) {
      const r = await lab(quem, "POST", `/teste/${estado.tentativa.id}/respostas`, {
        perguntaId: `q${i + 1}`,
        alternativa: escolher(p, i)
      });
      expect(r.statusCode, r.body).toBe(200);
      relogio.avancar(10_000);
    }
    const c = await lab(quem, "POST", `/teste/${estado.tentativa.id}/concluir`);
    expect(c.statusCode, c.body).toBe(200);
    return c.json().data as {
      desfecho: { outcomes: { nivel: string; texto: string }[] };
      proximo: Estado | null;
      resultadoDaSessao: string | null;
    };
  }
  async function jogarTrilha(
    quem: Pessoa,
    escolher: (p: Bruto["perguntas"][number], i: number) => number
  ) {
    let estado: Estado | null = await iniciar(quem);
    const slugs: string[] = [];
    const desfechos: { nivel: string; texto: string }[] = [];
    let sessaoId = estado.trilha.sessaoId;
    while (estado) {
      slugs.push(estado.cenario.slug);
      const c = await jogarCenario(quem, estado, escolher);
      desfechos.push(c.desfecho.outcomes[0]!);
      estado = c.proximo;
      if (c.resultadoDaSessao) sessaoId = c.resultadoDaSessao;
    }
    return { sessaoId, slugs, desfechos };
  }

  beforeAll(async () => {
    banco = await prepararBanco();
    process.env.DATABASE_URL = banco.db.url;
    const { buildApp } = await import("../../../app.js");
    const { prisma } = await import("../../../lib/prisma.js");
    desligarPrisma = () => prisma.$disconnect();
    relogio = new RelogioFalso();
    const montar = (extra = {}) =>
      buildApp({
        lab: {
          ia: new IaFalsa(),
          config: configDeTeste({ modoDoTeste: "cenarios", cenariosPorTeste: 3, ...extra }),
          agora: relogio.agora
        },
        treinamentos: { config: { limiteTentativasDia: null } }
      });
    appV2 = await montar({ formatoDoTeste: 2 });
    appV1 = await montar(); // padrão: formato 1

    papeis.COMUM = banco.base.roleId;
    for (const [nome, nivel] of [
      ["RH", 2],
      ["ADMIN", 3],
      ["DEV", 4]
    ] as const) {
      papeis[nome] = await inserir(banco.db.client, '"Role"', {
        id: crypto.randomUUID(),
        name: nome,
        level: nivel,
        description: nome,
        updatedAt: new Date().toISOString()
      });
    }
    admin = {
      id: await criarUsuario(banco.db.client, banco.base, { roleId: papeis.ADMIN }),
      token: "",
      participanteId: null
    };
    admin.token = tokenDe(admin.id, "ADMIN");

    // Os 10 do RH no formato 2 e os 10 do RH no formato 1: importados como rascunho e aprovados.
    for (const lote of [v2, v1]) {
      const imp = await chamar(admin, "POST", `${TRE}/cenarios/importar`, { cenarios: lote });
      expect(imp.statusCode, imp.body).toBe(200);
      expect(imp.json().data).toMatchObject({ criados: 10, invalidos: 0 });
    }
    const lista = (await chamar(admin, "GET", `${TRE}/cenarios`)).json().data as {
      id: string;
      versoes: { id: string }[];
    }[];
    for (const e of lista) {
      const r = await chamar(admin, "POST", `${TRE}/cenarios/${e.id}/aprovar`, {
        versaoId: e.versoes[0]!.id
      });
      expect(r.statusCode, r.body).toBe(200);
    }
  }, 180_000);

  afterAll(async () => {
    await appV2?.close();
    await appV1?.close();
    await desligarPrisma?.();
    await encerrarBanco(banco);
  });

  it("uma trilha usa um formato só: o ambiente no formato 2 serve só o 2, e o padrão serve só o 1", async () => {
    const ana = await pessoa();
    const bia = await pessoa();
    const no2 = await iniciar(ana, appV2);
    const no1 = await iniciar(bia, appV1);
    expect(no2.cenario.formato).toBe(2);
    expect(porSlug.has(no2.cenario.slug)).toBe(true);
    expect(no2.trilha.total).toBe(3);
    expect(no1.cenario.formato).toBeUndefined();
    expect(slugsV1.has(no1.cenario.slug)).toBe(true);
    // O mesmo vale para a leitura do que viria (GET /teste/proxima não cria nada).
    const dono = await pessoa();
    const proxima = await lab(dono, "GET", "/teste/proxima", undefined, appV2);
    expect(proxima.json().data).toMatchObject({ tipo: "sem-teste", podeIniciar: true, total: 3 });
  });

  it("a trilha sobe de dificuldade: 1º cenário comum, 2º médio, 3º difícil — sem repetir e sem mostrar o nível", async () => {
    const nivelDe = (slug: string) => porSlug.get(slug)!.dificuldade;
    const vistos = new Set<string>();
    for (let n = 0; n < 3; n++) {
      const quem = await pessoa();
      const estado = await iniciar(quem);
      expect(estado.trilha.total).toBe(3);
      // O nível não vai ao navegador: ele só organiza a trilha.
      expect(JSON.stringify(estado)).not.toContain('"dificuldade"');
      expect(nivelDe(estado.cenario.slug)).toBe(1);
      const { slugs } = await jogarTrilha(quem, (p) => aderente(p));
      expect(slugs).toHaveLength(3);
      expect(slugs.map(nivelDe)).toEqual([1, 2, 3]);
      for (const slug of slugs) vistos.add(slug);
    }
    // Quem já fez a trilha não recebe de novo o que já fez enquanto houver inédito do nível.
    const lis = await pessoa();
    const primeira = await jogarTrilha(lis, (p) => aderente(p));
    const segunda = await jogarTrilha(lis, (p) => aderente(p));
    expect(segunda.slugs.map(nivelDe)).toEqual([1, 2, 3]);
    expect(segunda.slugs.some((s) => primeira.slugs.includes(s))).toBe(false);
  }, 120_000);

  it("só formato 2 aprovado no público: o ambiente padrão (formato 1) não o serve", async () => {
    // Isola: um público sem cenário do formato 1, mas com um do formato 2 aprovado.
    const cenarioId = crypto.randomUUID();
    const versaoId = crypto.randomUUID();
    const conteudo = JSON.stringify({
      formato: 2,
      slug: "so-formato-2",
      publico: "coordenador-administrativo"
    });
    await sql(
      `INSERT INTO treinamentos.cenario (id, slug, area, publico, titulo, status)
       VALUES ($1, 'so-formato-2', 'gestao', 'coordenador-administrativo', 'Só formato 2', 'aprovado')`,
      [cenarioId]
    );
    await sql(
      `INSERT INTO treinamentos.cenario_versao (id, cenario_id, numero, conteudo, scene_pack, aprovado_em, aprovado_por)
       VALUES ($1, $2, 1, $3::jsonb, 'formato-2', now(), $4)`,
      [versaoId, cenarioId, conteudo, admin.id]
    );
    const coord = await criarParticipante(banco.db.client, banco.base, {
      usuario: { roleId: papeis.COMUM }
    });
    await sql(
      `UPDATE "User" SET "cargo" = 'Coord', "nivelGovernanca" = 'coordenador'::"NivelGovernanca",
              "areaId" = (SELECT id FROM "Area" WHERE slug = 'administrativo') WHERE id = $1`,
      [coord.userId]
    );
    await sql(
      `INSERT INTO leadership_lab.termo_aceite (participante_id, versao_termo) VALUES ($1, '2026-1')`,
      [coord.participanteId]
    );
    const quem: Pessoa = {
      id: coord.userId,
      token: tokenDe(coord.userId, "COMUM"),
      participanteId: coord.participanteId
    };
    const r = await lab(quem, "POST", "/teste", {}, appV1);
    expect(r.statusCode).toBe(409);
    expect(r.json().code).toBe("LAB_SEM_CENARIOS");
    const proxima = await lab(quem, "GET", "/teste/proxima", undefined, appV1);
    expect(proxima.json().data).toMatchObject({ tipo: "sem-teste", motivo: "sem-cenarios" });
  });

  it("a visão não traz gabarito, reação nem encerramento; a ponte só vem depois da resposta e é a da escolhida", async () => {
    const eva = await pessoa();
    const estado = await iniciar(eva);
    const bruto = porSlug.get(estado.cenario.slug)!;
    const texto = JSON.stringify(estado);
    // Pelo NOME do campo: o texto de uma alternativa pode conter a palavra "aderente".
    expect(texto).not.toContain('"aderente"');
    expect(texto).not.toContain('"reacao"');
    for (const p of bruto.perguntas)
      for (const a of p.alternativas) expect(texto).not.toContain(a.c);
    for (const t of Object.values(bruto.encerramento)) expect(texto).not.toContain(t);
    expect(estado.cenario.questions).toHaveLength(5);
    expect(estado.cenario.questions.every((q) => q.alternatives.length === 3)).toBe(true);
    expect(estado.cenario.questions.map((q) => q.ponte)).toEqual([null, null, null, null, null]);
    for (const p of bruto.perguntas.slice(1))
      for (const t of p.ponte!) expect(texto).not.toContain(t);

    // Responde a 1ª com a alternativa B (índice 1): vem só a reação dela e a ponte da pergunta 2 ligada a B.
    const r = await lab(eva, "POST", `/teste/${estado.tentativa.id}/respostas`, {
      perguntaId: "q1",
      alternativa: 1
    });
    expect(r.statusCode, r.body).toBe(200);
    const dado = r.json().data;
    expect(dado.reacao.text).toBe(bruto.perguntas[0]!.alternativas[1]!.c);
    expect(dado.reacao.tone).toBe(bruto.perguntas[0]!.alternativas[1]!.a ? "good" : "bad");
    expect(dado.ponteDaProxima).toBe(bruto.perguntas[1]!.ponte![1]);
    expect(dado.respondidas).toBe(1);

    // Idempotente; outra alternativa para a mesma pergunta é 409.
    const igual = await lab(eva, "POST", `/teste/${estado.tentativa.id}/respostas`, {
      perguntaId: "q1",
      alternativa: 1
    });
    expect(igual.json().data.ponteDaProxima).toBe(dado.ponteDaProxima);
    const outra = await lab(eva, "POST", `/teste/${estado.tentativa.id}/respostas`, {
      perguntaId: "q1",
      alternativa: 2
    });
    expect(outra.statusCode).toBe(409);
    expect(outra.json().code).toBe("LAB_RESPOSTA_JA_DADA");
    // Alternativa fora de 0 a 2 e pergunta inexistente: 400.
    for (const corpo of [
      { perguntaId: "q2", alternativa: 3 },
      { perguntaId: "q9", alternativa: 0 }
    ]) {
      const ruim = await lab(eva, "POST", `/teste/${estado.tentativa.id}/respostas`, corpo);
      expect(ruim.statusCode, JSON.stringify(corpo)).toBe(400);
    }

    // Recarregar (iniciar de novo retoma): a ponte da pergunta 2 está lá, a das seguintes não.
    const retomado = await iniciar(eva);
    expect(retomado.cenario.questions.map((q) => q.ponte)).toEqual([
      null,
      bruto.perguntas[1]!.ponte![1],
      null,
      null,
      null
    ]);
    expect(retomado.tentativa.respostas).toHaveLength(1);
    expect(retomado.tentativa.respostas[0]!.reacao.text).toBe(dado.reacao.text);
    const outraPonte = JSON.stringify(retomado);
    expect(outraPonte).not.toContain(bruto.perguntas[1]!.ponte![0]);
    expect(outraPonte).not.toContain(bruto.perguntas[1]!.ponte![2]);

    // Concluir sem as 5 respostas: 409 com as que faltam.
    const cedo = await lab(eva, "POST", `/teste/${estado.tentativa.id}/concluir`);
    expect(cedo.statusCode).toBe(409);
    expect(cedo.json().code).toBe("LAB_RESPOSTAS_INCOMPLETAS");
  });

  it("tudo aderente = 100% e encerramento alto; resultado calculado no servidor e só o dono o lê", async () => {
    const gil = await pessoa();
    const outro = await pessoa();
    const { sessaoId, slugs, desfechos } = await jogarTrilha(gil, aderente);
    expect(slugs).toHaveLength(3);
    desfechos.forEach((d, i) => {
      expect(d.nivel).toBe("ok");
      expect(d.texto).toBe(porSlug.get(slugs[i]!)!.encerramento.alto);
    });
    const r = await lab(gil, "GET", `/teste/${sessaoId}/resultado`);
    expect(r.statusCode, r.body).toBe(200);
    const res = r.json().data;
    expect(res).toMatchObject({
      modo: "cenarios",
      origem: "participante",
      publico: "rh",
      aderenciaGeral: 100,
      experimental: true
    });
    expect(res.resumo).toContain("alternativa aderente em 15 de 15 perguntas (100%)");
    expect(res.sugestoes).toEqual([]);
    expect(res.agilidade).toBeCloseTo(86.67, 1);
    for (const c of res.cenarios) {
      expect(c.formato).toBe(2);
      expect(c.scenePack).toBe("formato-2");
      expect(c.respostas).toHaveLength(5);
      expect(c.decisoes.every((d: { cumpriu: boolean }) => d.cumpriu)).toBe(true);
    }
    expect((await lab(outro, "GET", `/teste/${sessaoId}/resultado`)).statusCode).toBe(404);
  });

  it("nenhuma aderente = 0% e encerramento baixo; 3 de 5 = 60% e encerramento médio; concluir de novo é idempotente", async () => {
    const hugo = await pessoa();
    const { sessaoId, desfechos, slugs } = await jogarTrilha(hugo, errada);
    desfechos.forEach((d, i) => {
      expect(d.nivel).toBe("bad");
      expect(d.texto).toBe(porSlug.get(slugs[i]!)!.encerramento.baixo);
    });
    const r = await lab(hugo, "GET", `/teste/${sessaoId}/resultado`);
    expect(r.json().data).toMatchObject({ aderenciaGeral: 0 });
    expect(r.json().data.sugestoes).toHaveLength(3);
    expect(r.json().data.sugestoes[0]).toContain("Reveja a pergunta:");

    const ivo = await pessoa();
    const medio = await jogarTrilha(ivo, (p, i) => (i < 3 ? aderente(p) : errada(p)));
    medio.desfechos.forEach((d, i) => {
      expect(d.nivel).toBe("warn");
      expect(d.texto).toBe(porSlug.get(medio.slugs[i]!)!.encerramento.medio);
    });
    const rm = await lab(ivo, "GET", `/teste/${medio.sessaoId}/resultado`);
    expect(rm.json().data).toMatchObject({ aderenciaGeral: 60 });

    // Concluir um cenário já concluído devolve o mesmo desfecho (a tentativa 1 da sessão do Hugo).
    const [t1] = await sql(
      `SELECT id FROM leadership_lab.tentativa_cenario WHERE sessao_id = $1 AND ordem = 1`,
      [sessaoId]
    );
    const de_novo = await lab(hugo, "POST", `/teste/${t1.id}/concluir`);
    expect(de_novo.statusCode, de_novo.body).toBe(200);
    expect(de_novo.json().data.desfecho.outcomes[0].nivel).toBe("bad");
  });

  it("o acompanhamento do curador lê sessões e cenários do formato 2 sem quebrar", async () => {
    // Participante (origem "participante"): o teste interno da equipe não entra no acompanhamento.
    const jaz = await jogarTrilha(await pessoa(), aderente);
    expect(jaz.sessaoId).toBeTruthy();
    const sessoes = await lab(admin, "GET", "/acompanhamento/pessoas");
    expect(sessoes.statusCode, sessoes.body).toBe(200);
    const cenarios = await lab(admin, "GET", "/acompanhamento/cenarios");
    expect(cenarios.statusCode, cenarios.body).toBe(200);
    const lista = cenarios.json().data.cenarios as {
      slug: string;
      perguntas: { id: string; alternativas: unknown[] }[];
    }[];
    const dele = lista.find((c) => c.slug === jaz.slugs[0]);
    expect(dele).toBeDefined();
    expect(dele!.perguntas.map((p) => p.id)).toEqual(["q1", "q2", "q3", "q4", "q5"]);
    expect(dele!.perguntas.every((p) => p.alternativas.length === 3)).toBe(true);
  });
});
