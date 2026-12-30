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
    totalServicos: servicos.length,
    ...(comServicos ? { servicos: servicos.map(apresentarServico) } : {}),
    criadoPor: cartao.criadoPor
      ? { id: cartao.criadoPor.id, nome: cartao.criadoPor.nome }
      : null,
    criadoEm: cartao.criadoEm,
    atualizadoEm: cartao.atualizadoEm,
  };
}
