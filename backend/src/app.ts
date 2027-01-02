import cors from 'cors';
import express from 'express';
import { rotaNaoEncontrada, tratarErros } from './middlewares/errors.js';
import { criarLimiteApi } from './middlewares/limiteApi.js';
import { criarRotas } from './routes/index.js';

export function criarApp(opcoes: {
  db: unknown;
  jwtSecret: string;
  jwtExpiresIn?: string;
  corsOrigin?: string;
  loginLimite?: { maxFalhas?: number; janelaMs?: number };
  apiLimite?: { maxRequisicoes?: number; janelaMs?: number };
}) {
  const app = express();
  app.disable('x-powered-by');
  // Atras do proxy do provedor de hospedagem, req.ip precisa refletir
  // o cliente real para os limites por IP funcionarem. Um unico salto
  // de proxy: confiar em mais permitiria forjar X-Forwarded-For.
  if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    // A API so devolve JSON e CSV: nada aqui deve ser embutido,
    // executado como pagina ou guardado em cache compartilhado.
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cache-Control', 'no-store');
    if (process.env.NODE_ENV === 'production') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });
  app.use(
    cors({
      origin: opcoes.corsOrigin || 'http://localhost:5173',
      methods: ['GET', 'POST', 'PATCH'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      maxAge: 600,
    }),
  );
  app.use(criarLimiteApi(opcoes.apiLimite));
  app.use(express.json({ limit: '1mb' }));
  app.use(criarRotas(opcoes.db as never, opcoes.jwtSecret, opcoes.jwtExpiresIn || '8h', opcoes.loginLimite));
  app.use(rotaNaoEncontrada);
  app.use(tratarErros);
  return app;
}
