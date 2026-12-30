export const rotulosTipo = {
  CJ: 'Cartão Joia',
  CR: 'Cartão Relógio',
};

export const rotulosStatusCartao = {
  CADASTRADO: 'Cadastrado',
  AGUARDANDO_ENVIO: 'Aguardando envio',
  EM_TRANSITO: 'Em trânsito',
  RECEBIDO: 'Recebido',
  EM_PRODUCAO: 'Em produção',
  PRONTO: 'Pronto',
  ENTREGUE: 'Entregue',
  CANCELADO: 'Cancelado',
};

export const rotulosTipoOcorrencia = {
  NAO_LOCALIZADO: 'Não localizado',
  DANIFICADO: 'Danificado',
  DIVERGENCIA: 'Divergência',
  OUTRA: 'Outra',
};

export const rotulosStatusServico = {
  ABERTO: 'Aberto',
  EM_ANDAMENTO: 'Em andamento',
  CONCLUIDO: 'Concluído',
  CANCELADO: 'Cancelado',
};

export function formatarData(valor) {
  if (!valor) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(valor));
}

// Espelho do mapa do back-end, so para montar as opcoes da tela.
// Quem decide se a transicao vale e sempre o back-end.
export const transicoesPermitidas = {
  CADASTRADO: ['AGUARDANDO_ENVIO', 'CANCELADO'],
  AGUARDANDO_ENVIO: ['EM_TRANSITO', 'CADASTRADO', 'CANCELADO'],
  EM_TRANSITO: ['RECEBIDO'],
  RECEBIDO: ['EM_PRODUCAO', 'PRONTO', 'AGUARDANDO_ENVIO', 'CANCELADO'],
  EM_PRODUCAO: ['PRONTO', 'AGUARDANDO_ENVIO', 'CANCELADO'],
  PRONTO: ['ENTREGUE', 'AGUARDANDO_ENVIO', 'CANCELADO'],
  ENTREGUE: [],
  CANCELADO: [],
};

export const rotulosAcao = {
  PREPARAR_ENVIO: 'Preparar envio',
  ENVIAR: 'Enviar',
  RECEBER: 'Receber',
  INICIAR_PRODUCAO: 'Iniciar produção',
  MARCAR_PRONTO: 'Marcar pronto',
  ENTREGAR: 'Entregar',
  CANCELAR: 'Cancelar',
  RETORNAR_CADASTRO: 'Retornar para cadastrado',
  MUDANCA_LOCALIZACAO: 'Mudança de localização',
};
