CREATE TYPE "Perfil" AS ENUM ('ADMIN', 'USUARIO');
CREATE TYPE "TipoCartao" AS ENUM ('CJ', 'CR');
CREATE TYPE "StatusCartao" AS ENUM ('CADASTRADO', 'AGUARDANDO_ENVIO', 'EM_TRANSITO', 'RECEBIDO', 'EM_PRODUCAO', 'PRONTO', 'ENTREGUE', 'CANCELADO');
CREATE TYPE "StatusServico" AS ENUM ('ABERTO', 'EM_ANDAMENTO', 'CONCLUIDO', 'CANCELADO');
CREATE TYPE "TipoOcorrencia" AS ENUM ('NAO_LOCALIZADO', 'DANIFICADO', 'DIVERGENCIA', 'OUTRA');
CREATE TYPE "StatusOcorrencia" AS ENUM ('ABERTA', 'RESOLVIDA');

CREATE TABLE "unidades" (
  "id" UUID NOT NULL,
  "nome" VARCHAR(80) NOT NULL,
  "codigo" VARCHAR(30) NOT NULL,
  "ativo" BOOLEAN NOT NULL DEFAULT true,
  "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "atualizado_em" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "unidades_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "usuarios" (
  "id" UUID NOT NULL,
  "nome" VARCHAR(120) NOT NULL,
  "email" VARCHAR(180) NOT NULL,
  "senha_hash" TEXT NOT NULL,
  "perfil" "Perfil" NOT NULL DEFAULT 'USUARIO',
  "unidade_id" UUID,
  "ativo" BOOLEAN NOT NULL DEFAULT true,
  "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "atualizado_em" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "cartoes" (
  "id" UUID NOT NULL,
  "tipo" "TipoCartao" NOT NULL,
  "numero" VARCHAR(50) NOT NULL,
  "status_atual" "StatusCartao" NOT NULL DEFAULT 'CADASTRADO',
  "localizacao_atual_id" UUID,
  "versao" INTEGER NOT NULL DEFAULT 1,
  "criado_por_id" UUID NOT NULL,
  "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "atualizado_em" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "cartoes_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "servicos" (
  "id" UUID NOT NULL,
  "cartao_id" UUID NOT NULL,
  "descricao" VARCHAR(500) NOT NULL,
  "observacao" TEXT,
  "status" "StatusServico" NOT NULL DEFAULT 'ABERTO',
  "criado_por_id" UUID NOT NULL,
  "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "atualizado_em" TIMESTAMP(3) NOT NULL,
  "concluido_em" TIMESTAMP(3),
  CONSTRAINT "servicos_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "movimentacoes" (
  "id" UUID NOT NULL,
  "cartao_id" UUID NOT NULL,
  "servico_id" UUID,
  "usuario_id" UUID NOT NULL,
  "acao" VARCHAR(60) NOT NULL,
  "status_anterior" "StatusCartao",
  "status_novo" "StatusCartao" NOT NULL,
  "origem_id" UUID,
  "destino_id" UUID,
  "observacao" TEXT,
  "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "movimentacoes_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "ocorrencias" (
  "id" UUID NOT NULL,
  "cartao_id" UUID NOT NULL,
  "tipo" "TipoOcorrencia" NOT NULL,
  "descricao" TEXT NOT NULL,
  "status_ocorrencia" "StatusOcorrencia" NOT NULL DEFAULT 'ABERTA',
  "registrada_por_id" UUID NOT NULL,
  "resolvida_por_id" UUID,
  "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "resolvido_em" TIMESTAMP(3),
  CONSTRAINT "ocorrencias_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "unidades_codigo_key" ON "unidades"("codigo");
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");
CREATE INDEX "usuarios_perfil_ativo_idx" ON "usuarios"("perfil", "ativo");
CREATE INDEX "usuarios_unidade_id_idx" ON "usuarios"("unidade_id");
CREATE UNIQUE INDEX "cartoes_tipo_numero_key" ON "cartoes"("tipo", "numero");
CREATE INDEX "cartoes_status_atual_idx" ON "cartoes"("status_atual");
CREATE INDEX "cartoes_localizacao_atual_id_idx" ON "cartoes"("localizacao_atual_id");
CREATE INDEX "servicos_cartao_id_status_idx" ON "servicos"("cartao_id", "status");
CREATE INDEX "movimentacoes_cartao_id_criado_em_idx" ON "movimentacoes"("cartao_id", "criado_em");
CREATE INDEX "movimentacoes_usuario_id_criado_em_idx" ON "movimentacoes"("usuario_id", "criado_em");
CREATE INDEX "ocorrencias_cartao_id_status_ocorrencia_idx" ON "ocorrencias"("cartao_id", "status_ocorrencia");

ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_unidade_id_fkey" FOREIGN KEY ("unidade_id") REFERENCES "unidades"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "cartoes" ADD CONSTRAINT "cartoes_localizacao_atual_id_fkey" FOREIGN KEY ("localizacao_atual_id") REFERENCES "unidades"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "cartoes" ADD CONSTRAINT "cartoes_criado_por_id_fkey" FOREIGN KEY ("criado_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "servicos" ADD CONSTRAINT "servicos_cartao_id_fkey" FOREIGN KEY ("cartao_id") REFERENCES "cartoes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "servicos" ADD CONSTRAINT "servicos_criado_por_id_fkey" FOREIGN KEY ("criado_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "movimentacoes" ADD CONSTRAINT "movimentacoes_cartao_id_fkey" FOREIGN KEY ("cartao_id") REFERENCES "cartoes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "movimentacoes" ADD CONSTRAINT "movimentacoes_servico_id_fkey" FOREIGN KEY ("servico_id") REFERENCES "servicos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "movimentacoes" ADD CONSTRAINT "movimentacoes_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "movimentacoes" ADD CONSTRAINT "movimentacoes_origem_id_fkey" FOREIGN KEY ("origem_id") REFERENCES "unidades"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "movimentacoes" ADD CONSTRAINT "movimentacoes_destino_id_fkey" FOREIGN KEY ("destino_id") REFERENCES "unidades"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ocorrencias" ADD CONSTRAINT "ocorrencias_cartao_id_fkey" FOREIGN KEY ("cartao_id") REFERENCES "cartoes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ocorrencias" ADD CONSTRAINT "ocorrencias_registrada_por_id_fkey" FOREIGN KEY ("registrada_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ocorrencias" ADD CONSTRAINT "ocorrencias_resolvida_por_id_fkey" FOREIGN KEY ("resolvida_por_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
