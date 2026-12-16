// Monta o JSON importável de uma rodada de cenários por perfil profissional (docs/cenarios-lab-perfis-rodadas).
// Uso: node scripts/gerar-cenarios-perfis.mjs 02   (lê docs/cenarios-lab-perfis/fontes/rodada-02.mjs)
//
// Cada fonte descreve um cenário de forma compacta:
//   { id, perfil: "cons"|"dados"|"com"|"apoio", nivel: 1|2|3, titulo, tema, visual, intro,
//     q: [ { cena, pergunta, alts: [[texto, reacao] x3], ponte?: [ok, ruim1, ruim2?] } x5 ],
//     enc: [alto, medio, baixo] }
//  - a 1ª alternativa de cada pergunta é a ADERENTE; o script reparte a posição dela entre A, B e C;
//  - `ponte` (da 2ª pergunta em diante) conta o que aconteceu depois da resposta da pergunta anterior:
//    na ordem das alternativas escritas ([aderente, ruim1, ruim2]); com dois textos, o 2º vale para as duas ruins;
//  - o efeito de cena (a peça que acende e o clima) é gerado: a decisão N acende o objeto N do mundo do perfil.
// O resultado passa pelo validador do formato 2 antes de ser gravado; não grava se algo estiver fora do contrato.
import { readFileSync, writeFileSync } from "node:fs";

const RAIZ = new URL("../", import.meta.url);
const rodada = process.argv[2];
if (!rodada) throw new Error("Informe a rodada, por exemplo: node scripts/gerar-cenarios-perfis.mjs 02");

const { validarCenarioV2 } = await import(new URL("packages/shared/dist/index.js", RAIZ));
const fontes = (await import(new URL(`docs/cenarios-lab-perfis/fontes/rodada-${rodada}.mjs`, RAIZ).href)).default;

const PERFIS = {
  cons: { publico: "consultoria-trabalhista-sst", area: "rh", pacote: "cons-generico", chaves: ["registro", "equipe", "cliente", "prazo", "plano"] },
  dados: { publico: "analise-dados-operacional", area: "operacao", pacote: "dados-generico", chaves: ["base", "fonte", "analise", "gestor", "relatorio"] },
  com: { publico: "comercial-negocios", area: "comercial", pacote: "com-generico", chaves: ["cliente", "proposta", "conversa", "prazo", "registro"] },
  apoio: { publico: "apoio-administrativo", area: "gestao", pacote: "apoio-generico", chaves: ["pedido", "fornecedor", "prazo", "controle", "registro"] }
};
const LETRAS = ["A", "B", "C"];

function montar(fonte, numero) {
  const perfil = PERFIS[fonte.perfil];
  if (!perfil) throw new Error(`${fonte.id}: perfil desconhecido`);
  if (fonte.q.length !== 5) throw new Error(`${fonte.id}: precisa de 5 perguntas`);
  const arrumadas = fonte.q.map((q, k) => {
    // A posição final de cada alternativa escrita: a aderente vai para (numero + k) % 3; as outras preenchem o resto.
    const posAderente = (numero + k) % 3;
    const destinos = [posAderente, ...[0, 1, 2].filter((p) => p !== posAderente)];
    const finais = new Array(3);
    q.alts.forEach((alt, i) => (finais[destinos[i]] = { escrita: i, alt }));
    return { q, finais };
  });
  const questions = arrumadas.map(({ q, finais }, k) => {
    const alternativas = finais.map(({ escrita, alt }, pos) => ({
      id: LETRAS[pos],
      texto: alt[0],
      reacao: alt[1],
      aderente: escrita === 0,
      efeito: { [perfil.chaves[k]]: escrita === 0 ? "ok" : "ruim", clima: escrita === 0 ? "calmo" : "tenso" }
    }));
    const saida = { cena: q.cena, pergunta: q.pergunta };
    if (k > 0) {
      if (!q.ponte) throw new Error(`${fonte.id}: pergunta ${k + 1} sem ponte`);
      const anterior = arrumadas[k - 1].finais;
      saida.ponte = Object.fromEntries(
        anterior.map(({ escrita }, pos) => [LETRAS[pos], q.ponte[Math.min(escrita, q.ponte.length - 1)]])
      );
    }
    saida.alternativas = alternativas;
    return saida;
  });
  return {
    formato: 2,
    slug: fonte.id,
    area: perfil.area,
    title: fonte.titulo,
    tema: fonte.tema,
    dificuldade: fonte.nivel,
    visual: fonte.visual,
    intro: fonte.intro,
    publico: perfil.publico,
    locale: "pt-BR",
    exemplo: true,
    scenePack: perfil.pacote,
    questions,
    encerramento: { alto: fonte.enc[0], medio: fonte.enc[1], baixo: fonte.enc[2] },
    faixas: { altoMin: 4, medioMin: 2 }
  };
}

const saida = fontes.map((f, i) => montar(f, i));
const problemas = [];
const ids = new Set();
for (const c of saida) {
  if (ids.has(c.slug)) problemas.push(`${c.slug}: id repetido`);
  ids.add(c.slug);
  const r = validarCenarioV2(c);
  if (!r.ok) for (const p of r.problemas) problemas.push(`${c.slug} ${p.caminho}: ${p.mensagem}`);
}
const existentes = new Set(
  JSON.parse(readFileSync(new URL("docs/cenarios-lab-perfis-importar.json", RAIZ), "utf8")).map((c) => c.slug)
);
for (const c of saida) if (existentes.has(c.slug)) problemas.push(`${c.slug}: já existe na rodada 1`);
if (problemas.length) {
  console.error(problemas.join("\n"));
  process.exit(1);
}
const destino = new URL(`docs/cenarios-lab-perfis-rodadas/rodada-${rodada}.json`, RAIZ);
writeFileSync(destino, JSON.stringify(saida, null, 2) + "\n", "utf8");
const por = {};
for (const c of saida) por[`${c.publico}/${c.dificuldade}`] = (por[`${c.publico}/${c.dificuldade}`] ?? 0) + 1;
console.log(`rodada ${rodada}: ${saida.length} cenários válidos`, por);
