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
