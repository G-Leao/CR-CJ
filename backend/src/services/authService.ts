import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { AppError } from '../utils/errors.js';
import { apresentarUsuario, type UsuarioComUnidade } from '../utils/usuario.js';

type LoginDatabase = {
  usuario: {
    findUnique: (args: unknown) => Promise<(UsuarioComUnidade & { senhaHash: string }) | null>;
  };
};

export async function login(
  db: LoginDatabase,
  dados: { email: string; senha: string },
  jwtSecret: string,
  jwtExpiresIn: string,
) {
  const email = dados.email.trim().toLowerCase();
  const usuario = await db.usuario.findUnique({ where: { email }, include: { unidade: true } });

  // Mesma resposta para e-mail inexistente e senha errada.
  if (!usuario || !(await bcrypt.compare(dados.senha, usuario.senhaHash))) {
    throw new AppError(401, 'CREDENCIAIS_INVALIDAS', 'E-mail ou senha invalidos.');
  }
  if (!usuario.ativo) {
    throw new AppError(403, 'USUARIO_INATIVO', 'Usuario inativo. Procure um administrador.');
  }

  const token = jwt.sign(
    { perfil: usuario.perfil },
    jwtSecret,
    { subject: usuario.id, expiresIn: jwtExpiresIn as SignOptions['expiresIn'] },
  );
  return { token, usuario: apresentarUsuario(usuario) };
}
