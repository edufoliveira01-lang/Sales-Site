-- Migração V29.1 -> V29.2. Prefira o botão "Aplicar migração" em Saúde (idempotente, com confirmação do titular).
-- Use este arquivo só no phpMyAdmin, UMA vez, depois de um dbbackup.
-- Reversão: DROP TABLE sa_settings; REPLACE INTO sa_meta VALUES('schema','29.1'); (o código V29.1 ignora a tabela).
CREATE TABLE IF NOT EXISTS sa_settings(k VARCHAR(40) PRIMARY KEY,v VARCHAR(400) NOT NULL,updated VARCHAR(30) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
REPLACE INTO sa_meta VALUES('schema','29.2');
