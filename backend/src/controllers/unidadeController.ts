import type { NextFunction, Request, Response } from 'express';
import { listarUnidades } from '../services/unidadeService.js';

export function criarUnidadeController(db: never) {
  return {
    async listar(_req: Request, res: Response, next: NextFunction) {
      try { res.json({ unidades: await listarUnidades(db) }); } catch (error) { next(error); }
    },
  };
}
