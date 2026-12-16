-- Migração V28 -> V28.1 (idempotente). Execute uma vez no phpMyAdmin, no banco já em uso.
-- Reversão: use `php maintenance.php unseal` e depois `ALTER TABLE sa_users MODIFY secret VARCHAR(64) NULL;` (apenas se nenhum segredo tiver mais de 64 caracteres) e `DROP TABLE sa_meta;`.
ALTER TABLE sa_users MODIFY secret VARCHAR(160) NULL;
CREATE TABLE IF NOT EXISTS sa_meta(k VARCHAR(30) PRIMARY KEY,v VARCHAR(60) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
REPLACE INTO sa_meta VALUES('schema','28.1');
