import { AppError, naoEncontrado } from '../utils/errors.js';
import type { StatusCartao } from '../utils/cartao.js';
import { listarCartoes } from './cartaoService.js';
import {
  registrarMovimentacaoNaTransacao,
  type Tx,
} from './movimentacaoService.js';

type Database = Tx & {
  $transaction?: <T>(fn: (tx: Tx) => Promise<T>) => Promise<T>;
};

export type AcaoProducao = 'INICIAR_PRODUCAO' | 'MARCAR_PRONTO' | 'ENTREGAR';

const destinoDaAcao: Record<AcaoProducao, StatusCartao> = {
  INICIAR_PRODUCAO: 'EM_PRODUCAO',
  MARCAR_PRONTO: 'PRONTO',
  ENTREGAR: 'ENTREGUE',
};

const origensDaAcao: Record<AcaoProducao, StatusCartao[]> = {
  INICIAR_PRODUCAO: ['RECEBIDO'],
  MARCAR_PRONTO: ['RECEBIDO', 'EM_PRODUCAO'],
  ENTREGAR: ['PRONTO'],
};

// Fase 6: filas de producao, pronto e entrega, na ordem do fluxo.
export async function filasDeProducao(db: Database) {
  const [recebidos, emProducao, prontos] = await Promise.all([
    listarCartoes(db as never, { status: 'RECEBIDO' }),
    listarCartoes(db as never, { status: 'EM_PRODUCAO' }),
    listarCartoes(db as never, { status: 'PRONTO' }),
  ]);
  return { recebidos, emProducao, prontos };
}

export async function avancarProducao(
  db: Database,
  cartaoId: string,
  dados: { acao: AcaoProducao; observacao?: string | null },
  usuarioId: string,
) {
  const executar = async (tx: Tx) => {
    const cartao = await tx.cartao.findUnique({ where: { id: cartaoId } });
    if (!cartao) throw naoEncontrado('Cartao');
    if (!origensDaAcao[dados.acao].includes(cartao.statusAtual)) {
      throw new AppError(
        409,
        'TRANSICAO_INVALIDA',
        `Nao e possivel executar ${dados.acao} com o cartao em ${cartao.statusAtual}.`,
      );
    }
    // A movimentacao valida de novo no mapa central, grava status e
    // registro na mesma transacao, coloca o servico em andamento na
    // producao e conclui o servico na entrega.
    return registrarMovimentacaoNaTransacao(
      tx,
      cartaoId,
      {
        statusNovo: destinoDaAcao[dados.acao],
        observacao: dados.observacao || null,
      },
      usuarioId,
    );
  };

  if (db.$transaction) {
    return db.$transaction(executar);
  }
  return executar(db);
}
