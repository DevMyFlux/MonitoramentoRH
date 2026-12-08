// A rampa de dificuldade da trilha: o 1º cenário é o mais simples e o último, o mais difícil.
// Funções puras (sem banco): quem escolhe os cenários as chama com o que já sabe.
//
// Regras, nesta ordem:
//  1. cada POSIÇÃO da trilha tem um nível-alvo (3 cenários: 1, 2, 3; 1 cenário: 1; 2: 1 e 3);
//  2. os INÉDITOS vêm antes dos já feitos (nunca se repete um cenário na mesma trilha);
//  3. entre os candidatos, vale o nível mais perto do alvo; empate: o sorteio (inéditos) ou o que a
//     pessoa fez há mais tempo (já feitos);
//  4. no fim, a trilha sai em ordem de nível crescente, mesmo quando faltou cenário do nível-alvo.
// Quando todos os cenários têm o mesmo nível (formato 1), o resultado é o de sempre: sorteio dos
// inéditos e, se faltar, os feitos há mais tempo.
import { TREINO_V2_DIFICULDADE_PADRAO } from "@my-flux/shared";

export type ComNivel = { nivel: number };

/** O nível-alvo da posição `i` (0 a quantos-1) numa trilha de `quantos` cenários: sobe de 1 a 3. */
export function nivelDaPosicao(i: number, quantos: number): number {
  if (quantos <= 1) return 1;
  return Math.round(1 + (i * 2) / (quantos - 1));
}

/** O nível de um conteúdo gravado: o `dificuldade` válido do formato 2 ou, sem ele, o padrão (médio). */
export function nivelDoConteudo(conteudo: unknown): number {
  if (typeof conteudo !== "object" || conteudo === null || Array.isArray(conteudo))
    return TREINO_V2_DIFICULDADE_PADRAO;
  const d = (conteudo as { dificuldade?: unknown }).dificuldade;
  return d === 1 || d === 2 || d === 3 ? d : TREINO_V2_DIFICULDADE_PADRAO;
}

/** O índice do candidato mais perto do alvo (o primeiro, em caso de empate); -1 se a lista é vazia. */
function maisPerto(lista: readonly ComNivel[], alvo: number): number {
  let melhor = -1;
  let distancia = Number.POSITIVE_INFINITY;
  lista.forEach((c, i) => {
    const d = Math.abs(c.nivel - alvo);
    if (d < distancia) {
      distancia = d;
      melhor = i;
    }
  });
  return melhor;
}

/**
 * Escolhe `quantos` cenários em rampa. `ineditos` são os que a pessoa nunca fez; `jaFeitos`, os que
 * já fez, JÁ ORDENADOS do feito há mais tempo para o mais recente.
 */
export function escolherEmRampa<T extends ComNivel>(args: {
  ineditos: readonly T[];
  jaFeitos: readonly T[];
  quantos: number;
  embaralhar: <U>(lista: readonly U[]) => U[];
}): T[] {
  const ineditos = args.embaralhar(args.ineditos);
  const feitos = [...args.jaFeitos];
  const escolhidos: T[] = [];
  for (let i = 0; i < args.quantos; i++) {
    const alvo = nivelDaPosicao(i, args.quantos);
    const deNovo = maisPerto(ineditos, alvo);
    if (deNovo >= 0) {
      escolhidos.push(...ineditos.splice(deNovo, 1));
      continue;
    }
    const deVelho = maisPerto(feitos, alvo);
    if (deVelho < 0) break;
    escolhidos.push(...feitos.splice(deVelho, 1));
  }
  // Array.prototype.sort é estável: dentro do mesmo nível, a ordem da escolha se mantém.
  return escolhidos.sort((a, b) => a.nivel - b.nivel);
}
