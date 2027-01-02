import type { MovimentacaoCompleta, StatusCartao, TipoCartao } from '../utils/cartao.js';

type CartaoResumo = {
  id: string;
  tipo: TipoCartao;
  numero: string;
  statusAtual: StatusCartao;
  localizacaoAtualId: string | null;
  localizacaoAtual?: { id: string; nome: string; codigo: string } | null;
  criadoEm: Date;
  atualizadoEm: Date;
};

type MovimentacaoRelatorio = MovimentacaoCompleta & {
  cartao?: { id: string; tipo: TipoCartao; numero: string } | null;
};

type OcorrenciaRelatorio = {
  id: string;
  tipo: string;
  descricao: string;
  statusOcorrencia: string;
  criadoEm: Date;
  resolvidoEm: Date | null;
  cartao?: { id: string; tipo: TipoCartao; numero: string } | null;
  registradaPor?: { id: string; nome: string } | null;
  resolvidaPor?: { id: string; nome: string } | null;
};

type Database = {
  cartao: { findMany: (args: unknown) => Promise<CartaoResumo[]> };
  movimentacao: { findMany: (args: unknown) => Promise<MovimentacaoRelatorio[]> };
  ocorrencia: { findMany: (args: unknown) => Promise<OcorrenciaRelatorio[]> };
};

const includeMovimentacao = {
  usuario: { select: { id: true, nome: true } },
  origem: true,
  destino: true,
  servico: { select: { id: true, descricao: true, status: true } },
  cartao: { select: { id: true, tipo: true, numero: true } },
};

export type Periodo = { de?: Date; ate?: Date };

function wherePeriodo(periodo: Periodo) {
  if (!periodo.de && !periodo.ate) return {};
  return {
    criadoEm: {
      ...(periodo.de ? { gte: periodo.de } : {}),
      ...(periodo.ate ? { lte: periodo.ate } : {}),
    },
  };
}

// O periodo filtra na consulta e nao existe teto de linhas: cortar as
// mais antigas antes de filtrar fazia o relatorio do mes sumir com o
// tempo, sem nenhum aviso.
async function movimentacoesDoPeriodo(db: Database, periodo: Periodo) {
  const movimentacoes = await db.movimentacao.findMany({
    where: wherePeriodo(periodo),
    include: includeMovimentacao,
    orderBy: { criadoEm: 'asc' },
  });
  return movimentacoes.sort(
    (a, b) => new Date(a.criadoEm).getTime() - new Date(b.criadoEm).getTime(),
  );
}

function linhaMovimentacao(movimentacao: MovimentacaoRelatorio) {
  return {
    dataHora: new Date(movimentacao.criadoEm).toISOString(),
    cartao: movimentacao.cartao ? `${movimentacao.cartao.tipo} ${movimentacao.cartao.numero}` : '',
    acao: movimentacao.acao,
    statusAnterior: movimentacao.statusAnterior || '',
    statusNovo: movimentacao.statusNovo,
    origem: movimentacao.origem?.nome || '',
    destino: movimentacao.destino?.nome || '',
    usuario: movimentacao.usuario?.nome || '',
    servico: movimentacao.servico?.descricao || '',
    observacao: movimentacao.observacao || '',
  };
}

export async function relatorioMovimentacoes(db: Database, periodo: Periodo) {
  const movimentacoes = await movimentacoesDoPeriodo(db, periodo);
  return movimentacoes.map(linhaMovimentacao);
}

export async function relatorioCartoes(db: Database) {
  const cartoes = await db.cartao.findMany({
    include: { localizacaoAtual: true },
    orderBy: [{ tipo: 'asc' }, { numero: 'asc' }],
  });
  return cartoes.map((cartao) => ({
    cartao: `${cartao.tipo} ${cartao.numero}`,
    tipo: cartao.tipo,
    numero: cartao.numero,
    status: cartao.statusAtual,
    localizacao: cartao.localizacaoAtual?.nome || 'Sem localização definida',
    cadastradoEm: new Date(cartao.criadoEm).toISOString(),
    atualizadoEm: new Date(cartao.atualizadoEm).toISOString(),
  }));
}

export async function relatorioOcorrencias(db: Database, periodo: Periodo) {
  const ocorrencias = await db.ocorrencia.findMany({
    where: wherePeriodo(periodo),
    include: {
      cartao: { select: { id: true, tipo: true, numero: true } },
      registradaPor: { select: { id: true, nome: true } },
      resolvidaPor: { select: { id: true, nome: true } },
    },
    orderBy: { criadoEm: 'asc' },
  });
  return ocorrencias
    .sort((a, b) => new Date(a.criadoEm).getTime() - new Date(b.criadoEm).getTime())
    .map((ocorrencia) => ({
      dataHora: new Date(ocorrencia.criadoEm).toISOString(),
      cartao: ocorrencia.cartao ? `${ocorrencia.cartao.tipo} ${ocorrencia.cartao.numero}` : '',
      tipo: ocorrencia.tipo,
      descricao: ocorrencia.descricao,
      situacao: ocorrencia.statusOcorrencia,
      registradaPor: ocorrencia.registradaPor?.nome || '',
      resolvidaPor: ocorrencia.resolvidaPor?.nome || '',
      resolvidoEm: ocorrencia.resolvidoEm ? new Date(ocorrencia.resolvidoEm).toISOString() : '',
    }));
}

// Resumo do periodo: volumes por acao, fluxo entre unidades e tempo
// medio em transito, pareando cada envio com o recebimento seguinte do
// mesmo cartao.
export async function resumoRelatorio(db: Database, periodo: Periodo) {
  const movimentacoes = await movimentacoesDoPeriodo(db, periodo);
  const porAcao: Record<string, number> = {};
  const fluxo: Record<string, number> = {};
  for (const movimentacao of movimentacoes) {
    porAcao[movimentacao.acao] = (porAcao[movimentacao.acao] || 0) + 1;
    if (
      (movimentacao.acao === 'ENVIAR' || movimentacao.acao === 'MUDANCA_LOCALIZACAO') &&
      movimentacao.origem?.nome &&
      movimentacao.destino?.nome
    ) {
      const chave = `${movimentacao.origem.nome} para ${movimentacao.destino.nome}`;
      fluxo[chave] = (fluxo[chave] || 0) + 1;
    }
  }

  const enviosPorCartao = new Map<string, number[]>();
  const recebimentosPorCartao = new Map<string, number[]>();
  for (const movimentacao of movimentacoes) {
    const tempo = new Date(movimentacao.criadoEm).getTime();
    if (movimentacao.acao === 'ENVIAR') {
      enviosPorCartao.set(movimentacao.cartaoId, [...(enviosPorCartao.get(movimentacao.cartaoId) || []), tempo]);
    }
    if (movimentacao.acao === 'RECEBER') {
      recebimentosPorCartao.set(movimentacao.cartaoId, [...(recebimentosPorCartao.get(movimentacao.cartaoId) || []), tempo]);
    }
  }
  const temposTransito: number[] = [];
  for (const [cartaoId, envios] of enviosPorCartao) {
    const recebimentos = (recebimentosPorCartao.get(cartaoId) || []).sort((a, b) => a - b);
    envios.sort((a, b) => a - b).forEach((envio, indice) => {
      if (recebimentos[indice] !== undefined && recebimentos[indice] >= envio) {
        temposTransito.push(recebimentos[indice] - envio);
      }
    });
  }
  const tempoMedioTransitoHoras = temposTransito.length
    ? Math.round((temposTransito.reduce((soma, tempo) => soma + tempo, 0) / temposTransito.length / 3600000) * 100) / 100
    : null;

  const ocorrencias = await relatorioOcorrencias(db, periodo);
  return {
    periodo: {
      de: periodo.de ? periodo.de.toISOString() : null,
      ate: periodo.ate ? periodo.ate.toISOString() : null,
    },
    totalMovimentacoes: movimentacoes.length,
    envios: porAcao.ENVIAR || 0,
    recebimentos: porAcao.RECEBER || 0,
    entregas: porAcao.ENTREGAR || 0,
    porAcao,
    fluxoEntreUnidades: Object.entries(fluxo)
      .map(([rota, total]) => ({ rota, total }))
      .sort((a, b) => b.total - a.total),
    tempoMedioTransitoHoras,
    transitosConcluidos: temposTransito.length,
    ocorrenciasNoPeriodo: ocorrencias.length,
    ocorrenciasAbertasNoPeriodo: ocorrencias.filter((item) => item.situacao === 'ABERTA').length,
  };
}

function escaparCsv(valor: unknown) {
  let texto = String(valor ?? '');
  // Celula comecando com =, +, - ou @ vira formula na planilha. O
  // apostrofo inicial mantem o texto como texto.
  if (/^\s*[=+\-@|\t\r]/.test(texto)) texto = `'${texto}`;
  return /[";\n\r]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;
}

// CSV com ponto e virgula e BOM, para abrir direto no Excel em portugues.
export function gerarCsv(linhas: Array<Record<string, unknown>>, colunas: string[]) {
  const cabecalho = colunas.join(';');
  const corpo = linhas.map((linha) => colunas.map((coluna) => escaparCsv(linha[coluna])).join(';'));
  return `\uFEFF${[cabecalho, ...corpo].join('\r\n')}\r\n`;
}
