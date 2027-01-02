import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/errors.js';

// Teto geral de requisicoes por IP, alem do limite especifico de
// login: protege a API de varredura e abuso automatizado sem afetar
// o uso normal da equipe. O health check fica fora para o provedor
// de hospedagem nao ser bloqueado.
export function criarLimiteApi(opcoes: { maxRequisicoes?: number; janelaMs?: number } = {}) {
  const maxRequisicoes = opcoes.maxRequisicoes ?? 600;
  const janelaMs = opcoes.janelaMs ?? 5 * 60 * 1000;
  const requisicoes = new Map<string, number[]>();

  return function limiteApi(req: Request, res: Response, next: NextFunction) {
    if (req.path === '/health') return next();
    const chave = req.ip || 'sem-ip';
    const agora = Date.now();
    // Poda periodica: sem ela, IPs rotativos fariam o mapa crescer
    // sem limite na memoria do processo.
    if (requisicoes.size > 10000) {
      for (const [ip, tempos] of requisicoes) {
        const recentes = tempos.filter((tempo) => agora - tempo < janelaMs);
        if (recentes.length) requisicoes.set(ip, recentes);
        else requisicoes.delete(ip);
      }
    }
    const recentes = (requisicoes.get(chave) || []).filter((tempo) => agora - tempo < janelaMs);
    if (recentes.length >= maxRequisicoes) {
      requisicoes.set(chave, recentes);
      res.setHeader('Retry-After', String(Math.ceil(janelaMs / 1000)));
      return next(
        new AppError(429, 'MUITAS_REQUISICOES', 'Muitas requisicoes. Aguarde alguns minutos e tente de novo.'),
      );
    }
    requisicoes.set(chave, [...recentes, agora]);
    return next();
  };
}
