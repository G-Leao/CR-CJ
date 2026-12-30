export class AppError extends Error {
  constructor(
    public status: number,
    public codigo: string,
    mensagem: string,
    public detalhes?: unknown,
  ) {
    super(mensagem);
  }
}

export const naoAutorizado = () => new AppError(401, 'NAO_AUTORIZADO', 'Autenticacao necessaria ou sessao invalida.');
export const proibido = () => new AppError(403, 'ACESSO_NEGADO', 'Voce nao tem permissao para esta acao.');
export const naoEncontrado = (recurso = 'Recurso') => new AppError(404, 'NAO_ENCONTRADO', `${recurso} nao encontrado.`);
