-- Migração V28.x -> V29.0. Prefira o botão "Aplicar migração" em Saúde (idempotente, com confirmação do titular).
-- Use este arquivo só se preferir o phpMyAdmin, UMA vez, depois de um dbbackup. Em MySQL/MariaDB sem IF NOT EXISTS, repetir causa erro de coluna duplicada.
-- Reversão: DROP INDEX sa_token (e as colunas abaixo) apenas após restaurar ou exportar o que precisar; o código V28.x ignora as colunas novas.
ALTER TABLE sa_inbox ADD COLUMN origin VARCHAR(145) NULL, ADD COLUMN token CHAR(32) NULL, ADD COLUMN alert VARCHAR(12) NULL, ADD UNIQUE INDEX sa_token (token);
REPLACE INTO sa_meta VALUES('schema','29.0');
