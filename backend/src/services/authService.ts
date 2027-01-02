import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { registrarEventoSeguranca } from '../utils/auditoria.js';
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

  // Mesma resposta e mesmo custo para e-mail inexistente e senha
  // errada: sem isso, o tempo de resposta revela quais e-mails existem.
  const hashFicticio = '$2b$12$6M24pdfRShADTUfMOrxQpe3m2ZsWy2vEn62DfPyvwQkQgmyeyTVse';
  const senhaConfere = await bcrypt.compare(dados.senha, usuario?.senhaHash || hashFicticio);
  if (!usuario || !senhaConfere) {
    registrarEventoSeguranca('login_falhou', usuario?.id);
    throw new AppError(401, 'CREDENCIAIS_INVALIDAS', 'E-mail ou senha invalidos.');
  }
  if (!usuario.ativo) {
    throw new AppError(403, 'USUARIO_INATIVO', 'Usuario inativo. Procure um administrador.');
  }

  const token = jwt.sign(
    { perfil: usuario.perfil, tv: usuario.tokenVersao ?? 0 },
    jwtSecret,
    { subject: usuario.id, expiresIn: jwtExpiresIn as SignOptions['expiresIn'], algorithm: 'HS256' },
  );
  registrarEventoSeguranca('login_sucesso', usuario.id);
  return { token, usuario: apresentarUsuario(usuario) };
}
