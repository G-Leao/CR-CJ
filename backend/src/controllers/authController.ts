import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { login } from '../services/authService.js';
import { apresentarUsuario } from '../utils/usuario.js';

const loginSchema = z.object({
  email: z.email('Informe um e-mail valido.').max(180),
  senha: z.string().min(1, 'Informe a senha.').max(128),
});

export function criarAuthController(db: never, jwtSecret: string, jwtExpiresIn: string) {
  return {
    async login(req: Request, res: Response, next: NextFunction) {
      try {
        const dados = loginSchema.parse(req.body);
        res.json(await login(db, dados, jwtSecret, jwtExpiresIn));
      } catch (error) { next(error); }
    },
    me(req: Request, res: Response) {
      res.json({ usuario: apresentarUsuario(req.usuario!) });
    },
  };
}
