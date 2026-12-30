type Database = {
  unidade: {
    findMany: (args: unknown) => Promise<Array<{ id: string; nome: string; codigo: string; ativo: boolean }>>;
  };
};

export async function listarUnidades(db: Database) {
  return db.unidade.findMany({
    where: { ativo: true },
    select: { id: true, nome: true, codigo: true, ativo: true },
    orderBy: { nome: 'asc' },
  });
}
