-- Volta às quatro opções antigas. Falha se já houver dado com público novo (de propósito).
ALTER TABLE "leadership_lab"."sessao" DROP CONSTRAINT "ck_sessao_publico";
ALTER TABLE "leadership_lab"."sessao" ADD CONSTRAINT "ck_sessao_publico" CHECK (
    "publico" IS NULL OR "publico" IN
        ('supervisor-manutencao-adm', 'coordenador-administrativo', 'rh', 'administrativo-geral')
);

ALTER TABLE "treinamentos"."regra_publico" DROP CONSTRAINT "ck_regra_publico_publico";
ALTER TABLE "treinamentos"."regra_publico" ADD CONSTRAINT "ck_regra_publico_publico" CHECK (
    "publico" IN
        ('supervisor-manutencao-adm', 'coordenador-administrativo', 'rh', 'administrativo-geral')
);

ALTER TABLE "treinamentos"."teste_config" DROP CONSTRAINT "ck_teste_config_publico";
ALTER TABLE "treinamentos"."teste_config" ADD CONSTRAINT "ck_teste_config_publico" CHECK (
    "publico" IN
        ('supervisor-manutencao-adm', 'coordenador-administrativo', 'rh', 'administrativo-geral')
);

ALTER TABLE "treinamentos"."cenario" DROP CONSTRAINT "ck_cenario_publico";
ALTER TABLE "treinamentos"."cenario" ADD CONSTRAINT "ck_cenario_publico" CHECK (
    "publico" IS NULL OR "publico" IN
        ('supervisor-manutencao-adm', 'coordenador-administrativo', 'rh', 'administrativo-geral')
);
