-- Migração V29.6 -> V30.8 (sessões: opção "manter conectado neste aparelho"). Prefira o botão "Aplicar migração" em Saúde.
-- Use este arquivo só no phpMyAdmin, UMA vez, depois de um dbbackup.
-- Reversão: ALTER TABLE sa_sessions DROP COLUMN keep; REPLACE INTO sa_meta VALUES('schema','29.6'); (o código V30.8 continua funcionando sem a coluna: só esconde a opção de 30 dias)
ALTER TABLE sa_sessions ADD COLUMN keep TINYINT NOT NULL DEFAULT 0;
REPLACE INTO sa_meta VALUES('schema','30.8');
