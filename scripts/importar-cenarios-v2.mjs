// Importação dos 40 cenários do formato 2 (docs/cenarios-lab-v2) como RASCUNHO. Fase 5 da auditoria.
//
// Dois modos:
//  1. SEM FLAGS (padrão): só valida o arquivo, offline, com o MESMO validador do servidor. Não abre
//     rede, não lê banco, não precisa de credencial. Mostra o relatório e sai (0 = os 40 válidos).
//  2. --aplicar: envia o lote ao servidor de HOMOLOGAÇÃO (POST /api/v1/treinamentos/cenarios/importar).
//     Exige, juntas: --url <base>, --confirmo-homologacao, --confirmo-backup e a variável de ambiente
//     LEADERSHIP_IMPORT_TOKEN (token de um ADMIN ou DEV). O token NUNCA é impresso.
//
// O que o modo --aplicar faz e NÃO faz:
//  - cria cada cenário como rascunho, versão 1; repetido (mesmo slug) vira "já existe" e não é alterado
//    (por isso rodar duas vezes é seguro);
//  - NÃO aprova nada, NÃO atribui a turma, NÃO apaga nada, NÃO liga LAB_TESTE_FORMATO;
//  - recusa o site de produção conhecido e qualquer URL sem https (exceto localhost).
//
// Pré-requisito: o pacote compartilhado compilado (`pnpm --filter @my-flux/shared build`).
// Uso:  node scripts/importar-cenarios-v2.mjs [arquivo.json]
//       node scripts/importar-cenarios-v2.mjs --aplicar --url https://HOMOLOGACAO --confirmo-homologacao --confirmo-backup
// Saída: 0 = ok; 1 = cenário inválido ou servidor recusou; 2 = uso incorreto ou pré-requisito ausente.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const RAIZ = resolve(import.meta.dirname, "..");
const PADRAO = resolve(RAIZ, "docs/cenarios-lab-v2/cenarios_leadership.json");
/** Hosts de produção conhecidos: nunca recebem esta importação. */
const HOSTS_DE_PRODUCAO = ["gestao-rh-escalas.web.app", "gestao-rh-escalas.firebaseapp.com"];

const argumentos = process.argv.slice(2);
const flag = (nome) => argumentos.includes(nome);
const valorDe = (nome) => {
  const i = argumentos.indexOf(nome);
  return i >= 0 ? argumentos[i + 1] : undefined;
};
const arquivo = argumentos.find((a, i) => !a.startsWith("--") && argumentos[i - 1] !== "--url") ?? PADRAO;

function sair(codigo, mensagem) {
  console.error(mensagem);
  process.exit(codigo);
}

const dist = resolve(RAIZ, "packages/shared/dist/index.js");
if (!existsSync(dist))
  sair(2, "Compile o pacote compartilhado antes: pnpm --filter @my-flux/shared build");
const { validarEnvelopeV2 } = await import(pathToFileURL(dist).href);

if (!existsSync(arquivo)) sair(2, `Arquivo não encontrado: ${arquivo}`);
const envelope = JSON.parse(readFileSync(arquivo, "utf8"));
const relatorio = validarEnvelopeV2(envelope);
if (!relatorio.ok) {
  for (const p of relatorio.problemas) console.error(`Envelope recusado — ${p.caminho}: ${p.mensagem}`);
  process.exit(1);
}

// ---- relatório offline (sempre) ------------------------------------------------------------------
const porPublico = new Map();
for (const item of relatorio.itens)
  if (item.ok) porPublico.set(item.cenario.publico, (porPublico.get(item.cenario.publico) ?? 0) + 1);
console.log(`Pacote versão ${relatorio.versao}: ${relatorio.itens.length} cenários`);
console.log(`  válidos: ${relatorio.validos} · inválidos: ${relatorio.invalidos}`);
console.log(
  `  por público: ${[...porPublico].map(([p, n]) => `${p}=${n}`).join(", ") || "(nenhum)"}`
);
// A trilha sobe de dificuldade (1 comum, 2 média, 3 difícil): cada público precisa dos três níveis.
const niveis = new Map();
for (const item of relatorio.itens)
  if (item.ok) {
    const n = niveis.get(item.cenario.publico) ?? { 1: 0, 2: 0, 3: 0, sem: 0 };
    n[item.cenario.dificuldade ?? "sem"]++;
    niveis.set(item.cenario.publico, n);
  }
for (const [publico, n] of niveis) {
  console.log(`  dificuldade ${publico}: comum=${n[1]} média=${n[2]} difícil=${n[3]} sem nível=${n.sem}`);
  if (!n[1] || !n[2] || !n[3])
    console.log(`  AVISO: ${publico} não tem os três níveis; a trilha completa com o nível mais próximo.`);
}
const comAviso = relatorio.itens.filter((i) => i.ok && i.avisos.length > 0).length;
console.log(`  com aviso de viés de tamanho (não bloqueia): ${comAviso}`);
for (const item of relatorio.itens)
  if (!item.ok)
    for (const p of item.problemas)
      console.error(`  INVÁLIDO #${item.indice} (${item.slug ?? "sem slug"}) — ${p.caminho}: ${p.mensagem}`);
if (relatorio.invalidos > 0) process.exit(1);

if (!flag("--aplicar")) {
  console.log("\nSó validação (nada foi enviado). Para importar em homologação, veja o cabeçalho deste script.");
  process.exit(0);
}

// ---- modo --aplicar -------------------------------------------------------------------------------
const url = valorDe("--url");
if (!url) sair(2, "--aplicar exige --url <endereço da API de HOMOLOGAÇÃO>.");
if (!flag("--confirmo-homologacao"))
  sair(2, "--aplicar exige --confirmo-homologacao (declara que a URL é de homologação, não de produção).");
if (!flag("--confirmo-backup"))
  sair(2, "--aplicar exige --confirmo-backup (declara que há backup de banco VALIDADO, restaurado em teste).");
const token = process.env.LEADERSHIP_IMPORT_TOKEN;
if (!token) sair(2, "Defina a variável de ambiente LEADERSHIP_IMPORT_TOKEN (token de ADMIN ou DEV).");

let alvo;
try {
  alvo = new URL(url);
} catch {
  sair(2, "--url inválida.");
}
const local = ["localhost", "127.0.0.1", "[::1]"].includes(alvo.hostname);
if (alvo.protocol !== "https:" && !local) sair(2, "Use https (http só para localhost).");
if (HOSTS_DE_PRODUCAO.some((h) => alvo.hostname === h || alvo.hostname.endsWith(`.${h}`)))
  sair(2, `Recusado: ${alvo.hostname} é de PRODUÇÃO. Esta importação só vale para homologação.`);

console.log(`\nEnviando ${relatorio.itens.length} cenários como RASCUNHO para ${alvo.origin} ...`);
const resposta = await fetch(new URL("/api/v1/treinamentos/cenarios/importar", alvo), {
  method: "POST",
  headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
  body: JSON.stringify({ cenarios: envelope.cenarios })
});
const corpo = await resposta.json().catch(() => null);
if (!resposta.ok) {
  // Mostra só o código e a mensagem do servidor; nunca o cabeçalho de autorização.
  sair(1, `O servidor recusou (HTTP ${resposta.status}): ${corpo?.code ?? ""} ${corpo?.message ?? ""}`.trim());
}
const d = corpo.data;
console.log(`  criados: ${d.criados} · já existiam: ${d.jaExistem} · inválidos: ${d.invalidos}`);
for (const item of d.itens)
  console.log(`  ${String(item.indice).padStart(2)} ${item.estado.padEnd(9)} ${item.slug ?? ""}`);
console.log("\nNada foi aprovado nem atribuído. Os cenários estão em RASCUNHO, para revisão.");
process.exit(d.invalidos > 0 ? 1 : 0);
