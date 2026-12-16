-- Migração V29.4 -> V29.6 (variantes de imagem e qualificação do pedido). Prefira o botão "Aplicar migração" em Saúde.
-- Use este arquivo só no phpMyAdmin, UMA vez, depois de um dbbackup.
-- Reversão: DROP TABLE sa_variants; ALTER TABLE sa_inbox DROP COLUMN qualification; REPLACE INTO sa_meta VALUES('schema','29.4'); (o código V29.5 ignora ambos)
CREATE TABLE IF NOT EXISTS sa_variants(id CHAR(37) NOT NULL,w SMALLINT UNSIGNED NOT NULL,mime VARCHAR(20) NOT NULL,content MEDIUMBLOB NOT NULL,PRIMARY KEY(id,w)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
ALTER TABLE sa_inbox ADD COLUMN qualification VARCHAR(12) NULL;
REPLACE INTO sa_meta VALUES('schema','29.6');
