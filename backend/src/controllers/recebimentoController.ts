import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import {
  confirmarRecebimento,
  listarRecebimentosPendentes,
} from '../services/recebimentoService.js';

const idSchema = z.uuid();
const pendentesSchema = z.object({ destinoId: z.uuid().optional() });
const confirmarSchema = z.object({
  unidadeId: z.uuid().nullable().optional(),
  observacao: z.string().trim().max(2000).nullable().optional(),
});

export function criarRecebimentoController(db: never) {
  return {
    async pendentes(req: Request, res: Response, next: NextFunction) {
      try {
        const filtro = pendentesSchema.parse(req.query);
        res.json({ pendentes: await listarRecebimentosPendentes(db, filtro) });
      } catch (error) {
        next(error);
      }
    },
    async confirmar(req: Request, res: Response, next: NextFunction) {
      try {
        const cartaoId = idSchema.parse(req.params.id);
        const dados = confirmarSchema.parse(req.body || {});
        res
          .status(201)
          .json(await confirmarRecebimento(db, cartaoId, dados, req.usuario!.id));
      } catch (error) {
        next(error);
      }
    },
  };
}
