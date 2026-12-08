// Grava a proposta aprovada (textos reescritos + dificuldade) como conteúdo-fonte dos 40 cenários do
// formato 2: docs/cenarios-lab-v2/cenarios_leadership.json. O original fica em docs/cenarios-lab-v2/original/.
// Uso: node scripts/aplicar-proposta-na-fonte.mjs <proposta-vies-40.json>
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { DIFICULDADE } from "./vies/dificuldade.mjs";

const RAIZ = resolve(import.meta.dirname, "..");
const proposta = JSON.parse(readFileSync(process.argv[2], "utf8"));
const cenarios = proposta.cenarios.map((c) => {
  const nivel = DIFICULDADE[c.id];
  if (![1, 2, 3].includes(nivel)) throw new Error(`Sem dificuldade para ${c.id}`);
  const { id, titulo, tema, ...resto } = c;
  return { id, titulo, tema, dificuldade: nivel, ...resto };
});
const sobra = Object.keys(DIFICULDADE).filter((id) => !cenarios.some((c) => c.id === id));
if (sobra.length) throw new Error(`Dificuldade para cenário inexistente: ${sobra.join(", ")}`);
writeFileSync(
  resolve(RAIZ, "docs/cenarios-lab-v2/cenarios_leadership.json"),
  JSON.stringify({ versao: "1.2", total: cenarios.length, cenarios }, null, 2) + "\n",
  "utf8"
);
console.log(`Fonte atualizada: ${cenarios.length} cenários.`);
