import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/errors.js';

export function rotaNaoEncontrada(_req: Request, res: Response) {
  res.status(404).json({ erro: { codigo: 'ROTA_NAO_ENCONTRADA', mensagem: 'Rota nao encontrada.' } });
}

export function tratarErros(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof AppError) {
    return res.status(error.status).json({
      erro: { codigo: error.codigo, mensagem: error.message, ...(error.detalhes ? { detalhes: error.detalhes } : {}) },
    });
  }
  if (error instanceof ZodError) {
    return res.status(400).json({
      erro: {
        codigo: 'DADOS_INVALIDOS',
        mensagem: 'Confira os dados enviados.',
        detalhes: error.issues.map((issue) => ({ campo: issue.path.join('.'), mensagem: issue.message })),
      },
    });
  }
  const prismaError = error as { code?: string };
  if (prismaError?.code === 'P2002') {
    return res.status(409).json({ erro: { codigo: 'REGISTRO_DUPLICADO', mensagem: 'Ja existe um registro com esses dados.' } });
  }
  if (prismaError?.code === 'P2025') {
    return res.status(404).json({ erro: { codigo: 'NAO_ENCONTRADO', mensagem: 'Registro nao encontrado.' } });
  }
  console.error(error);
  return res.status(500).json({ erro: { codigo: 'ERRO_INTERNO', mensagem: 'Erro interno do servidor.' } });
}
