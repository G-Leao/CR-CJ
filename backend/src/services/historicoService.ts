import { naoEncontrado } from '../utils/errors.js';
import {
  apresentarMovimentacao,
  apresentarServico,
  type MovimentacaoCompleta,
  type ServicoCompleto,
  type StatusCartao,
  type TipoCartao,
} from '../utils/cartao.js';

type MovimentacaoComCartao = MovimentacaoCompleta & {
  cartao?: { id: string; tipo: TipoCartao; numero: string; statusAtual: StatusCartao } | null;
};

type Database = {
  cartao: {
    findUnique: (args: unknown) => Promise<{ id: string } | null>;
  };
  servico: {
    findMany: (args: unknown) => Promise<ServicoCompleto[]>;
  };
  movimentacao: {
    findMany: (args: unknown) => Promise<MovimentacaoComCartao[]>;
    count: (args: unknown) => Promise<number>;
  };
};

const includeHistorico = {
  usuario: { select: { id: true, nome: true } },
  origem: true,
  destino: true,
  servico: { select: { id: true, descricao: true, status: true } },
  cartao: { select: { id: true, tipo: true, numero: true, statusAtual: true } },
};

export type FiltrosHistorico = {
  busca?: string;
  tipo?: TipoCartao;
  acao?: string;
  statusNovo?: StatusCartao;
  unidadeId?: string;
  usuarioId?: string;
  de?: Date;
  ate?: Date;
  pagina?: number;
  limite?: number;
};

function apresentarItem(movimentacao: MovimentacaoComCartao) {
  return {
    ...apresentarMovimentacao(movimentacao),
    cartao: movimentacao.cartao
      ? {
          id: movimentacao.cartao.id,
          tipo: movimentacao.cartao.tipo,
          numero: movimentacao.cartao.numero,
          statusAtual: movimentacao.cartao.statusAtual,
        }
      : null,
  };
}

// Historico geral: leitura das movimentacoes imutaveis, com filtros e
// paginacao. Nada aqui edita nem apaga registro.
export async function listarHistorico(db: Database, filtros: FiltrosHistorico) {
  const where: Record<string, unknown> = {};
  if (filtros.acao) where.acao = filtros.acao;
  if (filtros.statusNovo) where.statusNovo = filtros.statusNovo;
  if (filtros.usuarioId) where.usuarioId = filtros.usuarioId;
  if (filtros.unidadeId) {
    where.OR = [{ origemId: filtros.unidadeId }, { destinoId: filtros.unidadeId }];
  }
  if (filtros.de || filtros.ate) {
    where.criadoEm = {
      ...(filtros.de ? { gte: filtros.de } : {}),
      ...(filtros.ate ? { lte: filtros.ate } : {}),
    };
  }
  // Busca e tipo filtram na consulta, antes de paginar: filtrar depois
  // de um corte fazia registro antigo sumir do historico sem aviso.
  const busca = filtros.busca?.trim();
  if (filtros.tipo || busca) {
    where.cartao = {
      ...(filtros.tipo ? { tipo: filtros.tipo } : {}),
      ...(busca ? { numero: { contains: busca, mode: 'insensitive' } } : {}),
    };
  }

  const limite = Math.min(Math.max(filtros.limite || 50, 1), 200);
  const pagina = Math.max(filtros.pagina || 1, 1);
  const [total, movimentacoes] = await Promise.all([
    db.movimentacao.count({ where }),
    db.movimentacao.findMany({
      where,
      include: includeHistorico,
      orderBy: { criadoEm: 'desc' },
      skip: (pagina - 1) * limite,
      take: limite,
    }),
  ]);

  return {
    itens: movimentacoes.map(apresentarItem),
    total,
    pagina,
    limite,
    totalPaginas: Math.max(Math.ceil(total / limite), 1),
  };
}

// Linha do tempo de um cartao: movimentacoes e servicos na mesma ordem
// cronologica, do mais recente para o mais antigo.
export async function historicoDoCartao(db: Database, cartaoId: string) {
  const cartao = await db.cartao.findUnique({ where: { id: cartaoId } });
  if (!cartao) throw naoEncontrado('Cartao');

  const [movimentacoes, servicos] = await Promise.all([
    db.movimentacao.findMany({
      where: { cartaoId },
      include: includeHistorico,
      orderBy: { criadoEm: 'desc' },
    }),
    db.servico.findMany({
      where: { cartaoId },
      include: { criadoPor: { select: { id: true, nome: true } } },
      orderBy: { criadoEm: 'desc' },
    }),
  ]);

  const eventos = [
    ...movimentacoes.map((movimentacao) => ({
      tipoEvento: 'MOVIMENTACAO' as const,
      criadoEm: movimentacao.criadoEm,
      movimentacao: apresentarItem(movimentacao),
    })),
    ...servicos.map((servico) => ({
      tipoEvento: 'SERVICO' as const,
      criadoEm: servico.criadoEm,
      servico: apresentarServico(servico),
    })),
  ].sort((a, b) => new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime());

  return { cartaoId, eventos };
}
