// Nível de dificuldade de cada cenário do formato 2 (1 = comum, 2 = média, 3 = difícil). PROPOSTA para
// revisão do RH. Critérios: quantos interesses legítimos se chocam, o custo de errar (legal, segurança,
// pessoas), a pressão do momento e o quanto a boa resposta contraria o instinto.
export const DIFICULDADE = {
  // Administrativo geral
  "ADM-04": 1, "ADM-07": 1, "ADM-09": 1,
  "ADM-02": 2, "ADM-03": 2, "ADM-05": 2, "ADM-10": 2,
  "ADM-01": 3, "ADM-06": 3, "ADM-08": 3,
  // Coordenador administrativo
  "COO-05": 1, "COO-06": 1, "COO-09": 1,
  "COO-02": 2, "COO-03": 2, "COO-07": 2, "COO-08": 2,
  "COO-01": 3, "COO-04": 3, "COO-10": 3,
  // RH
  "RH-03": 1, "RH-06": 1, "RH-09": 1,
  "RH-01": 2, "RH-02": 2, "RH-04": 2, "RH-07": 2,
  "RH-05": 3, "RH-08": 3, "RH-10": 3,
  // Supervisor de manutenção administrativa
  "SUP-04": 1, "SUP-08": 1, "SUP-10": 1,
  "SUP-03": 2, "SUP-05": 2, "SUP-06": 2, "SUP-07": 2,
  "SUP-01": 3, "SUP-02": 3, "SUP-09": 3
};
