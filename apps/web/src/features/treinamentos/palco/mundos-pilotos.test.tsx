// @vitest-environment jsdom
// Os mundos dos 4 pilotos da narrativa ramificada: cada um desenha em todos os estados que as
// alternativas mandam (com e sem movimento reduzido), a descrição em texto acompanha o estado e o
// movimento reduzido não anima nada.
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { pacoteDeCena } from "./pacotes";
import { MundoDoPacote } from "./mundos";

const ESTADOS: Record<string, Record<string, string>[]> = {
  "adm-dois-chefes": [
    {},
    { ponteiros: "alinhados", cartoes: "fila", chefeA: "ok", chefeB: "ok", clima: "calmo", canal: "ok" },
    { ponteiros: "domina", cartoes: "rachados", chefeB: "irritado", clima: "critico" },
    { cartoes: "caindo", chefeA: "irritado", clima: "critico" }
  ],
  "coo-esfera-disputada": [
    {},
    { esfera: "dividida", areaA: "ok", areaB: "ok", agenda: "ok", clima: "calmo" },
    { esfera: "lado", areaB: "irritada", clima: "tenso" },
    { esfera: "rachada", areaA: "irritada", areaB: "irritada", clima: "critico" }
  ],
  "rh-redemoinho": [
    {},
    { redemoinho: "calmo", mesa: "regras", clima: "calmo" },
    { redemoinho: "fio", mesa: "acordo", colegaA: "ok", colegaB: "ok", equipe: "ok", clima: "calmo" },
    { redemoinho: "volta", colegaA: "irritado", equipe: "tensa", clima: "critico" }
  ],
  "sup-kanban-3d": [
    {},
    { fila: "ordenada", diretor: "ok", equipe: "ok", registro: "ok", emergencia: "absorvida", clima: "calmo" },
    { fila: "furada", diretor: "irritado", emergencia: "sim", clima: "tenso" },
    { fila: "furada", equipe: "cansada", clima: "critico" }
  ]
};

describe.each(Object.entries(ESTADOS))("mundo %s", (id, estados) => {
  const pacote = pacoteDeCena(id);

  it("é um pacote conhecido (não cai no genérico) e tem os planos de câmera das 5 perguntas", () => {
    expect(pacote.id).toBe(id);
    expect(Object.keys(pacote.planos).length).toBeGreaterThanOrEqual(5);
  });

  it.each([false, true])("desenha todos os estados sem quebrar (movimento reduzido: %s)", (reduzido) => {
    for (const estado of estados) {
      const { container, unmount } = render(
        <svg>
          <MundoDoPacote pacote={id} estado={{ ...pacote.estadoInicial, ...estado }} reduzido={reduzido} />
        </svg>
      );
      expect(container.querySelector("g")).toBeTruthy();
      if (reduzido) expect(container.querySelector("animate, animateTransform")).toBeNull();
      unmount();
    }
  });

  it("a descrição em texto muda com o estado (leitor de tela)", () => {
    const inicial = pacote.descrever({ ...pacote.estadoInicial });
    const ultimo = pacote.descrever({ ...pacote.estadoInicial, ...estados.at(-1)! });
    expect(inicial.length).toBeGreaterThan(20);
    expect(ultimo).not.toBe(inicial);
  });

  it("o clima aparece no HUD, em texto (não só pela cor)", () => {
    const [clima] = pacote.indicadores!({ ...pacote.estadoInicial, clima: "critico" });
    expect(clima).toMatchObject({ rotulo: "Clima", valor: "Crítico", tom: "risco" });
  });
});
