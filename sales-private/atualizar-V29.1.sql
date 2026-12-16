-- Migração V29.0 -> V29.1. Prefira o botão "Aplicar migração" em Saúde (idempotente, com confirmação do titular).
-- Use este arquivo só no phpMyAdmin, UMA vez, depois de um dbbackup.
-- Reversão: ALTER TABLE sa_inbox DROP COLUMN situation, DROP COLUMN decision_date; REPLACE INTO sa_meta VALUES('schema','29.0'); (o código V29.0 ignora as colunas).
ALTER TABLE sa_inbox ADD COLUMN situation VARCHAR(40) NULL, ADD COLUMN decision_date DATE NULL;
REPLACE INTO sa_meta VALUES('schema','29.1');
