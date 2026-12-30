import { AppError } from '../utils/errors.js';
import {
  registrarMovimentacaoNaTransacao,
  type Tx,
} from './movimentacaoService.js';

type Database = Tx & {
  $transaction?: <T>(fn: (tx: Tx) => Promise<T>) => Promise<T>;
};

// Fase 4: envio em lote. Todos os cartoes vao para o mesmo destino e o
// lote inteiro acontece numa unica transacao: se um cartao falhar na
// validacao, nenhum cartao do lote e enviado e nenhuma movimentacao
// fica gravada pela metade.
export async function enviarEmLote(
  db: Database,
  dados: { cartaoIds: string[]; destinoId: string; observacao?: string | null },
  usuarioId: string,
) {
  const ids = dados.cartaoIds;
  if (new Set(ids).size !== ids.length) {
    throw new AppError(
      400,
      'CARTAO_REPETIDO_NO_LOTE',
      'O mesmo cartao aparece mais de uma vez no lote.',
    );
  }

  const executar = async (tx: Tx) => {
    const enviados = [];
    for (const cartaoId of ids) {
      // Reaproveita todas as regras da movimentacao individual: transicao
      // valida a partir de AGUARDANDO_ENVIO, servico ativo obrigatorio,
      // origem conhecida, destino ativo e diferente da origem, registro
      // completo e imutavel, com trava otimista pela versao.
      const resultado = await registrarMovimentacaoNaTransacao(
        tx,
        cartaoId,
        {
          statusNovo: 'EM_TRANSITO',
          destinoId: dados.destinoId,
          observacao: dados.observacao || null,
        },
        usuarioId,
      );
      enviados.push(resultado);
    }
    return { total: enviados.length, enviados };
  };

  if (db.$transaction) {
    return db.$transaction(executar);
  }
  return executar(db);
}
