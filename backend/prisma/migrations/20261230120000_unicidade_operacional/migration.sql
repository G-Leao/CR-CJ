-- Unicidade operacional travada no banco, e nao so na checagem da API:
-- duas pessoas ao mesmo tempo nao conseguem furar a regra.
-- Um cartao tem no maximo um servico ativo por vez.
CREATE UNIQUE INDEX "servicos_um_ativo_por_cartao"
  ON "servicos" ("cartao_id")
  WHERE "status" IN ('ABERTO', 'EM_ANDAMENTO');

-- Um cartao nao tem duas ocorrencias abertas do mesmo tipo.
CREATE UNIQUE INDEX "ocorrencias_uma_aberta_por_tipo"
  ON "ocorrencias" ("cartao_id", "tipo")
  WHERE "status_ocorrencia" = 'ABERTA';
