// @vitest-environment jsdom
// Os 36 mundos declarativos e os 36 cenários ramificados: cada cenário fala só o vocabulário do seu mundo
// (toda chave e todo valor de efeito existem no mundo), cumpre o contrato do formato 2, e cada mundo
// desenha em todos os estados, com e sem movimento reduzido.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render } from "@testing-library/react";
import { validarCenarioV2 } from "@my-flux/shared";
import { describe, expect, it } from "vitest";
import { MundoDeclarativo } from "./mundo-declarativo";
import { pacoteDeDecl } from "./declarativo";
import { mundosDeclarativos } from "./mundos-decl";
import { pacoteDeCena } from "./pacotes";

const PASTA = resolve(__dirname, "../../../../../../docs/cenarios-lab-v2/ramificados");
const PASTA_DOS_PERFIS = resolve(PASTA, "../../cenarios-lab-perfis");
const jsonDe = (pasta: string) =>
  readdirSync(pasta)
    .filter((f) => f.endsWith(".json"))
    .map((f) => resolve(pasta, f));
const arquivos = [...jsonDe(PASTA), ...jsonDe(PASTA_DOS_PERFIS)];
const CLIMAS = ["calmo", "tenso", "critico"];

describe("cenários ramificados (36 gerais + 12 por perfil)", () => {
  it("há 48 cenários e 48 mundos declarativos, um para cada", () => {
    expect(arquivos).toHaveLength(48);
    expect(Object.keys(mundosDeclarativos)).toHaveLength(48);
  });

  describe.each(arquivos)("%s", (arquivo) => {
    const conteudo = JSON.parse(readFileSync(arquivo, "utf8"));
    const decl = mundosDeclarativos[conteudo.scenePack];

    it("cumpre o contrato do formato 2 e aponta para um mundo que existe", () => {
      expect(validarCenarioV2(conteudo).ok).toBe(true);
      expect(decl).toBeDefined();
    });

    it("todo efeito usa só chaves e valores do vocabulário do mundo", () => {
      const corpos = (conteudo.questions as { alternativas: { efeito?: Record<string, string> }[]; variantes?: Record<string, { alternativas: { efeito?: Record<string, string> }[] }> }[]).flatMap((q) => [q, ...Object.values(q.variantes ?? {})]);
      for (const corpo of corpos)
        for (const a of corpo.alternativas) {
          expect(a.efeito, "toda alternativa traz efeito").toBeDefined();
          for (const [chave, valor] of Object.entries(a.efeito ?? {})) {
            if (chave === "clima") expect(CLIMAS).toContain(valor);
            else {
              expect(Object.keys(decl!.frases), `chave ${chave}`).toContain(chave);
              expect(valor === "" || Object.keys(decl!.frases[chave]!).includes(valor), `${chave}=${valor}`).toBe(true);
            }
          }
        }
    });

    it("tem variantes de rumo nas perguntas 2 a 5 (crítico só da 3 em diante)", () => {
      const qs = conteudo.questions as { variantes?: Record<string, unknown> }[];
      expect(qs[0]!.variantes).toBeUndefined();
      for (const q of qs.slice(1)) expect(Object.keys(q.variantes ?? {})).toContain("tenso");
      for (const q of qs.slice(2)) expect(Object.keys(q.variantes ?? {})).toContain("critico");
    });
  });
});

describe("mundos declarativos", () => {
  describe.each(Object.keys(mundosDeclarativos))("%s", (id) => {
    const decl = mundosDeclarativos[id]!;
    const pacote = pacoteDeDecl(decl);
    const estados = [
      pacote.estadoInicial,
      ...Object.entries(decl.frases).flatMap(([chave, porValor]) => Object.keys(porValor).map((v) => ({ ...pacote.estadoInicial, [chave]: v })))
    ];

    it("desenha em todos os estados, com e sem movimento reduzido", () => {
      for (const estado of estados)
        for (const reduzido of [true, false]) {
          const { container, unmount } = render(
            <svg>
              <MundoDeclarativo decl={decl} estado={estado} reduzido={reduzido} />
            </svg>
          );
          expect(container.querySelectorAll("[data-peca]").length).toBe(decl.pecas.length);
          if (reduzido) expect(container.querySelectorAll("animate, animateTransform")).toHaveLength(0);
          unmount();
        }
    });

    it("a descrição acompanha o estado e há planos de câmera para as 5 perguntas", () => {
      expect(pacote.descrever(pacote.estadoInicial)).toContain(decl.intro);
      for (const [chave, porValor] of Object.entries(decl.frases))
        for (const [valor, frase] of Object.entries(porValor))
          expect(pacote.descrever({ ...pacote.estadoInicial, [chave]: valor })).toContain(frase);
      expect(Object.keys(decl.planos).length).toBeGreaterThanOrEqual(5);
      expect(pacoteDeCena(id).id).toBe(id);
    });
  });
});
