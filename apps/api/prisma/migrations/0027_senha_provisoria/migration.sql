-- Senha provisória: quem acabou de ser cadastrado (ou teve a senha redefinida) precisa criar a própria
-- senha antes de usar o sistema. Contas que já existem ficam como estão (false).
ALTER TABLE "public"."User"
  ADD COLUMN "senhaProvisoria" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "senhaAlteradaEm" TIMESTAMP(3);
