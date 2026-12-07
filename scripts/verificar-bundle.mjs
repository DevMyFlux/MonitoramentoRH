// Trava de build (achado S-03): falha se o front já compilado contiver algo que não pode ir a produção.
//
// O front tem um "modo de teste" (VITE_MODO_TESTE_SEM_LOGIN=true) que embute o e-mail e a senha de uma
// conta do seed no pacote. Desligado por padrão; esta verificação garante que um erro de variável no
// pipeline não publique a credencial. NUNCA imprime o trecho encontrado: só o arquivo e o padrão.
//
// Uso: node scripts/verificar-bundle.mjs [pasta-do-build]   (padrão: apps/web/dist)
// Saída: 0 = limpo; 1 = achou algo; 2 = pasta inexistente ou vazia (nada foi verificado).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** Padrões proibidos no pacote publicado. Só o nome do padrão aparece no relatório. */
// São os e-mails das contas privilegiadas do seed (o modo de teste entra como a conta dev@). O e-mail
// da conta de participante (comum@) aparece de propósito num aviso do Lab e não entra aqui.
export const PADROES_PROIBIDOS = [
  {
    nome: "e-mail de conta privilegiada do seed (dev@, admin@ ou rh@ + domínio local)",
    regex: /(?:dev|admin|rh)@myflux\.local/i
  }
];

const EXTENSOES = new Set([
  ".js",
  ".mjs",
  ".cjs",
  ".css",
  ".html",
  ".json",
  ".map",
  ".txt",
  ".svg"
]);

function arquivosDe(pasta) {
  const lista = [];
  for (const nome of readdirSync(pasta)) {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) lista.push(...arquivosDe(caminho));
    else if (EXTENSOES.has(nome.slice(nome.lastIndexOf(".")).toLowerCase())) lista.push(caminho);
  }
  return lista;
}

/** Devolve { verificados, achados: [{ arquivo, padrao }] }. Lança se a pasta não existe. */
export function verificarBundle(pasta) {
  const arquivos = arquivosDe(pasta);
  const achados = [];
  for (const arquivo of arquivos) {
    const texto = readFileSync(arquivo, "utf8");
    for (const { nome, regex } of PADROES_PROIBIDOS)
      if (regex.test(texto)) achados.push({ arquivo: relative(pasta, arquivo), padrao: nome });
  }
  return { verificados: arquivos.length, achados };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const raiz = resolve(fileURLToPath(new URL("..", import.meta.url)));
  const pasta = resolve(process.argv[2] ?? join(raiz, "apps", "web", "dist"));
  let resultado;
  try {
    resultado = verificarBundle(pasta);
  } catch {
    console.error(
      `verificar-bundle: pasta não encontrada (${pasta}). Rode o build do front antes.`
    );
    process.exit(2);
  }
  if (resultado.verificados === 0) {
    console.error(`verificar-bundle: nenhum arquivo para verificar em ${pasta}.`);
    process.exit(2);
  }
  if (resultado.achados.length > 0) {
    console.error("verificar-bundle: o pacote contém conteúdo que não pode ir a produção:");
    for (const a of resultado.achados) console.error(`  - ${a.arquivo}: ${a.padrao}`);
    console.error(
      "Confira se o build foi feito com VITE_MODO_TESTE_SEM_LOGIN=true; o build de produção não pode ter."
    );
    process.exit(1);
  }
  console.log(`verificar-bundle: ${resultado.verificados} arquivos verificados, nenhum achado.`);
}
