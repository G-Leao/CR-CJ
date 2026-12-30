import { AppError, naoEncontrado } from '../utils/errors.js';
import { apresentarCartao, apresentarMovimentacao } from '../utils/cartao.js';
import {
  registrarMovimentacaoNaTransacao,
  type Tx,
} from './movimentacaoService.js';

type Database = Tx & {
  $transaction?: <T>(fn: (tx: Tx) => Promise<T>) => Promise<T>;
};

const includeMovimentacao = {
  usuario: { select: { id: true, nome: true } },
  origem: true,
  destino: true,
  servico: { select: { id: true, descricao: true, status: true } },
};

async function ultimoEnvio(tx: Tx, cartaoId: string) {
  return tx.movimentacao.findFirst({
    where: { cartaoId, statusNovo: 'EM_TRANSITO' },
    include: includeMovimentacao,
    orderBy: { criadoEm: 'desc' },
  });
}

// Fase 5: confirmacao de recebimento. A fila mostra os cartoes em
// transito com origem, destino esperado e quando foram enviados.
export async function listarRecebimentosPendentes(
  db: Database,
  filtro: { destinoId?: string },
) {
  const cartoes = await db.cartao.findMany({
    where: { statusAtual: 'EM_TRANSITO' },
    include: {
      localizacaoAtual: true,
      criadoPor: { select: { id: true, nome: true } },
      servicos: {
        include: { criadoPor: { select: { id: true, nome: true } } },
        orderBy: { criadoEm: 'desc' },
      },
    },
    orderBy: { atualizadoEm: 'asc' },
  });

  // Ultimo envio de todos de uma vez, sem uma consulta por cartao.
  const envios = cartoes.length
    ? await db.movimentacao.findMany({
        where: { cartaoId: { in: cartoes.map((cartao) => cartao.id) }, statusNovo: 'EM_TRANSITO' },
        include: includeMovimentacao,
        orderBy: { criadoEm: 'desc' },
      })
    : [];
  const envioPorCartao = new Map<string, (typeof envios)[number]>();
  for (const envio of envios) {
    if (!envioPorCartao.has(envio.cartaoId)) envioPorCartao.set(envio.cartaoId, envio);
  }

  const pendentes = [];
  for (const cartao of cartoes) {
    const envio = envioPorCartao.get(cartao.id) || null;
    if (filtro.destinoId && envio?.destinoId !== filtro.destinoId) continue;
    pendentes.push({
      cartao: apresentarCartao(cartao),
      envio: envio ? apresentarMovimentacao(envio) : null,
      destinoEsperado: envio?.destino
        ? { id: envio.destino.id, nome: envio.destino.nome, codigo: envio.destino.codigo }
        : null,
    });
  }
  return pendentes;
}

export async function confirmarRecebimento(
  db: Database,
  cartaoId: string,
  dados: { unidadeId?: string | null; observacao?: string | null },
  usuarioId: string,
) {
  const executar = async (tx: Tx) => {
    const cartao = await tx.cartao.findUnique({ where: { id: cartaoId } });
    if (!cartao) throw naoEncontrado('Cartao');
    if (cartao.statusAtual !== 'EM_TRANSITO') {
      throw new AppError(
        409,
        'CARTAO_NAO_ESTA_EM_TRANSITO',
        'So e possivel confirmar o recebimento de cartao em transito.',
      );
    }

    const envio = await ultimoEnvio(tx, cartaoId);
    const destinoEsperadoId = envio?.destinoId || null;
    if (!destinoEsperadoId && !dados.unidadeId) {
      throw new AppError(
        409,
        'DESTINO_NAO_ENCONTRADO',
        'Nao encontrei o destino do envio. Informe a unidade que recebeu o cartao.',
      );
    }
    // Chegou em unidade diferente da esperada: nao confirmo por cima.
    // Isso e divergencia para registrar como ocorrencia, mantendo o
    // status e a localizacao conhecida como estao.
    if (dados.unidadeId && destinoEsperadoId && dados.unidadeId !== destinoEsperadoId) {
      throw new AppError(
        409,
        'RECEBIMENTO_DIVERGENTE',
        'O cartao chegou em unidade diferente do destino do envio. Registre uma ocorrencia de divergencia em vez de confirmar o recebimento.',
      );
    }

    return registrarMovimentacaoNaTransacao(
      tx,
      cartaoId,
      {
        statusNovo: 'RECEBIDO',
        destinoId: destinoEsperadoId || dados.unidadeId || null,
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
