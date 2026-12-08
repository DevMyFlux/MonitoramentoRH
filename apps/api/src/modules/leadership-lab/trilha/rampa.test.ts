import { describe, expect, it } from "vitest";
import { escolherEmRampa, nivelDaPosicao, nivelDoConteudo } from "./rampa.js";

const c = (id: string, nivel: number) => ({ id, nivel });
// Sem sorteio: a ordem de entrada decide os empates.
const semSorteio = <U>(l: readonly U[]) => [...l];
const ids = (l: { id: string }[]) => l.map((x) => x.id).join(",");

describe("nivelDaPosicao", () => {
  it("sobe de 1 a 3 conforme o tamanho da trilha", () => {
    expect([0, 1, 2].map((i) => nivelDaPosicao(i, 3))).toEqual([1, 2, 3]);
    expect(nivelDaPosicao(0, 1)).toBe(1);
    expect([0, 1].map((i) => nivelDaPosicao(i, 2))).toEqual([1, 3]);
    expect([0, 1, 2, 3, 4].map((i) => nivelDaPosicao(i, 5))).toEqual([1, 2, 2, 3, 3]);
  });
});

describe("nivelDoConteudo", () => {
  it("lê o nível válido e cai no médio quando falta ou é inválido", () => {
    expect(nivelDoConteudo({ dificuldade: 1 })).toBe(1);
    expect(nivelDoConteudo({ dificuldade: 3 })).toBe(3);
    expect(nivelDoConteudo({})).toBe(2);
    expect(nivelDoConteudo({ dificuldade: 7 })).toBe(2);
    expect(nivelDoConteudo(null)).toBe(2);
    expect(nivelDoConteudo([1])).toBe(2);
  });
});

describe("escolherEmRampa", () => {
  const pool = [c("d1", 3), c("m1", 2), c("c1", 1), c("c2", 1), c("m2", 2), c("d2", 3)];

  it("monta comum, média e difícil, nessa ordem", () => {
    const r = escolherEmRampa({ ineditos: pool, jaFeitos: [], quantos: 3, embaralhar: semSorteio });
    expect(r.map((x) => x.nivel)).toEqual([1, 2, 3]);
    expect(ids(r)).toBe("c1,m1,d1");
  });

  it("o sorteio vale só dentro do nível", () => {
    const inverte = <U>(l: readonly U[]) => [...l].reverse();
    const r = escolherEmRampa({ ineditos: pool, jaFeitos: [], quantos: 3, embaralhar: inverte });
    expect(r.map((x) => x.nivel)).toEqual([1, 2, 3]);
    expect(ids(r)).toBe("c2,m2,d2");
  });

  it("falta nível entre os inéditos: usa o mais perto e a trilha continua em ordem crescente", () => {
    const so = [c("m1", 2), c("m2", 2), c("d1", 3)];
    const r = escolherEmRampa({ ineditos: so, jaFeitos: [], quantos: 3, embaralhar: semSorteio });
    expect(r.map((x) => x.nivel)).toEqual([2, 2, 3]);
    expect(new Set(r.map((x) => x.id)).size).toBe(3);
  });

  it("inédito vem antes de repetir, mesmo de outro nível; só então os feitos há mais tempo", () => {
    const r = escolherEmRampa({
      ineditos: [c("m1", 2)],
      jaFeitos: [c("c1", 1), c("d1", 3)],
      quantos: 3,
      embaralhar: semSorteio
    });
    expect(ids(r)).toBe("c1,m1,d1");
  });

  it("entre os já feitos, o nível-alvo manda e o mais antigo desempata", () => {
    const r = escolherEmRampa({
      ineditos: [],
      jaFeitos: [c("c1", 1), c("c2", 1), c("m1", 2), c("d1", 3)],
      quantos: 3,
      embaralhar: semSorteio
    });
    expect(ids(r)).toBe("c1,m1,d1");
  });

  it("nunca repete um cenário nem passa do que existe", () => {
    const r = escolherEmRampa({
      ineditos: [c("a", 2)],
      jaFeitos: [c("b", 2)],
      quantos: 5,
      embaralhar: semSorteio
    });
    expect(ids(r)).toBe("a,b");
  });

  it("sem níveis (todos médios, como no formato 1), é o de sempre: inéditos sorteados e depois os mais antigos", () => {
    const todos = ["a", "b", "c", "d"].map((id) => c(id, 2));
    const r = escolherEmRampa({
      ineditos: todos.slice(0, 2),
      jaFeitos: todos.slice(2),
      quantos: 3,
      embaralhar: semSorteio
    });
    expect(ids(r)).toBe("a,b,c");
  });
});
