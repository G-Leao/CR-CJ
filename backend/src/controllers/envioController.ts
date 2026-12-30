import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { enviarEmLote } from '../services/envioService.js';

const loteSchema = z.object({
  cartaoIds: z
    .array(z.uuid())
    .min(1, 'Selecione pelo menos um cartao para o envio em lote.')
    .max(50, 'O lote aceita no maximo 50 cartoes por envio.'),
  destinoId: z.uuid(),
  observacao: z.string().trim().max(2000).nullable().optional(),
});

export function criarEnvioController(db: never) {
  return {
    async lote(req: Request, res: Response, next: NextFunction) {
      try {
        const dados = loteSchema.parse(req.body);
        res.status(201).json(await enviarEmLote(db, dados, req.usuario!.id));
      } catch (error) {
        next(error);
      }
    },
  };
}
