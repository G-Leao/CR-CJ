import bcrypt from 'bcryptjs';
import { registrarEventoSeguranca } from '../utils/auditoria.js';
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
  registrarEventoSeguranca('usuario_criado', usuario.id);
  return apresentarUsuario(usuario);
}

async function contarAdminsAtivos(db: Database) {
  const admins = await db.usuario.findMany({ where: { perfil: 'ADMIN', ativo: true } });
  return admins.length;
}

export async function atualizarUsuario(db: Database, id: string, dados: {
  nome?: string; email?: string; senha?: string; perfil?: 'ADMIN' | 'USUARIO'; unidadeId?: string | null;
}, solicitanteId?: string) {
  const atual = await db.usuario.findUnique({ where: { id }, include });
  if (!atual) throw naoEncontrado('Usuario');
  // Ninguem se rebaixa, e o ultimo administrador ativo nunca perde o
  // perfil: sem isso o sistema fica sem quem crie e gerencie usuarios.
  if (atual.perfil === 'ADMIN' && dados.perfil === 'USUARIO') {
    if (id === solicitanteId) {
      throw new AppError(409, 'AUTO_REBAIXAMENTO', 'Voce nao pode rebaixar o proprio usuario.');
    }
    if (atual.ativo && (await contarAdminsAtivos(db)) <= 1) {
      throw new AppError(409, 'ULTIMO_ADMIN', 'Este e o ultimo administrador ativo. Promova outro administrador antes de rebaixar este.');
    }
  }
  const email = dados.email?.trim().toLowerCase();
  if (email) await validarEmailDisponivel(db, email, id);
  if (dados.unidadeId !== undefined) await validarUnidade(db, dados.unidadeId);

  const usuario = await db.usuario.update({
    where: { id },
    data: {
      ...(dados.nome !== undefined ? { nome: dados.nome.trim() } : {}),
      ...(email ? { email } : {}),
      // Trocar senha ou perfil revoga as sessoes abertas: token
      // antigo nao pode continuar valendo com o perfil anterior.
      ...(dados.senha || (dados.perfil && dados.perfil !== atual.perfil)
        ? { tokenVersao: (atual.tokenVersao ?? 0) + 1 }
        : {}),
      ...(dados.senha ? { senhaHash: await bcrypt.hash(dados.senha, 12) } : {}),
      ...(dados.perfil ? { perfil: dados.perfil } : {}),
      ...(dados.unidadeId !== undefined ? { unidadeId: dados.unidadeId || null } : {}),
    },
    include,
  });
  registrarEventoSeguranca('usuario_atualizado', usuario.id);
  return apresentarUsuario(usuario);
}

export async function alterarStatusUsuario(db: Database, id: string, ativo: boolean, solicitanteId: string) {
  if (id === solicitanteId && !ativo) {
    throw new AppError(400, 'AUTO_DESATIVACAO', 'Voce nao pode desativar o proprio usuario.');
  }
  const atual = await db.usuario.findUnique({ where: { id }, include });
  if (!atual) throw naoEncontrado('Usuario');
  if (!ativo && atual.perfil === 'ADMIN' && atual.ativo && (await contarAdminsAtivos(db)) <= 1) {
    throw new AppError(409, 'ULTIMO_ADMIN', 'Este e o ultimo administrador ativo. Promova outro administrador antes de desativar este.');
  }
  // Desativar e reativar revogam tokens emitidos antes: sessao de
  // quem foi desligado nao volta a valer numa reativacao futura.
  const usuario = await db.usuario.update({
    where: { id },
    data: { ativo, tokenVersao: (atual.tokenVersao ?? 0) + 1 },
    include,
  });
  registrarEventoSeguranca(ativo ? 'usuario_ativado' : 'usuario_desativado', usuario.id);
  return apresentarUsuario(usuario);
}
