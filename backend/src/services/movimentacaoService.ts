import { AppError, naoEncontrado } from '../utils/errors.js';
import {
  acaoPorStatusNovo,
  apresentarCartao,
  apresentarMovimentacao,
  transicoesPermitidas,
  type CartaoCompleto,
  type MovimentacaoCompleta,
  type ServicoCompleto,
  type StatusCartao,
} from '../utils/cartao.js';

// Cliente transacional: na producao e o cliente do Prisma dentro de
// $transaction. Mudanca de status, mudanca de localizacao, conclusao do
// servico na entrega e o registro da movimentacao acontecem juntos:
// se qualquer passo falhar, nada fica gravado pela metade.
export type Tx = {
  cartao: {
    findUnique: (args: unknown) => Promise<CartaoCompleto | null>;
    findMany: (args: unknown) => Promise<CartaoCompleto[]>;
    updateMany: (args: unknown) => Promise<{ count: number }>;
  };
  servico: {
    findFirst: (args: unknown) => Promise<ServicoCompleto | null>;
    update: (args: unknown) => Promise<ServicoCompleto>;
  };
  unidade: {
    findUnique: (args: unknown) => Promise<{ id: string; ativo: boolean } | null>;
  };
  movimentacao: {
    findFirst: (args: unknown) => Promise<MovimentacaoCompleta | null>;
    findMany: (args: unknown) => Promise<MovimentacaoCompleta[]>;
    create: (args: unknown) => Promise<MovimentacaoCompleta>;
  };
};

type Database = Tx & {
  $transaction?: <T>(fn: (tx: Tx) => Promise<T>) => Promise<T>;
};

const includeCartao = {
  localizacaoAtual: true,
  criadoPor: { select: { id: true, nome: true } },
  servicos: {
    include: { criadoPor: { select: { id: true, nome: true } } },
    orderBy: { criadoEm: 'desc' },
  },
  movimentacoes: {
    include: {
      usuario: { select: { id: true, nome: true } },
      origem: true,
      destino: true,
      servico: { select: { id: true, descricao: true, status: true } },
    },
    orderBy: { criadoEm: 'desc' },
    take: 50,
  },
};

const includeMovimentacao = {
  usuario: { select: { id: true, nome: true } },
  origem: true,
  destino: true,
  servico: { select: { id: true, descricao: true, status: true } },
};

async function validarUnidadeDestino(tx: Tx, unidadeId: string) {
  const unidade = await tx.unidade.findUnique({ where: { id: unidadeId } });
  if (!unidade || !unidade.ativo) {
    throw new AppError(400, 'UNIDADE_INVALIDA', 'Unidade de destino nao encontrada ou inativa.');
  }
}

export async function listarMovimentacoes(db: Database, cartaoId: string) {
  const cartao = await db.cartao.findUnique({ where: { id: cartaoId }, include: includeCartao });
  if (!cartao) throw naoEncontrado('Cartao');
  const movimentacoes = await db.movimentacao.findMany({
    where: { cartaoId },
    include: includeMovimentacao,
    orderBy: { criadoEm: 'desc' },
    take: 200,
  });
  // Somente leitura: movimentacao nao tem edicao nem exclusao na API.
  return movimentacoes.map(apresentarMovimentacao);
}

export type DadosMovimentacao = {
  statusNovo: StatusCartao;
  destinoId?: string | null;
  observacao?: string | null;
};

// Nucleo reutilizavel dentro de uma transacao ja aberta, para o envio
// em lote gravar todos os cartoes ou nenhum.
export async function registrarMovimentacaoNaTransacao(
  tx: Tx,
  cartaoId: string,
  dados: DadosMovimentacao,
  usuarioId: string,
) {
  const executar = async (tx: Tx) => {
    const cartao = await tx.cartao.findUnique({ where: { id: cartaoId }, include: includeCartao });
    if (!cartao) throw naoEncontrado('Cartao');

    const statusAnterior = cartao.statusAtual;
    const { statusNovo } = dados;
    const destinoId = dados.destinoId || null;
    const origemId = cartao.localizacaoAtualId;

    // Mudanca apenas de localizacao, sem trocar o status: o cartao foi
    // levado fisicamente para outra unidade na mesma etapa.
    const somenteLocalizacao = statusNovo === statusAnterior;
    if (somenteLocalizacao) {
      if (statusAnterior === 'EM_TRANSITO' || statusAnterior === 'ENTREGUE' || statusAnterior === 'CANCELADO') {
        throw new AppError(
          409,
          'TRANSICAO_INVALIDA',
          `Cartao em ${statusAnterior} nao pode apenas mudar de localizacao.`,
        );
      }
      if (!destinoId) {
        throw new AppError(400, 'DESTINO_OBRIGATORIO', 'Informe a unidade de destino.');
      }
      if (destinoId === origemId) {
        throw new AppError(400, 'DESTINO_IGUAL_ORIGEM', 'O destino deve ser diferente da localizacao atual.');
      }
    } else if (!transicoesPermitidas[statusAnterior].includes(statusNovo)) {
      throw new AppError(
        409,
        'TRANSICAO_INVALIDA',
        `Nao e possivel sair de ${statusAnterior} direto para ${statusNovo}.`,
      );
    }

    if (destinoId && !somenteLocalizacao && statusNovo !== 'EM_TRANSITO' && statusNovo !== 'RECEBIDO') {
      throw new AppError(
        400,
        'DESTINO_NAO_PERMITIDO',
        'Destino so e informado no envio, no recebimento ou na mudanca de localizacao.',
      );
    }

    const servicoAtivo = await tx.servico.findFirst({
      where: { cartaoId, status: { in: ['ABERTO', 'EM_ANDAMENTO'] } },
      include: { criadoPor: { select: { id: true, nome: true } } },
    });

    // Todo cartao enviado deve estar vinculado a um servico ativo.
    if ((statusNovo === 'AGUARDANDO_ENVIO' || statusNovo === 'EM_TRANSITO') && !servicoAtivo) {
      throw new AppError(
        409,
        'SERVICO_OBRIGATORIO',
        'Registre um servico ativo neste cartao antes de preparar ou fazer o envio.',
      );
    }

    let destinoFinalId: string | null = null;
    let novaLocalizacaoId = origemId;

    if (somenteLocalizacao) {
      await validarUnidadeDestino(tx, destinoId!);
      destinoFinalId = destinoId;
      novaLocalizacaoId = destinoId;
    } else if (statusNovo === 'EM_TRANSITO') {
      if (!destinoId) {
        throw new AppError(400, 'DESTINO_OBRIGATORIO', 'Informe a unidade de destino do envio.');
      }
      if (!origemId) {
        throw new AppError(
          409,
          'SEM_LOCALIZACAO',
          'Defina a localizacao atual do cartao antes de enviar.',
        );
      }
      if (destinoId === origemId) {
        throw new AppError(400, 'DESTINO_IGUAL_ORIGEM', 'O destino deve ser diferente da origem.');
      }
      await validarUnidadeDestino(tx, destinoId);
      destinoFinalId = destinoId;
      // Em transito, a localizacao conhecida continua sendo a origem.
      // Ela so muda quando o recebimento e registrado.
      novaLocalizacaoId = origemId;
    } else if (statusNovo === 'RECEBIDO') {
      // A regra do recebimento vale no nucleo, nao so na rota de
      // confirmacao: chegar em unidade diferente do destino do envio
      // e divergencia, nunca recebimento confirmado por cima.
      const ultimoEnvio = await tx.movimentacao.findFirst({
        where: { cartaoId, statusNovo: 'EM_TRANSITO' },
        include: includeMovimentacao,
        orderBy: { criadoEm: 'desc' },
      });
      const destinoEsperadoId = ultimoEnvio?.destinoId || null;
      if (destinoId && destinoEsperadoId && destinoId !== destinoEsperadoId) {
        throw new AppError(
          409,
          'RECEBIMENTO_DIVERGENTE',
          'O cartao chegou em unidade diferente do destino do envio. Registre uma ocorrencia de divergencia em vez de confirmar o recebimento.',
        );
      }
      let recebimentoId = destinoId || destinoEsperadoId;
      if (!recebimentoId) {
        throw new AppError(
          409,
          'DESTINO_NAO_ENCONTRADO',
          'Nao encontrei o destino do envio. Informe a unidade que recebeu o cartao.',
        );
      }
      await validarUnidadeDestino(tx, recebimentoId);
      destinoFinalId = recebimentoId;
      novaLocalizacaoId = recebimentoId;
    }

    // Trava otimista pela versao: duas pessoas nao alteram o mesmo
    // cartao ao mesmo tempo sem o segundo pedido ser bloqueado.
    const atualizado = await tx.cartao.updateMany({
      where: { id: cartaoId, versao: cartao.versao },
      data: {
        statusAtual: statusNovo,
        localizacaoAtualId: novaLocalizacaoId,
        versao: { increment: 1 },
      },
    });
    if (atualizado.count !== 1) {
      throw new AppError(
        409,
        'CONFLITO_VERSAO',
        'Este cartao foi alterado por outra pessoa. Atualize a tela e tente de novo.',
      );
    }

    if (
      (statusNovo === 'EM_PRODUCAO' || statusNovo === 'PRONTO') &&
      servicoAtivo &&
      servicoAtivo.status === 'ABERTO'
    ) {
      await tx.servico.update({
        where: { id: servicoAtivo.id },
        data: { status: 'EM_ANDAMENTO' },
      });
    }

    if (statusNovo === 'ENTREGUE' && servicoAtivo) {
      await tx.servico.update({
        where: { id: servicoAtivo.id },
        data: { status: 'CONCLUIDO', concluidoEm: new Date() },
      });
    }

    const movimentacao = await tx.movimentacao.create({
      data: {
        cartaoId,
        servicoId: servicoAtivo?.id || null,
        usuarioId,
        acao: somenteLocalizacao ? 'MUDANCA_LOCALIZACAO' : acaoPorStatusNovo[statusNovo],
        statusAnterior,
        statusNovo,
        origemId,
        destinoId: destinoFinalId,
        observacao: dados.observacao?.trim() || null,
      },
      include: includeMovimentacao,
    });

    const cartaoAtualizado = await tx.cartao.findUnique({
      where: { id: cartaoId },
      include: includeCartao,
    });

    return {
      movimentacao: apresentarMovimentacao(movimentacao),
      cartao: cartaoAtualizado ? apresentarCartao(cartaoAtualizado, true) : null,
    };
  };

  return executar(tx);
}

export async function registrarMovimentacao(
  db: Database,
  cartaoId: string,
  dados: DadosMovimentacao,
  usuarioId: string,
) {
  if (db.$transaction) {
    return db.$transaction((tx) =>
      registrarMovimentacaoNaTransacao(tx, cartaoId, dados, usuarioId),
    );
  }
  return registrarMovimentacaoNaTransacao(db, cartaoId, dados, usuarioId);
}
