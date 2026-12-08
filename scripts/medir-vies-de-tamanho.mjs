// Mede o viés de tamanho das alternativas dos cenários do formato 2 (desenho da Fase 5, achado D7).
//
// O viés: se a alternativa aderente é quase sempre a MAIS LONGA, quem escolhe sempre a maior acerta sem
// ler o conteúdo. Por pergunta, a aderente é "a mais longa" quando é ESTRITAMENTE maior que as outras
// duas. Por acaso, com 3 alternativas, isso acontece em ~33% das perguntas.
//
// Uso: node scripts/medir-vies-de-tamanho.mjs [arquivo.json]   (padrão: docs/cenarios-lab-v2/cenarios_leadership.json)
// Só lê o arquivo: não escreve nada, não usa rede nem banco. Saída 0 sempre (é uma medição, não uma trava).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const RAIZ = resolve(import.meta.dirname, "..");
const arquivo = process.argv[2] ?? resolve(RAIZ, "docs/cenarios-lab-v2/cenarios_leadership.json");
const { cenarios } = JSON.parse(readFileSync(arquivo, "utf8"));

let perguntas = 0;
let maisLonga = 0;
let somaAderente = 0;
let somaOutras = 0;
let nOutras = 0;
const linhas = [];
for (const c of cenarios) {
  let longas = 0;
  for (const p of c.perguntas) {
    const aderente = p.alternativas.find((a) => a.a);
    const outras = p.alternativas.filter((a) => !a.a);
    perguntas++;
    somaAderente += aderente.t.length;
    for (const o of outras) {
      somaOutras += o.t.length;
      nOutras++;
    }
    if (outras.every((o) => o.t.length < aderente.t.length)) {
      longas++;
      maisLonga++;
    }
  }
  linhas.push(`${c.id.padEnd(7)} aderente é a mais longa em ${longas} de ${c.perguntas.length}`);
}
console.log(linhas.join("\n"));
const pct = ((maisLonga / perguntas) * 100).toFixed(1);
console.log(`\nTotal: ${maisLonga} de ${perguntas} perguntas (${pct}%) — esperado por acaso: ~33%`);
console.log(
  `Tamanho médio: aderente ${(somaAderente / perguntas).toFixed(0)} caracteres · outras ${(somaOutras / nOutras).toFixed(0)}`
);
