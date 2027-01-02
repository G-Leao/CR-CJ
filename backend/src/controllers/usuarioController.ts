import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import {
  alterarStatusUsuario,
  atualizarUsuario,
  buscarUsuario,
  criarUsuario,
  listarUsuarios,
} from '../services/usuarioService.js';

const perfilSchema = z.enum(['ADMIN', 'USUARIO']);
const criarSchema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome.').max(120),
  email: z.email('Informe um e-mail valido.').max(180),
  senha: z.string().min(8, 'A senha deve ter pelo menos 8 caracteres.').max(72, 'A senha deve ter no maximo 72 caracteres.'),
  perfil: perfilSchema.default('USUARIO'),
  unidadeId: z.uuid().nullable().optional(),
});
const atualizarSchema = z.object({
  nome: z.string().trim().min(2).max(120).optional(),
  email: z.email('Informe um e-mail valido.').max(180).optional(),
  senha: z.string().min(8, 'A senha deve ter pelo menos 8 caracteres.').max(72, 'A senha deve ter no maximo 72 caracteres.').optional(),
  perfil: perfilSchema.optional(),
  unidadeId: z.uuid().nullable().optional(),
}).refine((dados) => Object.keys(dados).length > 0, { message: 'Informe ao menos um campo para atualizar.' });
const statusSchema = z.object({ ativo: z.boolean() });
const idSchema = z.uuid();

export function criarUsuarioController(db: never) {
  return {
    async listar(_req: Request, res: Response, next: NextFunction) {
      try { res.json({ usuarios: await listarUsuarios(db) }); } catch (error) { next(error); }
    },
    async buscar(req: Request, res: Response, next: NextFunction) {
      try { res.json({ usuario: await buscarUsuario(db, idSchema.parse(req.params.id)) }); } catch (error) { next(error); }
    },
    async criar(req: Request, res: Response, next: NextFunction) {
      try { res.status(201).json({ usuario: await criarUsuario(db, criarSchema.parse(req.body)) }); } catch (error) { next(error); }
    },
    async atualizar(req: Request, res: Response, next: NextFunction) {
      try {
        res.json({ usuario: await atualizarUsuario(db, idSchema.parse(req.params.id), atualizarSchema.parse(req.body), req.usuario!.id) });
      } catch (error) { next(error); }
    },
    async status(req: Request, res: Response, next: NextFunction) {
      try {
        const { ativo } = statusSchema.parse(req.body);
        res.json({ usuario: await alterarStatusUsuario(db, idSchema.parse(req.params.id), ativo, req.usuario!.id) });
      } catch (error) { next(error); }
    },
  };
}
