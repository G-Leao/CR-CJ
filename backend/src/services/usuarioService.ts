import bcrypt from 'bcryptjs';
import { AppError, naoEncontrado } from '../utils/errors.js';
import { apresentarUsuario, type UsuarioComUnidade } from '../utils/usuario.js';

type UsuarioBanco = UsuarioComUnidade & { senhaHash: string };
type Database = {
  usuario: {
    findUnique: (args: unknown) => Promise<UsuarioBanco | null>;
    findMany: (args: unknown) => Promise<UsuarioBanco[]>;
    create: (args: unknown) => Promise<UsuarioBanco>;
    update: (args: unknown) => Promise<UsuarioBanco>;
  };
  unidade: {
    findUnique: (args: unknown) => Promise<{ id: string; ativo: boolean } | null>;
  };
};

const include = { unidade: true };

async function validarUnidade(db: Database, unidadeId?: string | null) {
  if (!unidadeId) return;
  const unidade = await db.unidade.findUnique({ where: { id: unidadeId } });
  if (!unidade || !unidade.ativo) throw new AppError(400, 'UNIDADE_INVALIDA', 'Unidade nao encontrada ou inativa.');
}

async function validarEmailDisponivel(db: Database, email: string, ignorarId?: string) {
  const existente = await db.usuario.findUnique({ where: { email }, include });
  if (existente && existente.id !== ignorarId) {
    throw new AppError(409, 'EMAIL_DUPLICADO', 'Ja existe um usuario com este e-mail.');
  }
}

export async function listarUsuarios(db: Database) {
  const usuarios = await db.usuario.findMany({ include, orderBy: [{ ativo: 'desc' }, { nome: 'asc' }] });
  return usuarios.map(apresentarUsuario);
}

export async function buscarUsuario(db: Database, id: string) {
  const usuario = await db.usuario.findUnique({ where: { id }, include });
  if (!usuario) throw naoEncontrado('Usuario');
  return apresentarUsuario(usuario);
}

export async function criarUsuario(db: Database, dados: {
  nome: string; email: string; senha: string; perfil: 'ADMIN' | 'USUARIO'; unidadeId?: string | null;
}) {
  const email = dados.email.trim().toLowerCase();
  await validarEmailDisponivel(db, email);
  await validarUnidade(db, dados.unidadeId);
  const usuario = await db.usuario.create({
    data: {
      nome: dados.nome.trim(),
      email,
      senhaHash: await bcrypt.hash(dados.senha, 12),
      perfil: dados.perfil,
      unidadeId: dados.unidadeId || null,
    },
    include,
  });
  return apresentarUsuario(usuario);
}

export async function atualizarUsuario(db: Database, id: string, dados: {
  nome?: string; email?: string; senha?: string; perfil?: 'ADMIN' | 'USUARIO'; unidadeId?: string | null;
}) {
  const atual = await db.usuario.findUnique({ where: { id }, include });
  if (!atual) throw naoEncontrado('Usuario');
  const email = dados.email?.trim().toLowerCase();
  if (email) await validarEmailDisponivel(db, email, id);
  if (dados.unidadeId !== undefined) await validarUnidade(db, dados.unidadeId);

  const usuario = await db.usuario.update({
    where: { id },
    data: {
      ...(dados.nome !== undefined ? { nome: dados.nome.trim() } : {}),
      ...(email ? { email } : {}),
      ...(dados.senha ? { senhaHash: await bcrypt.hash(dados.senha, 12) } : {}),
      ...(dados.perfil ? { perfil: dados.perfil } : {}),
      ...(dados.unidadeId !== undefined ? { unidadeId: dados.unidadeId || null } : {}),
    },
    include,
  });
  return apresentarUsuario(usuario);
}

export async function alterarStatusUsuario(db: Database, id: string, ativo: boolean, solicitanteId: string) {
  if (id === solicitanteId && !ativo) {
    throw new AppError(400, 'AUTO_DESATIVACAO', 'Voce nao pode desativar o proprio usuario.');
  }
  const atual = await db.usuario.findUnique({ where: { id }, include });
  if (!atual) throw naoEncontrado('Usuario');
  const usuario = await db.usuario.update({ where: { id }, data: { ativo }, include });
  return apresentarUsuario(usuario);
}
