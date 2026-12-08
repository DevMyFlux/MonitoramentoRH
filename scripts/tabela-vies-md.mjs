// Gera as tabelas "antes/depois" (markdown) da proposta de reequilíbrio de tamanho, para revisão do RH.
// Só leitura: compara o original com o arquivo de proposta e imprime em stdout.
// Uso: node scripts/tabela-vies-md.mjs <proposta.json> [base.json] > tabelas.md   (base: o original v1.0 se omitida)
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const RAIZ = resolve(import.meta.dirname, "..");
const orig = JSON.parse(
  readFileSync(process.argv[3] ?? resolve(RAIZ, "docs/cenarios-lab-v2/original/cenarios_leadership.v1.0.json"), "utf8")
);
const prop = JSON.parse(readFileSync(process.argv[2], "utf8"));
const SENSIVEIS = new Set(["RH-05", "RH-08", "SUP-02"]);
const SST = new Set(["SUP-01", "SUP-02", "SUP-09"]);

const maisLongas = (c) =>
  c.perguntas.filter((p) => {
    const ader = p.alternativas.find((a) => a.a).t.length;
    return ader > Math.max(...p.alternativas.filter((a) => !a.a).map((a) => a.t.length));
  }).length;
const media = (cs, aderente) => {
  const v = cs.flatMap((c) => c.perguntas.flatMap((p) => p.alternativas.filter((a) => !!a.a === aderente).map((a) => a.t.length)));
  return Math.round(v.reduce((x, y) => x + y, 0) / v.length);
};
const esc = (s) => s.replaceAll("|", "\|");

console.log("### Resumo por cenário\n");
console.log("| Cenário | Aderente é a mais longa (antes → depois) | Observação |");
console.log("|---|---|---|");
for (const o of orig.cenarios) {
  const n = prop.cenarios.find((x) => x.id === o.id);
  const obs = [SENSIVEIS.has(o.id) ? "sensível — RH/jurídico" : "", SST.has(o.id) ? "conferir com SST" : ""].filter(Boolean).join("; ");
  console.log(`| ${o.id} — ${o.titulo} | ${maisLongas(o)} de 5 → ${maisLongas(n)} de 5 | ${obs} |`);
}
console.log(`\nMédia de caracteres, aderente / outras — antes: ${media(orig.cenarios, true)} / ${media(orig.cenarios, false)}; depois: ${media(prop.cenarios, true)} / ${media(prop.cenarios, false)}.\n`);

console.log("### Todas as alternativas alteradas\n");
for (const o of orig.cenarios) {
  const n = prop.cenarios.find((x) => x.id === o.id);
  const linhas = [];
  o.perguntas.forEach((p, i) =>
    p.alternativas.forEach((a, j) => {
      const b = n.perguntas[i].alternativas[j];
      if (a.t === b.t) return;
      linhas.push(`| ${p.n} | ${a.id}${a.a ? " ✔ aderente" : ""} | ${esc(a.t)} (${a.t.length}) | ${esc(b.t)} (${b.t.length}) | ${esc(a.c)} |`);
    })
  );
  const marca = SENSIVEIS.has(o.id) ? " — SENSÍVEL (revisão do RH/jurídico)" : SST.has(o.id) ? " — conferir com SST" : "";
  console.log(`#### ${o.id} — ${o.titulo}${marca}\n`);
  console.log("| Pergunta | Alt. | Antes | Depois | Reação (mantida) |");
  console.log("|---|---|---|---|---|");
  console.log(linhas.join("\n") + "\n");
}
