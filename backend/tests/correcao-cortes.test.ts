import { describe, expect, it } from 'vitest';
import { listarCartoes } from '../src/services/cartaoService.js';
import { montarDashboard } from '../src/services/dashboardService.js';
import { listarHistorico } from '../src/services/historicoService.js';
import { listarOcorrencias } from '../src/services/ocorrenciaService.js';
import { relatorioMovimentacoes } from '../src/services/relatorioService.js';
import { criarBancoFake, shopping } from './helpers/bancoFake.js';

function cartaoFake(id: string, numero: string, criadoEm = new Date()) {
  return {
    id, tipo: 'CJ', numero, statusAtual: 'CADASTRADO',
    localizacaoAtualId: shopping.id, versao: 1, criadoPorId: 'usuario-1',
    criadoEm, atualizadoEm: criadoEm,
  };
}
function movimentacaoFake(id: string, cartaoId: string, criadoEm: Date) {
  return {
    id, cartaoId, servicoId: null, usuarioId: 'usuario-1', acao: 'PREPARAR_ENVIO',
    statusAnterior: 'CADASTRADO', statusNovo: 'AGUARDANDO_ENVIO',
    origemId: shopping.id, destinoId: null, observacao: null, criadoEm,
  };
}

describe('Correcao: cortes silenciosos', () => {
  it('listagem de cartoes nao para em 200', async () => {
    const banco = criarBancoFake();
    for (let i = 0; i < 205; i += 1) banco.estado.cartoes.push(cartaoFake(`c${i}`, String(1000 + i)));
    const cartoes = await listarCartoes(banco, {});
    expect(cartoes).toHaveLength(205);
  });

  it('historico acha registro antigo mesmo com mais de 1000 movimentacoes novas de outro cartao', async () => {
    const banco = criarBancoFake();
    banco.estado.cartoes.push(cartaoFake('alvo', '777'), cartaoFake('outro', '888'));
    banco.estado.movimentacoes.push(movimentacaoFake('antiga', 'alvo', new Date('2026-01-01T10:00:00Z')));
    for (let i = 0; i < 1005; i += 1) {
      banco.estado.movimentacoes.push(movimentacaoFake(`nova${i}`, 'outro', new Date('2026-06-01T10:00:00Z')));
    }
    const historico = await listarHistorico(banco, { busca: '777' });
    expect(historico.total).toBe(1);
    expect(historico.itens[0].cartao?.numero).toBe('777');
    const pagina = await listarHistorico(banco, { limite: 10, pagina: 101 });
    expect(pagina.total).toBe(1006);
    expect(pagina.itens).toHaveLength(6);
  });

  it('ocorrencias nao param em 500 e a busca acha a antiga', async () => {
    const banco = criarBancoFake();
    banco.estado.cartoes.push(cartaoFake('alvo', '777'), cartaoFake('outro', '888'));
    banco.estado.ocorrencias.push({
      id: 'antiga', cartaoId: 'alvo', tipo: 'NAO_LOCALIZADO', descricao: 'antiga',
      statusOcorrencia: 'ABERTA', registradaPorId: 'usuario-1', resolvidaPorId: null,
      criadoEm: new Date('2026-01-01T10:00:00Z'), resolvidoEm: null,
    });
    for (let i = 0; i < 505; i += 1) {
      banco.estado.ocorrencias.push({
        id: `nova${i}`, cartaoId: 'outro', tipo: 'DANIFICADO', descricao: 'nova',
        statusOcorrencia: 'ABERTA', registradaPorId: 'usuario-1', resolvidaPorId: null,
        criadoEm: new Date('2026-06-01T10:00:00Z'), resolvidoEm: null,
      });
    }
    expect(await listarOcorrencias(banco, {})).toHaveLength(506);
    const achadas = await listarOcorrencias(banco, { busca: '777' });
    expect(achadas).toHaveLength(1);
    expect(achadas[0].cartao?.numero).toBe('777');
  });

  it('dashboard conta alem dos tetos antigos', async () => {
    const banco = criarBancoFake();
    for (let i = 0; i < 2005; i += 1) banco.estado.cartoes.push(cartaoFake(`c${i}`, String(1000 + i)));
    const dashboard = await montarDashboard(banco, new Date());
    expect(dashboard.totais.cartoes).toBe(2005);
    expect(dashboard.porTipo.CJ).toBe(2005);
  });

  it('relatorio do periodo acha movimentacao depois de 5000 antigas', async () => {
    const banco = criarBancoFake();
    banco.estado.cartoes.push(cartaoFake('alvo', '777'));
    for (let i = 0; i < 5005; i += 1) {
      banco.estado.movimentacoes.push(movimentacaoFake(`velha${i}`, 'alvo', new Date('2025-01-01T10:00:00Z')));
    }
    banco.estado.movimentacoes.push(movimentacaoFake('do-mes', 'alvo', new Date('2026-12-10T10:00:00Z')));
    const linhas = await relatorioMovimentacoes(banco, {
      de: new Date('2026-12-01T00:00:00Z'), ate: new Date('2026-12-31T23:59:59Z'),
    });
    expect(linhas).toHaveLength(1);
    expect(linhas[0].cartao).toBe('CJ 777');
  });
});
