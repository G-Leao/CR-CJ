import { AppError, naoEncontrado } from '../utils/errors.js';
import {
  apresentarCartao,
  apresentarServico,
  type CartaoCompleto,
  type ServicoCompleto,
  type StatusCartao,
  type TipoCartao,
} from '../utils/cartao.js';

type Database = {
  cartao: {
    findUnique: (args: unknown) => Promise<CartaoCompleto | null>;
    findFirst: (args: unknown) => Promise<CartaoCompleto | null>;
    findMany: (args: unknown) => Promise<CartaoCompleto[]>;
    create: (args: unknown) => Promise<CartaoCompleto>;
  };
  servico: {
    findFirst: (args: unknown) => Promise<ServicoCompleto | null>;
    findMany: (args: unknown) => Promise<ServicoCompleto[]>;
    create: (args: unknown) => Promise<ServicoCompleto>;
  };
  unidade: {
    findUnique: (args: unknown) => Promise<{ id: string; ativo: boolean } | null>;
  };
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
  },
};

const includeServico = {
  criadoPor: { select: { id: true, nome: true } },
};

export function normalizarNumero(numero: string) {
  return numero.trim().replace(/\s+/g, ' ').toUpperCase();
}

async function validarUnidade(db: Database, unidadeId?: string | null) {
  if (!unidadeId) return;
  const unidade = await db.unidade.findUnique({ where: { id: unidadeId } });
  if (!unidade || !unidade.ativo) {
    throw new AppError(400, 'UNIDADE_INVALIDA', 'Unidade nao encontrada ou inativa.');
  }
}

// Listagem enxuta: sem historico de movimentacoes nem servicos
// encerrados, que pesavam na rede da loja e no celular.
const includeCartaoResumo = {
  localizacaoAtual: true,
  criadoPor: { select: { id: true, nome: true } },
  servicos: {
    where: { status: { in: ['ABERTO', 'EM_ANDAMENTO'] } },
    include: { criadoPor: { select: { id: true, nome: true } } },
    orderBy: { criadoEm: 'desc' },
  },
  _count: { select: { servicos: true } },
};

export async function listarCartoes(
  db: Database,
  filtros: { busca?: string; tipo?: TipoCartao; status?: StatusCartao | StatusCartao[] },
) {
  const busca = filtros.busca?.trim();
  const cartoes = await db.cartao.findMany({
    where: {
      ...(filtros.tipo ? { tipo: filtros.tipo } : {}),
      ...(filtros.status
        ? {
            statusAtual: Array.isArray(filtros.status)
              ? { in: filtros.status }
              : filtros.status,
          }
        : {}),
      ...(busca
        ? { numero: { contains: normalizarNumero(busca), mode: 'insensitive' } }
        : {}),
    },
    include: includeCartaoResumo,
    orderBy: [{ atualizadoEm: 'desc' }, { numero: 'asc' }],
  });
  return cartoes.map((cartao) => apresentarCartao(cartao));
}

export async function buscarCartao(db: Database, id: string) {
  const cartao = await db.cartao.findUnique({ where: { id }, include: includeCartao });
  if (!cartao) throw naoEncontrado('Cartao');
  return apresentarCartao(cartao, true);
}

export async function criarCartao(
  db: Database,
  dados: { tipo: TipoCartao; numero: string; localizacaoAtualId?: string | null },
  criadoPorId: string,
) {
  const numero = normalizarNumero(dados.numero);
  await validarUnidade(db, dados.localizacaoAtualId);

  const existente = await db.cartao.findFirst({
    where: { tipo: dados.tipo, numero },
    include: includeCartao,
  });
  if (existente) {
    throw new AppError(
      409,
      'CARTAO_DUPLICADO',
      `Ja existe um cartao ${dados.tipo} com o numero ${numero}.`,
    );
  }

  const cartao = await db.cartao.create({
    data: {
      tipo: dados.tipo,
      numero,
      statusAtual: 'CADASTRADO',
      localizacaoAtualId: dados.localizacaoAtualId || null,
      criadoPorId,
    },
    include: includeCartao,
  });
  return apresentarCartao(cartao, true);
}

export async function listarServicosDoCartao(db: Database, cartaoId: string) {
  const cartao = await db.cartao.findUnique({ where: { id: cartaoId }, include: includeCartao });
  if (!cartao) throw naoEncontrado('Cartao');
  const servicos = await db.servico.findMany({
    where: { cartaoId },
    include: includeServico,
    orderBy: { criadoEm: 'desc' },
  });
  return servicos.map(apresentarServico);
}

export async function criarServico(
  db: Database,
  cartaoId: string,
  dados: { descricao: string; observacao?: string | null },
  criadoPorId: string,
) {
  const cartao = await db.cartao.findUnique({ where: { id: cartaoId }, include: includeCartao });
  if (!cartao) throw naoEncontrado('Cartao');

  if (cartao.statusAtual === 'ENTREGUE' || cartao.statusAtual === 'CANCELADO') {
    throw new AppError(
      409,
      'CARTAO_ENCERRADO',
      'Nao e possivel registrar servico em cartao entregue ou cancelado.',
    );
  }

  const servicoAtivo = await db.servico.findFirst({
    where: { cartaoId, status: { in: ['ABERTO', 'EM_ANDAMENTO'] } },
    include: includeServico,
  });
  if (servicoAtivo) {
    throw new AppError(
      409,
      'SERVICO_ATIVO_EXISTENTE',
      'Este cartao ja possui um servico aberto ou em andamento.',
    );
  }

  try {
    const servico = await db.servico.create({
      data: {
        cartaoId,
        descricao: dados.descricao.trim(),
        observacao: dados.observacao?.trim() || null,
        status: 'ABERTO',
        criadoPorId,
      },
      include: includeServico,
    });
    return apresentarServico(servico);
  } catch (error) {
    // Corrida entre duas pessoas: o indice unico parcial do banco
    // barra o segundo servico ativo e aqui vira o mesmo 409 da regra.
    if ((error as { code?: string })?.code === 'P2002') {
      throw new AppError(
        409,
        'SERVICO_ATIVO_EXISTENTE',
        'Este cartao ja possui um servico aberto ou em andamento.',
      );
    }
    throw error;
  }
}
