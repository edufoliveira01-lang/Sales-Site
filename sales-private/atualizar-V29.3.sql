-- Migração V29.2 -> V29.3 (comunicados programados). Prefira o botão "Aplicar migração" em Saúde.
-- Use este arquivo só no phpMyAdmin, UMA vez, depois de um dbbackup.
-- Reversão: DROP TABLE sa_notices; REPLACE INTO sa_meta VALUES('schema','29.2'); (o código V29.2 ignora a tabela).
CREATE TABLE IF NOT EXISTS sa_notices(id CHAR(32) PRIMARY KEY,data MEDIUMTEXT NOT NULL,enabled TINYINT NOT NULL DEFAULT 1,updated VARCHAR(30) NOT NULL,actor VARCHAR(190) NOT NULL,revision INT UNSIGNED NOT NULL DEFAULT 0) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
REPLACE INTO sa_meta VALUES('schema','29.3');
