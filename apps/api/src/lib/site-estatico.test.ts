import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Fastify from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { registrarSite } from "./site-estatico.js";

describe("site estático (proteção contra tela branca)", () => {
  const pasta = mkdtempSync(join(tmpdir(), "site-"));
  const app = Fastify();

  beforeAll(async () => {
    mkdirSync(join(pasta, "assets"));
    writeFileSync(join(pasta, "index.html"), "<!doctype html><title>pagina</title>");
    writeFileSync(join(pasta, "assets", "index-abc123.js"), "export default 1;");
    await registrarSite(app, pasta);
  });

  afterAll(async () => {
    await app.close();
    rmSync(pasta, { recursive: true, force: true });
  });

  it.each(["/", "/index.html", "/login", "/lab/teste/1"])(
    "%s entrega a página sem cache e nunca responde 304",
    async (url) => {
      const resposta = await app.inject({
        url,
        headers: {
          "if-none-match": 'W/"1cb-49773873e8"',
          "if-modified-since": "Tue, 01 Jan 1980 00:00:01 GMT"
        }
      });
      expect(resposta.statusCode).toBe(200);
      expect(resposta.headers["cache-control"]).toBe("no-store");
      expect(resposta.headers.etag).toBeUndefined();
      expect(resposta.body).toContain("pagina");
    }
  );

  it("guarda os assets com hash por um ano", async () => {
    const resposta = await app.inject({ url: "/assets/index-abc123.js" });
    expect(resposta.statusCode).toBe(200);
    expect(resposta.headers["cache-control"]).toContain("immutable");
    expect(resposta.headers["content-type"]).toContain("javascript");
  });

  it("asset que não existe é 404, não a página", async () => {
    const resposta = await app.inject({ url: "/assets/index-antigo.js" });
    expect(resposta.statusCode).toBe(404);
    expect(resposta.body).not.toContain("pagina");
  });

  it("rota de API que não existe continua devolvendo JSON 404", async () => {
    const resposta = await app.inject({ url: "/api/v1/nada" });
    expect(resposta.statusCode).toBe(404);
    expect(resposta.json()).toMatchObject({ code: "NOT_FOUND" });
  });
});
