import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { avancarProducao, filasDeProducao } from '../services/producaoService.js';

const idSchema = z.uuid();
const avancarSchema = z.object({
  acao: z.enum(['INICIAR_PRODUCAO', 'MARCAR_PRONTO', 'ENTREGAR']),
  observacao: z.string().trim().max(2000).nullable().optional(),
});

export function criarProducaoController(db: never) {
  return {
    async filas(_req: Request, res: Response, next: NextFunction) {
      try {
        res.json(await filasDeProducao(db));
      } catch (error) {
        next(error);
      }
    },
    async avancar(req: Request, res: Response, next: NextFunction) {
      try {
        const cartaoId = idSchema.parse(req.params.id);
        const dados = avancarSchema.parse(req.body);
        res
          .status(201)
          .json(await avancarProducao(db, cartaoId, dados, req.usuario!.id));
      } catch (error) {
        next(error);
      }
    },
  };
}
