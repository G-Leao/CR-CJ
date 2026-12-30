import { AppError, naoEncontrado } from '../utils/errors.js';
import {
  apresentarOcorrencia,
  type OcorrenciaCompleta,
  type StatusOcorrencia,
  type TipoCartao,
  type TipoOcorrencia,
} from '../utils/cartao.js';

type Database = {
  cartao: {
    findUnique: (args: unknown) => Promise<{ id: string } | null>;
  };
  ocorrencia: {
    findUnique: (args: unknown) => Promise<OcorrenciaCompleta | null>;
    findFirst: (args: unknown) => Promise<OcorrenciaCompleta | null>;
    findMany: (args: unknown) => Promise<OcorrenciaCompleta[]>;
    create: (args: unknown) => Promise<OcorrenciaCompleta>;
    update: (args: unknown) => Promise<OcorrenciaCompleta>;
  };
};

const includeOcorrencia = {
  cartao: { select: { id: true, tipo: true, numero: true, statusAtual: true } },
  registradaPor: { select: { id: true, nome: true } },
  resolvidaPor: { select: { id: true, nome: true } },
};

// Registrar ocorrencia nunca muda o status nem a localizacao conhecida
// do cartao. Nao localizado e uma ocorrencia, nunca um status.
export async function registrarOcorrencia(
  db: Database,
  dados: { cartaoId: string; tipo: TipoOcorrencia; descricao: string },
  registradaPorId: string,
) {
  const cartao = await db.cartao.findUnique({ where: { id: dados.cartaoId } });
  if (!cartao) throw naoEncontrado('Cartao');

  const abertaIgual = await db.ocorrencia.findFirst({
    where: { cartaoId: dados.cartaoId, tipo: dados.tipo, statusOcorrencia: 'ABERTA' },
    include: includeOcorrencia,
  });
  if (abertaIgual) {
    throw new AppError(
      409,
      'OCORRENCIA_ABERTA_EXISTENTE',
      'Este cartao ja possui uma ocorrencia aberta deste tipo. Resolva a atual antes de abrir outra igual.',
    );
  }

  try {
    const ocorrencia = await db.ocorrencia.create({
      data: {
        cartaoId: dados.cartaoId,
        tipo: dados.tipo,
        descricao: dados.descricao.trim(),
        statusOcorrencia: 'ABERTA',
        registradaPorId,
      },
      include: includeOcorrencia,
    });
    return apresentarOcorrencia(ocorrencia);
  } catch (error) {
    // Corrida entre duas pessoas: o indice unico parcial do banco
    // barra a segunda ocorrencia aberta igual e aqui vira o mesmo 409.
    if ((error as { code?: string })?.code === 'P2002') {
      throw new AppError(
        409,
        'OCORRENCIA_ABERTA_EXISTENTE',
        'Este cartao ja possui uma ocorrencia aberta deste tipo. Resolva a atual antes de abrir outra igual.',
      );
    }
    throw error;
  }
}

export async function listarOcorrencias(
  db: Database,
  filtros: {
    status?: StatusOcorrencia;
    tipo?: TipoOcorrencia;
    tipoCartao?: TipoCartao;
    cartaoId?: string;
    busca?: string;
  },
) {
  const busca = filtros.busca?.trim();
  const ocorrencias = await db.ocorrencia.findMany({
    where: {
      ...(filtros.status ? { statusOcorrencia: filtros.status } : {}),
      ...(filtros.tipo ? { tipo: filtros.tipo } : {}),
      ...(filtros.cartaoId ? { cartaoId: filtros.cartaoId } : {}),
      // Tipo e busca do cartao filtram na consulta, sem corte antes.
      ...(filtros.tipoCartao || busca
        ? {
            cartao: {
              ...(filtros.tipoCartao ? { tipo: filtros.tipoCartao } : {}),
              ...(busca ? { numero: { contains: busca, mode: 'insensitive' } } : {}),
            },
          }
        : {}),
    },
    include: includeOcorrencia,
    orderBy: { criadoEm: 'desc' },
  });
  return ocorrencias.map(apresentarOcorrencia);
}

export async function resolverOcorrencia(db: Database, id: string, resolvidaPorId: string) {
  const ocorrencia = await db.ocorrencia.findUnique({
    where: { id },
    include: includeOcorrencia,
  });
  if (!ocorrencia) throw naoEncontrado('Ocorrencia');
  if (ocorrencia.statusOcorrencia === 'RESOLVIDA') {
    throw new AppError(409, 'OCORRENCIA_JA_RESOLVIDA', 'Esta ocorrencia ja foi resolvida.');
  }
  const resolvida = await db.ocorrencia.update({
    where: { id },
    data: {
      statusOcorrencia: 'RESOLVIDA',
      resolvidaPorId,
      resolvidoEm: new Date(),
    },
    include: includeOcorrencia,
  });
  return apresentarOcorrencia(resolvida);
}
