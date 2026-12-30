import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { criarServico } from '../src/services/cartaoService.js';
import { registrarOcorrencia } from '../src/services/ocorrenciaService.js';

const cartao = { id: 'cartao-1', statusAtual: 'CADASTRADO' };
const erroUnicidade = Object.assign(new Error('unique'), { code: 'P2002' });

describe('Correcao: unicidade operacional no banco', () => {
  it('migration cria os dois indices unicos parciais', () => {
    const sql = readFileSync(
      new URL('../prisma/migrations/20261230120000_unicidade_operacional/migration.sql', import.meta.url),
      'utf8',
    );
    expect(sql).toContain('CREATE UNIQUE INDEX "servicos_um_ativo_por_cartao"');
    expect(sql).toContain("WHERE \"status\" IN ('ABERTO', 'EM_ANDAMENTO')");
    expect(sql).toContain('CREATE UNIQUE INDEX "ocorrencias_uma_aberta_por_tipo"');
    expect(sql).toContain('WHERE "status_ocorrencia" = \'ABERTA\'');
  });

  it('corrida no servico ativo vira 409 da regra, e nao erro interno', async () => {
    const db: any = {
      cartao: { findUnique: async () => cartao },
      servico: {
        findFirst: async () => null,
        create: async () => { throw erroUnicidade; },
      },
      unidade: { findUnique: async () => null },
    };
    await expect(criarServico(db, 'cartao-1', { descricao: 'Troca de pilha' }, 'usuario-1'))
      .rejects.toMatchObject({ status: 409, codigo: 'SERVICO_ATIVO_EXISTENTE' });
  });

  it('corrida na ocorrencia aberta vira 409 da regra, e nao erro interno', async () => {
    const db: any = {
      cartao: { findUnique: async () => cartao },
      ocorrencia: {
        findFirst: async () => null,
        create: async () => { throw erroUnicidade; },
      },
    };
    await expect(
      registrarOcorrencia(db, { cartaoId: 'cartao-1', tipo: 'NAO_LOCALIZADO', descricao: 'Nao achei' }, 'usuario-1'),
    ).rejects.toMatchObject({ status: 409, codigo: 'OCORRENCIA_ABERTA_EXISTENTE' });
  });
});
