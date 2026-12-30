import { Router } from 'express';
import { criarAuthController } from '../controllers/authController.js';
import { criarUnidadeController } from '../controllers/unidadeController.js';
import { criarUsuarioController } from '../controllers/usuarioController.js';
import { autenticar, exigirPerfil } from '../middlewares/auth.js';

export function criarRotas(db: never, jwtSecret: string, jwtExpiresIn: string) {
  const router = Router();
  const auth = criarAuthController(db, jwtSecret, jwtExpiresIn);
  const usuarios = criarUsuarioController(db);
  const unidades = criarUnidadeController(db);
  const protegido = autenticar(db, jwtSecret);
  const somenteAdmin = [protegido, exigirPerfil('ADMIN')];

  router.get('/health', (_req, res) => res.json({ status: 'ok' }));
  router.post('/auth/login', auth.login);
  router.get('/auth/me', protegido, auth.me);
  router.get('/unidades', protegido, unidades.listar);

  router.post('/usuarios', ...somenteAdmin, usuarios.criar);
  router.get('/usuarios', ...somenteAdmin, usuarios.listar);
  router.get('/usuarios/:id', ...somenteAdmin, usuarios.buscar);
  router.patch('/usuarios/:id', ...somenteAdmin, usuarios.atualizar);
  router.patch('/usuarios/:id/status', ...somenteAdmin, usuarios.status);

  return router;
}
