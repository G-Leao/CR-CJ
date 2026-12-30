import cors from 'cors';
import express from 'express';
import { rotaNaoEncontrada, tratarErros } from './middlewares/errors.js';
import { criarRotas } from './routes/index.js';

export function criarApp(opcoes: {
  db: unknown;
  jwtSecret: string;
  jwtExpiresIn?: string;
  corsOrigin?: string;
  loginLimite?: { maxFalhas?: number; janelaMs?: number };
}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: opcoes.corsOrigin || 'http://localhost:5173' }));
  app.use(express.json({ limit: '1mb' }));
  app.use(criarRotas(opcoes.db as never, opcoes.jwtSecret, opcoes.jwtExpiresIn || '8h', opcoes.loginLimite));
  app.use(rotaNaoEncontrada);
  app.use(tratarErros);
  return app;
}
