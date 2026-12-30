-- Versao do token: trocar a senha incrementa e derruba sessoes antigas.
ALTER TABLE "usuarios" ADD COLUMN "token_versao" INTEGER NOT NULL DEFAULT 0;
