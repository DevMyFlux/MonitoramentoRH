// Cada profissional recebe o conteúdo do SEU cargo, e os cenários de cada perfil cobrem os três níveis.
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { publicoDoPerfilProfissional } from "./leadership-lab-teste.js";
import { avisosDoCenarioV2, validarCenarioV2 } from "./treinamento-schema-v2.js";

const pasta = fileURLToPath(new URL("../../../docs/cenarios-lab-perfis/", import.meta.url));
const cenarios = readdirSync(pasta).map((f) => JSON.parse(readFileSync(pasta + f, "utf8")));

describe("perfil profissional pelo cadastro", () => {
  it.each([
    [
      "rh",
      "Assistente de consultoria especializada em conformidade trabalhista e SST.",
      "consultoria-trabalhista-sst"
    ],
    ["operacional", "Analista de dados", "analise-dados-operacional"],
    ["comercial", "Representante de negócios", "comercial-negocios"],
    ["administrativo", "Auxiliar Administrativo", "apoio-administrativo"]
  ])("%s / %s", (areaSlug, cargo, publico) => {
    expect(publicoDoPerfilProfissional({ areaSlug, cargo })).toBe(publico);
  });

  it("outro cargo (ou outra área) não herda o conteúdo de um perfil específico", () => {
    for (const [areaSlug, cargo] of [
      ["rh", "Analista de recrutamento"],
      ["operacional", "Técnico de manutenção"],
      ["administrativo", "Coordenador administrativo"],
      ["financeiro", "Analista de dados"],
      ["comercial", null]
    ] as const)
      expect(publicoDoPerfilProfissional({ areaSlug, cargo })).toBeNull();
  });

  it.each([
    "consultoria-trabalhista-sst",
    "analise-dados-operacional",
    "comercial-negocios",
    "apoio-administrativo"
  ])("%s tem um cenário fácil, um médio e um difícil", (publico) => {
    const niveis = cenarios.filter((c) => c.publico === publico).map((c) => c.dificuldade);
    expect(niveis.sort()).toEqual([1, 2, 3]);
  });

  it("todos são válidos e a resposta certa não se entrega pelo tamanho", () => {
    for (const bruto of cenarios) {
      const r = validarCenarioV2(bruto);
      expect([bruto.slug, r.ok]).toEqual([bruto.slug, true]);
      if (r.ok) expect([bruto.slug, avisosDoCenarioV2(r.cenario)]).toEqual([bruto.slug, []]);
    }
  });
});
