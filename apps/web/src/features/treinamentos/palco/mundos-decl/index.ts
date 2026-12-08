// O registro de todos os mundos declarativos, pelo id do pacote de cena.
import type { MundoDecl } from "../declarativo";
import { mundosAdm } from "./adm";
import { mundosCoo } from "./coo";
import { mundosRh } from "./rh";
import { mundosSup } from "./sup";

export const mundosDeclarativos: Readonly<Record<string, MundoDecl>> = Object.fromEntries(
  [...mundosAdm, ...mundosCoo, ...mundosRh, ...mundosSup].map((m) => [m.id, m])
);
