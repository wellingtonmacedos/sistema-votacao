-- Envio de documento para o Grande Expediente. Assim como isOrdemDoDia, o
-- documento passa a aparecer também na aba Grande Expediente, sem perder a
-- origem (fase em que foi criado).
ALTER TABLE "documents" ADD COLUMN "isGrandeExpediente" BOOLEAN NOT NULL DEFAULT false;
