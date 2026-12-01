-- Voto secreto em documentos: sigilo de exibição. O voto continua vinculado ao
-- vereador no banco (para impedir voto duplicado e conferir a presença), mas a
-- escolha individual não é divulgada no painel público nem nos relatórios —
-- apenas a contagem total.
ALTER TABLE "documents" ADD COLUMN "isSecret" BOOLEAN NOT NULL DEFAULT false;
