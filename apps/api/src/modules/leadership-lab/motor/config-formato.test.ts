// O formato dos cenários servidos no teste por cenários: 1 (padrão) ou 2, ligado por ambiente.
import { describe, expect, it } from "vitest";
import { lerConfigDoLab } from "./config.js";

const ler = (extra: Record<string, string> = {}) =>
  lerConfigDoLab({ LAB_TOLERANCIA_TEMPO_S: "0", ...extra });

describe("LAB_TESTE_FORMATO", () => {
  it("sem a variável, é o formato 1 (ligar o 2 é uma decisão explícita)", () => {
    expect(ler().formatoDoTeste).toBe(1);
    expect(ler({ LAB_TESTE_FORMATO: "" }).formatoDoTeste).toBe(1);
  });

  it("aceita 1 e 2", () => {
    expect(ler({ LAB_TESTE_FORMATO: "1" }).formatoDoTeste).toBe(1);
    expect(ler({ LAB_TESTE_FORMATO: " 2 " }).formatoDoTeste).toBe(2);
  });

  it.each(["3", "0", "dois", "2.0"])("recusa %s na subida", (valor) => {
    expect(() => ler({ LAB_TESTE_FORMATO: valor })).toThrow(/LAB_TESTE_FORMATO/);
  });
});
