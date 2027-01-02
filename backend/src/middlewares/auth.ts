import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { naoAutorizado, proibido } from '../utils/errors.js';
import type { UsuarioComUnidade } from '../utils/usuario.js';

export type AuthDatabase = {
  usuario: {
    findUnique: (args: unknown) => Promise<UsuarioComUnidade | null>;
  };
};

declare global {
  namespace Express {
    interface Request {
      usuario?: UsuarioComUnidade;
    }
  }
}

export function autenticar(db: AuthDatabase, jwtSecret: string) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const cabecalho = req.headers.authorization;
      if (!cabecalho?.startsWith('Bearer ')) throw naoAutorizado();
      const token = cabecalho.slice('Bearer '.length).trim();
      const payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] }) as { sub?: string; tv?: number };
      if (!payload.sub) throw naoAutorizado();

      const usuario = await db.usuario.findUnique({
        where: { id: payload.sub },
        include: { unidade: true },
      });
      if (!usuario || !usuario.ativo) throw naoAutorizado();
      // Trocar a senha sobe a versao do token e derruba sessoes antigas.
      if ((payload.tv ?? 0) !== (usuario.tokenVersao ?? 0)) throw naoAutorizado();
      req.usuario = usuario;
      next();
    } catch (error) {
      next(error instanceof Error && 'status' in error ? error : naoAutorizado());
    }
  };
}

export function exigirPerfil(...perfis: Array<'ADMIN' | 'USUARIO'>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.usuario) return next(naoAutorizado());
    if (!perfis.includes(req.usuario.perfil)) return next(proibido());
    next();
  };
}
