import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { historicoDoCartao, listarHistorico } from '../services/historicoService.js';

const idSchema = z.uuid();
const filtrosSchema = z.object({
  busca: z.string().trim().max(50).optional(),
  tipo: z.enum(['CJ', 'CR']).optional(),
  acao: z.string().trim().max(60).optional(),
  statusNovo: z
    .enum([
      'CADASTRADO',
      'AGUARDANDO_ENVIO',
      'EM_TRANSITO',
      'RECEBIDO',
      'EM_PRODUCAO',
      'PRONTO',
      'ENTREGUE',
      'CANCELADO',
    ])
    .optional(),
  unidadeId: z.uuid().optional(),
  usuarioId: z.uuid().optional(),
  de: z.coerce.date().optional(),
  ate: z.coerce.date().optional(),
  pagina: z.coerce.number().int().min(1).max(1000).optional(),
  limite: z.coerce.number().int().min(1).max(200).optional(),
}).refine((dados) => !dados.de || !dados.ate || dados.de <= dados.ate, {
  message: 'A data inicial nao pode ser maior que a data final.',
});

export function criarHistoricoController(db: never) {
  return {
    async listar(req: Request, res: Response, next: NextFunction) {
      try {
        const filtros = filtrosSchema.parse(req.query);
        res.json(await listarHistorico(db, filtros));
      } catch (error) {
        next(error);
      }
    },
    async doCartao(req: Request, res: Response, next: NextFunction) {
      try {
        const cartaoId = idSchema.parse(req.params.id);
        res.json(await historicoDoCartao(db, cartaoId));
      } catch (error) {
        next(error);
      }
    },
  };
}
