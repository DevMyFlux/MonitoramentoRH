import { readFileSync } from "node:fs";
import { join } from "node:path";
import fastifyStatic from "@fastify/static";
import { apiPrefix } from "@my-flux/config";
import type { ApiErrorShape } from "@my-flux/types";
import type { FastifyInstance, FastifyReply } from "fastify";

/**
 * Serve o frontend compilado.
 *
 * O index.html NUNCA é guardado em cache nem respondido com 304. Os buildpacks do Cloud Run zeram a
 * data dos arquivos (1980) e o index.html tem sempre o mesmo tamanho entre publicações, então o ETag
 * padrão (tamanho + data) não muda: o navegador ficava com a página antiga, que pede um JavaScript
 * que já não existe, e a tela ficava branca.
 */
export async function registrarSite(app: FastifyInstance, publicDir: string): Promise<void> {
  const pagina = readFileSync(join(publicDir, "index.html"), "utf8");
  const enviarPagina = (reply: FastifyReply) =>
    reply.type("text/html; charset=utf-8").header("Cache-Control", "no-store").send(pagina);

  await app.register(fastifyStatic, {
    root: publicDir,
    index: false,
    cacheControl: false,
    setHeaders(response, caminho) {
      // O Vite põe o hash do conteúdo no nome de tudo o que está em assets/.
      response.setHeader(
        "Cache-Control",
        /[\\/]assets[\\/]/.test(caminho) ? "public, max-age=31536000, immutable" : "no-cache"
      );
    }
  });

  app.get("/", (_request, reply) => enviarPagina(reply));
  app.get("/index.html", (_request, reply) => enviarPagina(reply));

  app.setNotFoundHandler((request, reply) => {
    if (request.url.startsWith(apiPrefix)) {
      const payload: ApiErrorShape = {
        code: "NOT_FOUND",
        message: "Rota nao encontrada.",
        details: {}
      };
      return reply.status(404).send(payload);
    }
    // Arquivo que não existe é 404: devolver a página no lugar de um .js deixa a tela branca.
    if (request.url.startsWith("/assets/"))
      return reply.status(404).header("Cache-Control", "no-store").type("text/plain").send("404");
    // As demais rotas são do React Router e resolvem pelo index.html.
    return enviarPagina(reply);
  });
}
