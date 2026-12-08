// Gera o arquivo de PROPOSTA do piloto de reequilíbrio de tamanho (4 cenários). Só leitura do original:
// o arquivo de entrada nunca é alterado; a proposta sai num arquivo à parte, para revisão do RH.
// Uso: node scripts/gerar-piloto-vies.mjs <saida.json>
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const RAIZ = resolve(import.meta.dirname, "..");
const origem = JSON.parse(
  readFileSync(resolve(RAIZ, "docs/cenarios-lab-v2/original/cenarios_leadership.v1.0.json"), "utf8")
);
const saida = process.argv[2];
if (!saida) {
  console.error("Informe o arquivo de saída.");
  process.exit(2);
}

// "ID:pergunta:letra" -> { t: novo texto, c?: nova reação }. A ideia de cada alternativa é a mesma
// (por isso a reação e a ponte seguinte continuam valendo); muda o tamanho e a verossimilhança.
const T = {
  "ADM-01:1:A": "Corrigir as datas no sistema para os alertas pararem de aparecer.",
  "ADM-01:1:B": "Listar quem venceu e quem vence e avisar gestores e saúde ocupacional.",
  "ADM-01:1:C": "Esperar o próximo ciclo de revisão para tratar tudo de uma vez.",
  "ADM-01:2:A": "Pedir agendamento urgente e restringir atividades conforme a regra.",
  "ADM-01:2:B": "Afastar os vencidos da escala hoje, sem avisar gestores nem equipe.",
  "ADM-01:2:C": "Liberar os vencidos por exceção até o exame ser reagendado.",
  "ADM-01:3:A": "Mandar uma mensagem curta só com o aviso de que o exame venceu.",
  "ADM-01:3:B": "Cobrar o colaborador pelo vencimento como se fosse falha dele.",
  "ADM-01:4:A": "Pedir que cada gestor controle os vencimentos do seu jeito.",
  "ADM-01:4:B": "Criar alertas de 60, 30 e 15 dias, com responsável definido.",
  "ADM-01:4:C": "Confiar na memória da equipe e conferir quando der tempo.",
  "ADM-01:5:A": "Registrar as ações e guardar a evidência para auditoria.",
  "ADM-01:5:B": "Resolver tudo sem registro formal para ganhar tempo.",
  "ADM-01:5:C": "Limpar o histórico antigo para o sistema ficar organizado.",

  "COO-01:1:A": "Cortar 15% igual em cada área, sem separar o que é crítico.",
  "COO-01:1:B": "Esperar uma semana para ver se a diretoria volta atrás.",
  "COO-01:1:C": "Levantar os gastos e separar fixos, obrigatórios e adiáveis.",
  "COO-01:2:A": "Decidir sozinho o que cortar e comunicar depois aos supervisores.",
  "COO-01:2:B": "Aplicar critérios de risco e impacto com os supervisores.",
  "COO-01:2:C": "Cortar da área com menos influência, que reclama menos.",
  "COO-01:3:B": "Cancelar um contrato essencial que pareça caro no papel.",
  "COO-01:3:C": "Adiar pagamentos indefinidamente até o orçamento voltar.",
  "COO-01:4:A": "Explicar o motivo, mostrar os critérios e ouvir as dúvidas.",
  "COO-01:4:B": "Evitar o assunto e esperar que a equipe perceba sozinha.",
  "COO-01:4:C": "Enviar um comunicado seco, só com os números do corte.",
  "COO-01:5:B": "Omitir os cortes que mais doeram para evitar questionamentos.",
  "COO-01:5:C": "Mostrar só o número final economizado, sem detalhar.",

  "RH-01:1:A": "Oferecer-se para dar o feedback no lugar do gestor.",
  "RH-01:1:B": "Sugerir que fale de forma geral para não magoar a analista.",
  "RH-01:1:C": "Pedir fatos, exemplos e um objetivo claro para a conversa.",
  "RH-01:2:A": "Com elogios longos antes da crítica, para suavizar o impacto.",
  "RH-01:2:B": "Com contexto, fato observável e pergunta aberta à visão dela.",
  "RH-01:2:C": "Com a crítica direta e dura, sem rodeios nem contexto.",
  "RH-01:3:A": "Tratar com sigilo, oferecer apoio e ajustar a carga por um tempo.",
  "RH-01:3:B": "Compartilhar com a equipe para gerar compreensão e ajuda.",
  "RH-01:3:C": "Ignorar a informação e manter a cobrança de resultados.",
  "RH-01:4:A": "Não registrar nada para não formalizar a situação.",
  "RH-01:4:B": "Aplicar uma advertência formal para marcar a gravidade.",
  "RH-01:4:C": "Registrar metas, apoio combinado e data de revisão.",
  "RH-01:5:A": "Encerrar o acompanhamento assim que o prazo vencer.",
  "RH-01:5:B": "Destacar só as falhas que ainda restam, sem elogiar.",
  "RH-01:5:C": "Reconhecer a melhora, tratar o que falta e ajustar o apoio.",

  "SUP-01:1:A": "Acionar o protocolo: avisar enfermagem da UTI e gerência, depois enviar um técnico.",
  "SUP-01:1:B": "Reiniciar o chiller remotamente e esperar alguns minutos para ver se normaliza.",
  "SUP-01:1:C": "Ir direto à casa de máquinas diagnosticar sozinho, sem avisar ninguém.",
  "SUP-01:2:A": "Desligar o chiller principal sem avisar ninguém, para proteger o equipamento.",
  "SUP-01:2:B": "Manter tudo ligado e esperar a temperatura estabilizar sozinha.",
  "SUP-01:2:C": "Pedir à coordenação clínica reduzir a carga e acionar o chiller reserva.",
  "SUP-01:3:A": "Prometer uma estimativa fechada de 30 minutos para tranquilizar todos.",
  "SUP-01:3:B": "Informar apenas que o problema está em andamento, sem mais detalhes.",
  "SUP-01:4:A": "Esperar o almoxarifado abrir no horário normal da manhã.",
  "SUP-01:4:C": "Forçar o acesso ao almoxarifado para retirar a peça sozinho.",
  "SUP-01:5:A": "Registrar linha do tempo, causa e ações preventivas e passar ao turno.",
  "SUP-01:5:B": "Considerar o assunto resolvido e ir descansar sem registrar.",
  "SUP-01:5:C": "Contar de boca ao colega do turno seguinte, sem deixar nada registrado por escrito."
};

const usados = new Set();
const cenarios = ["ADM-01", "COO-01", "RH-01", "SUP-01"].map((id) => {
  const c = structuredClone(origem.cenarios.find((x) => x.id === id));
  for (const p of c.perguntas)
    for (const a of p.alternativas) {
      const chave = `${id}:${p.n}:${a.id}`;
      if (T[chave]) {
        a.t = T[chave];
        usados.add(chave);
      }
    }
  return c;
});
const sobra = Object.keys(T).filter((k) => !usados.has(k));
if (sobra.length) {
  console.error(`Chaves sem alternativa correspondente: ${sobra.join(", ")}`);
  process.exit(1);
}
writeFileSync(
  saida,
  JSON.stringify({ versao: `${origem.versao}-proposta-piloto`, total: cenarios.length, cenarios }, null, 2) + "\n",
  "utf8"
);
console.log(`Proposta gravada: ${cenarios.length} cenários, ${usados.size} alternativas reescritas.`);
