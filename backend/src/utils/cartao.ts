export type TipoCartao = 'CJ' | 'CR';
export type StatusCartao =
  | 'CADASTRADO'
  | 'AGUARDANDO_ENVIO'
  | 'EM_TRANSITO'
  | 'RECEBIDO'
  | 'EM_PRODUCAO'
  | 'PRONTO'
  | 'ENTREGUE'
  | 'CANCELADO';
export type StatusServico = 'ABERTO' | 'EM_ANDAMENTO' | 'CONCLUIDO' | 'CANCELADO';

export type ServicoCompleto = {
  id: string;
  cartaoId: string;
  descricao: string;
  observacao: string | null;
  status: StatusServico;
  criadoPorId: string;
  criadoEm: Date;
  atualizadoEm: Date;
  concluidoEm: Date | null;
  criadoPor?: { id: string; nome: string } | null;
};

export type CartaoCompleto = {
  id: string;
  tipo: TipoCartao;
  numero: string;
  statusAtual: StatusCartao;
  localizacaoAtualId: string | null;
  versao: number;
  criadoPorId: string;
  criadoEm: Date;
  atualizadoEm: Date;
  localizacaoAtual?: { id: string; nome: string; codigo: string; ativo: boolean } | null;
  criadoPor?: { id: string; nome: string } | null;
  servicos?: ServicoCompleto[];
  _count?: { servicos: number };
  movimentacoes?: MovimentacaoCompleta[];
};

export function apresentarServico(servico: ServicoCompleto) {
  return {
    id: servico.id,
    cartaoId: servico.cartaoId,
    descricao: servico.descricao,
    observacao: servico.observacao,
    status: servico.status,
    criadoPor: servico.criadoPor
      ? { id: servico.criadoPor.id, nome: servico.criadoPor.nome }
      : null,
    criadoEm: servico.criadoEm,
    atualizadoEm: servico.atualizadoEm,
    concluidoEm: servico.concluidoEm,
  };
}

export function apresentarCartao(cartao: CartaoCompleto, comServicos = false) {
  const servicos = cartao.servicos || [];
  const servicoAtivo = servicos.find(
    (servico) => servico.status === 'ABERTO' || servico.status === 'EM_ANDAMENTO',
  );
  return {
    id: cartao.id,
    tipo: cartao.tipo,
    numero: cartao.numero,
    statusAtual: cartao.statusAtual,
    localizacaoAtual: cartao.localizacaoAtual
      ? {
          id: cartao.localizacaoAtual.id,
          nome: cartao.localizacaoAtual.nome,
          codigo: cartao.localizacaoAtual.codigo,
        }
      : null,
    servicoAtivo: servicoAtivo ? apresentarServico(servicoAtivo) : null,
    totalServicos: cartao._count?.servicos ?? servicos.length,
    ...(comServicos
      ? {
          servicos: servicos.map(apresentarServico),
          movimentacoes: (cartao.movimentacoes || []).map(apresentarMovimentacao),
        }
      : {}),
    criadoPor: cartao.criadoPor
      ? { id: cartao.criadoPor.id, nome: cartao.criadoPor.nome }
      : null,
    criadoEm: cartao.criadoEm,
    atualizadoEm: cartao.atualizadoEm,
  };
}

export type MovimentacaoCompleta = {
  id: string;
  cartaoId: string;
  servicoId: string | null;
  usuarioId: string;
  acao: string;
  statusAnterior: StatusCartao | null;
  statusNovo: StatusCartao;
  origemId: string | null;
  destinoId: string | null;
  observacao: string | null;
  criadoEm: Date;
  usuario?: { id: string; nome: string } | null;
  origem?: { id: string; nome: string; codigo: string } | null;
  destino?: { id: string; nome: string; codigo: string } | null;
  servico?: { id: string; descricao: string; status: StatusServico } | null;
};

const apresentarUnidade = (unidade?: { id: string; nome: string; codigo: string } | null) =>
  unidade ? { id: unidade.id, nome: unidade.nome, codigo: unidade.codigo } : null;

export function apresentarMovimentacao(movimentacao: MovimentacaoCompleta) {
  return {
    id: movimentacao.id,
    cartaoId: movimentacao.cartaoId,
    servico: movimentacao.servico
      ? {
          id: movimentacao.servico.id,
          descricao: movimentacao.servico.descricao,
          status: movimentacao.servico.status,
        }
      : null,
    usuario: movimentacao.usuario
      ? { id: movimentacao.usuario.id, nome: movimentacao.usuario.nome }
      : null,
    acao: movimentacao.acao,
    statusAnterior: movimentacao.statusAnterior,
    statusNovo: movimentacao.statusNovo,
    origem: apresentarUnidade(movimentacao.origem),
    destino: apresentarUnidade(movimentacao.destino),
    observacao: movimentacao.observacao,
    criadoEm: movimentacao.criadoEm,
  };
}

// Mapa central de transicoes. O back-end e a autoridade: o front apenas
// espelha este mapa para montar as opcoes, e qualquer pedido fora dele
// e bloqueado aqui.
export const transicoesPermitidas: Record<StatusCartao, StatusCartao[]> = {
  CADASTRADO: ['AGUARDANDO_ENVIO', 'CANCELADO'],
  AGUARDANDO_ENVIO: ['EM_TRANSITO', 'CADASTRADO', 'CANCELADO'],
  EM_TRANSITO: ['RECEBIDO'],
  RECEBIDO: ['EM_PRODUCAO', 'PRONTO', 'AGUARDANDO_ENVIO', 'CANCELADO'],
  EM_PRODUCAO: ['PRONTO', 'AGUARDANDO_ENVIO', 'CANCELADO'],
  PRONTO: ['ENTREGUE', 'AGUARDANDO_ENVIO', 'CANCELADO'],
  ENTREGUE: [],
  CANCELADO: [],
};

export const acaoPorStatusNovo: Record<StatusCartao, string> = {
  CADASTRADO: 'RETORNAR_CADASTRO',
  AGUARDANDO_ENVIO: 'PREPARAR_ENVIO',
  EM_TRANSITO: 'ENVIAR',
  RECEBIDO: 'RECEBER',
  EM_PRODUCAO: 'INICIAR_PRODUCAO',
  PRONTO: 'MARCAR_PRONTO',
  ENTREGUE: 'ENTREGAR',
  CANCELADO: 'CANCELAR',
};

export type TipoOcorrencia = 'NAO_LOCALIZADO' | 'DANIFICADO' | 'DIVERGENCIA' | 'OUTRA';
export type StatusOcorrencia = 'ABERTA' | 'RESOLVIDA';

export type OcorrenciaCompleta = {
  id: string;
  cartaoId: string;
  tipo: TipoOcorrencia;
  descricao: string;
  statusOcorrencia: StatusOcorrencia;
  registradaPorId: string;
  resolvidaPorId: string | null;
  criadoEm: Date;
  resolvidoEm: Date | null;
  cartao?: { id: string; tipo: TipoCartao; numero: string; statusAtual: StatusCartao } | null;
  registradaPor?: { id: string; nome: string } | null;
  resolvidaPor?: { id: string; nome: string } | null;
};

export function apresentarOcorrencia(ocorrencia: OcorrenciaCompleta) {
  return {
    id: ocorrencia.id,
    cartao: ocorrencia.cartao
      ? {
          id: ocorrencia.cartao.id,
          tipo: ocorrencia.cartao.tipo,
          numero: ocorrencia.cartao.numero,
          statusAtual: ocorrencia.cartao.statusAtual,
        }
      : null,
    tipo: ocorrencia.tipo,
    descricao: ocorrencia.descricao,
    status: ocorrencia.statusOcorrencia,
    registradaPor: ocorrencia.registradaPor
      ? { id: ocorrencia.registradaPor.id, nome: ocorrencia.registradaPor.nome }
      : null,
    resolvidaPor: ocorrencia.resolvidaPor
      ? { id: ocorrencia.resolvidaPor.id, nome: ocorrencia.resolvidaPor.nome }
      : null,
    criadoEm: ocorrencia.criadoEm,
    resolvidoEm: ocorrencia.resolvidoEm,
  };
}
