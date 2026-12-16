-- Migração V29.3 -> V29.4 (central de segurança configurável). Prefira o botão "Aplicar migração" em Saúde.
-- Use este arquivo só no phpMyAdmin, UMA vez, depois de um dbbackup.
-- Reversão: DROP TABLE sa_config; REPLACE INTO sa_meta VALUES('schema','29.3'); (o código V29.3 ignora a tabela).
CREATE TABLE IF NOT EXISTS sa_config(k VARCHAR(40) PRIMARY KEY,data MEDIUMTEXT NOT NULL,revision INT UNSIGNED NOT NULL DEFAULT 0,updated VARCHAR(30) NOT NULL,actor VARCHAR(190) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
REPLACE INTO sa_meta VALUES('schema','29.4');
