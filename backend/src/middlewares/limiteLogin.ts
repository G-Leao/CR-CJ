import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/errors.js';

// Limite de tentativas de login por IP e e-mail: depois de algumas
// falhas seguidas na janela, novas tentativas recebem 429 ate a janela
// passar. Login certo limpa o contador daquela combinacao.
export function criarLimiteLogin(opcoes: { maxFalhas?: number; janelaMs?: number } = {}) {
  const maxFalhas = opcoes.maxFalhas ?? 10;
  const janelaMs = opcoes.janelaMs ?? 15 * 60 * 1000;
  const falhas = new Map<string, number[]>();

  return function limiteLogin(req: Request, res: Response, next: NextFunction) {
    const email = String((req.body as { email?: unknown })?.email || '').trim().toLowerCase();
    const chave = `${req.ip || 'sem-ip'}|${email}`;
    const agora = Date.now();
    if (falhas.size > 10000) {
      for (const [outraChave, tempos] of falhas) {
        const validos = tempos.filter((tempo) => agora - tempo < janelaMs);
        if (validos.length) falhas.set(outraChave, validos);
        else falhas.delete(outraChave);
      }
    }
    const recentes = (falhas.get(chave) || []).filter((tempo) => agora - tempo < janelaMs);
    if (recentes.length >= maxFalhas) {
      falhas.set(chave, recentes);
      res.setHeader('Retry-After', String(Math.ceil(janelaMs / 1000)));
      return next(
        new AppError(
          429,
          'MUITAS_TENTATIVAS',
          'Muitas tentativas de login. Aguarde alguns minutos e tente de novo.',
        ),
      );
    }
    res.on('finish', () => {
      if (res.statusCode === 401) {
        falhas.set(chave, [...recentes, Date.now()]);
      } else if (res.statusCode >= 200 && res.statusCode < 300) {
        falhas.delete(chave);
      }
    });
    return next();
  };
}
