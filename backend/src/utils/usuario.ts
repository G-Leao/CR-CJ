export type UsuarioComUnidade = {
  id: string;
  nome: string;
  email: string;
  perfil: 'ADMIN' | 'USUARIO';
  ativo: boolean;
  tokenVersao?: number;
  unidadeId: string | null;
  criadoEm: Date;
  atualizadoEm: Date;
  unidade: { id: string; nome: string; codigo: string; ativo: boolean } | null;
};

export function apresentarUsuario(usuario: UsuarioComUnidade) {
  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    perfil: usuario.perfil,
    ativo: usuario.ativo,
    unidade: usuario.unidade
      ? { id: usuario.unidade.id, nome: usuario.unidade.nome, codigo: usuario.unidade.codigo }
      : null,
    criadoEm: usuario.criadoEm,
    atualizadoEm: usuario.atualizadoEm,
  };
}
