import {
  apresentarMovimentacao,
  type MovimentacaoCompleta,
  type StatusCartao,
  type TipoCartao,
} from '../utils/cartao.js';

type CartaoResumo = {
  id: string;
  tipo: TipoCartao;
  numero: string;
  statusAtual: StatusCartao;
  localizacaoAtualId: string | null;
  localizacaoAtual?: { id: string; nome: string; codigo: string } | null;
};

type Database = {
  cartao: { findMany: (args: unknown) => Promise<CartaoResumo[]> };
  movimentacao: {
    findMany: (args: unknown) => Promise<
      Array<MovimentacaoCompleta & { cartao?: { id: string; tipo: TipoCartao; numero: string } | null }>
    >;
  };
  ocorrencia: {
    findMany: (args: unknown) => Promise<Array<{ id: string; statusOcorrencia: string; tipo: string }>>;
  };
  unidade: {
    findMany: (args: unknown) => Promise<Array<{ id: string; nome: string; codigo: string; ativo: boolean }>>;
  };
};

const STATUS: StatusCartao[] = [
  'CADASTRADO',
  'AGUARDANDO_ENVIO',
  'EM_TRANSITO',
  'RECEBIDO',
  'EM_PRODUCAO',
  'PRONTO',
  'ENTREGUE',
  'CANCELADO',
];

// O dia da loja e o de America/Sao_Paulo, nao o do servidor: em
// deploy UTC, o hoje viraria as 21h de Brasilia. O Brasil nao tem
// horario de verao desde 2019, entao o deslocamento fixo de 3h vale.
function inicioDoDia(data: Date) {
  const emBrasilia = new Date(data.getTime() - 3 * 60 * 60 * 1000);
  emBrasilia.setUTCHours(0, 0, 0, 0);
  return new Date(emBrasilia.getTime() + 3 * 60 * 60 * 1000);
}

// Dashboard de leitura: agrega o estado atual sem gravar nada. Status e
// localizacao seguem separados, cada um com a sua contagem.
export async function montarDashboard(db: Database, agora = new Date()) {
  const hoje = inicioDoDia(agora).getTime();
  const seteDiasAtras = hoje - 6 * 24 * 60 * 60 * 1000;
  const includeMovimentacao = {
    usuario: { select: { id: true, nome: true } },
    origem: true,
    destino: true,
    servico: { select: { id: true, descricao: true, status: true } },
    cartao: { select: { id: true, tipo: true, numero: true } },
  };
  // Sem teto silencioso: os totais contam tudo. Movimentacao entra so
  // a da janela de 7 dias que o dashboard mostra, filtrada na consulta.
  const [cartoes, movimentacoes, recentesBrutas, ocorrencias, unidades] = await Promise.all([
    db.cartao.findMany({ include: { localizacaoAtual: true } }),
    db.movimentacao.findMany({
      where: { criadoEm: { gte: new Date(seteDiasAtras) } },
      include: includeMovimentacao,
      orderBy: { criadoEm: 'desc' },
    }),
    db.movimentacao.findMany({
      include: includeMovimentacao,
      orderBy: { criadoEm: 'desc' },
      take: 10,
    }),
    db.ocorrencia.findMany({ where: { statusOcorrencia: 'ABERTA' } }),
    db.unidade.findMany({ where: { ativo: true }, orderBy: { nome: 'asc' } }),
  ]);

  const porStatus = Object.fromEntries(
    STATUS.map((status) => [status, cartoes.filter((cartao) => cartao.statusAtual === status).length]),
  ) as Record<StatusCartao, number>;

  const porTipo = {
    CJ: cartoes.filter((cartao) => cartao.tipo === 'CJ').length,
    CR: cartoes.filter((cartao) => cartao.tipo === 'CR').length,
  };

  const porUnidade = unidades.map((unidade) => ({
    unidade: { id: unidade.id, nome: unidade.nome, codigo: unidade.codigo },
    total: cartoes.filter((cartao) => cartao.localizacaoAtualId === unidade.id).length,
    prontos: cartoes.filter(
      (cartao) => cartao.localizacaoAtualId === unidade.id && cartao.statusAtual === 'PRONTO',
    ).length,
  }));
  const semLocalizacao = cartoes.filter((cartao) => !cartao.localizacaoAtualId).length;

  const movimentacoesHoje = movimentacoes.filter(
    (movimentacao) => new Date(movimentacao.criadoEm).getTime() >= hoje,
  ).length;
  const movimentacoesUltimos7Dias = movimentacoes.filter(
    (movimentacao) => new Date(movimentacao.criadoEm).getTime() >= seteDiasAtras,
  ).length;

  const ocorrenciasAbertas = ocorrencias.filter(
    (ocorrencia) => ocorrencia.statusOcorrencia === 'ABERTA',
  );
  const naoLocalizadosAbertos = ocorrenciasAbertas.filter(
    (ocorrencia) => ocorrencia.tipo === 'NAO_LOCALIZADO',
  ).length;

  const recentes = recentesBrutas.map((movimentacao) => ({
    ...apresentarMovimentacao(movimentacao),
    cartao: movimentacao.cartao
      ? { id: movimentacao.cartao.id, tipo: movimentacao.cartao.tipo, numero: movimentacao.cartao.numero }
      : null,
  }));

  return {
    geradoEm: agora,
    totais: {
      cartoes: cartoes.length,
      aguardandoEnvio: porStatus.AGUARDANDO_ENVIO,
      emTransito: porStatus.EM_TRANSITO,
      emProducao: porStatus.EM_PRODUCAO,
      prontos: porStatus.PRONTO,
      entregues: porStatus.ENTREGUE,
      ocorrenciasAbertas: ocorrenciasAbertas.length,
      naoLocalizadosAbertos,
      movimentacoesHoje,
      movimentacoesUltimos7Dias,
      semLocalizacao,
    },
    porStatus,
    porTipo,
    porUnidade,
    recentes,
  };
}
