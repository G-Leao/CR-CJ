import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { listarMovimentacoes, registrarMovimentacao } from '../services/movimentacaoService.js';

const idSchema = z.uuid();

const registrarSchema = z.object({
  statusNovo: z.enum([
    'CADASTRADO',
    'AGUARDANDO_ENVIO',
    'EM_TRANSITO',
    'RECEBIDO',
    'EM_PRODUCAO',
    'PRONTO',
    'ENTREGUE',
    'CANCELADO',
  ]),
  destinoId: z.uuid().nullable().optional(),
  observacao: z.string().trim().max(2000).nullable().optional(),
});

export function criarMovimentacaoController(db: never) {
  return {
    async listar(req: Request, res: Response, next: NextFunction) {
      try {
        const cartaoId = idSchema.parse(req.params.id);
        res.json({ movimentacoes: await listarMovimentacoes(db, cartaoId) });
      } catch (error) {
        next(error);
      }
    },
    async registrar(req: Request, res: Response, next: NextFunction) {
      try {
        const cartaoId = idSchema.parse(req.params.id);
        const dados = registrarSchema.parse(req.body);
        const resultado = await registrarMovimentacao(db, cartaoId, dados, req.usuario!.id);
        res.status(201).json(resultado);
      } catch (error) {
        next(error);
      }
    },
  };
}
