// Gera o arquivo de PROPOSTA de reequilíbrio de tamanho dos 40 cenários (formato 2), juntando os mapas
// de reescrita de scripts/vies/lote-*.mjs. O original (docs/cenarios-lab-v2/original/cenarios_leadership.v1.0.json)
// NUNCA é alterado: a proposta sai num arquivo à parte, para revisão do RH.
// Uso: node scripts/gerar-proposta-vies.mjs <saida.json>
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const RAIZ = resolve(import.meta.dirname, "..");
const origem = JSON.parse(
  readFileSync(resolve(RAIZ, "docs/cenarios-lab-v2/original/cenarios_leadership.v1.0.json"), "utf8")
);
const saida = process.argv[2];
if (!saida) {
  console.error("Informe o arquivo de saída.");
  process.exit(2);
}

const dirMapas = resolve(import.meta.dirname, "vies");
const T = {};
for (const arq of readdirSync(dirMapas).filter((f) => /^lote-.*\.mjs$/.test(f)).sort()) {
  const { T: mapa } = await import(pathToFileURL(resolve(dirMapas, arq)).href);
  for (const [k, v] of Object.entries(mapa)) {
    if (k in T) {
      console.error(`Chave repetida em ${arq}: ${k}`);
      process.exit(1);
    }
    T[k] = v;
  }
}

const usados = new Set();
const reescritos = new Set();
const cenarios = origem.cenarios.map((orig) => {
  const c = structuredClone(orig);
  for (const p of c.perguntas)
    for (const a of p.alternativas) {
      const chave = `${c.id}:${p.n}:${a.id}`;
      if (T[chave]) {
        a.t = T[chave];
        usados.add(chave);
        reescritos.add(c.id);
      }
    }
  return c;
});
const sobra = Object.keys(T).filter((k) => !usados.has(k));
if (sobra.length) {
  console.error(`Chaves sem alternativa correspondente: ${sobra.join(", ")}`);
  process.exit(1);
}
writeFileSync(
  saida,
  JSON.stringify({ versao: `${origem.versao}-proposta-vies`, total: cenarios.length, cenarios }, null, 2) + "\n",
  "utf8"
);
console.log(
  `Proposta gravada: ${cenarios.length} cenários (${reescritos.size} reescritos), ${usados.size} alternativas reescritas.`
);
