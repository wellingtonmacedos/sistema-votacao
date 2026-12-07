-- Corrige documentos cadastrados diretamente na fase Ordem do Dia. O cadastro
-- gravava a fase, mas não definia isOrdemDoDia, então eles não apareciam nas
-- listas da Ordem do Dia (aba e Controle Principal da sessão).
UPDATE "documents"
SET "isOrdemDoDia" = true
WHERE "phase" = 'ORDEM_DO_DIA' AND "isOrdemDoDia" = false;
