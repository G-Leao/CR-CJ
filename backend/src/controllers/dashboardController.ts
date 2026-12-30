import type { NextFunction, Request, Response } from 'express';
import { montarDashboard } from '../services/dashboardService.js';

export function criarDashboardController(db: never) {
  return {
    async mostrar(_req: Request, res: Response, next: NextFunction) {
      try {
        res.json(await montarDashboard(db));
      } catch (error) {
        next(error);
      }
    },
  };
}
