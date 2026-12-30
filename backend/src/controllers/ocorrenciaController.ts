import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import {
  listarOcorrencias,
  registrarOcorrencia,
  resolverOcorrencia,
} from '../services/ocorrenciaService.js';

const idSchema = z.uuid();
const criarSchema = z.object({
  cartaoId: z.uuid(),
  tipo: z.enum(['NAO_LOCALIZADO', 'DANIFICADO', 'DIVERGENCIA', 'OUTRA']),
  descricao: z.string().trim().min(3).max(2000),
});
const filtrosSchema = z.object({
  status: z.enum(['ABERTA', 'RESOLVIDA']).optional(),
  tipo: z.enum(['NAO_LOCALIZADO', 'DANIFICADO', 'DIVERGENCIA', 'OUTRA']).optional(),
  tipoCartao: z.enum(['CJ', 'CR']).optional(),
  cartaoId: z.uuid().optional(),
  busca: z.string().trim().max(50).optional(),
});

export function criarOcorrenciaController(db: never) {
  return {
    async criar(req: Request, res: Response, next: NextFunction) {
      try {
        const dados = criarSchema.parse(req.body);
        res.status(201).json({ ocorrencia: await registrarOcorrencia(db, dados, req.usuario!.id) });
      } catch (error) {
        next(error);
      }
    },
    async listar(req: Request, res: Response, next: NextFunction) {
      try {
        const filtros = filtrosSchema.parse(req.query);
        res.json({ ocorrencias: await listarOcorrencias(db, filtros) });
      } catch (error) {
        next(error);
      }
    },
    async resolver(req: Request, res: Response, next: NextFunction) {
      try {
        const id = idSchema.parse(req.params.id);
        res.json({ ocorrencia: await resolverOcorrencia(db, id, req.usuario!.id) });
      } catch (error) {
        next(error);
      }
    },
  };
}
