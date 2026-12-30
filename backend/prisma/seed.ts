import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const unidades = [
  { codigo: 'SHOPPING', nome: 'Shopping' },
  { codigo: 'RUA_15', nome: 'Rua 15' },
  { codigo: 'AVENIDA', nome: 'Avenida' },
  { codigo: 'OFICINA', nome: 'Oficina' },
];

async function main() {
  for (const unidade of unidades) {
    await prisma.unidade.upsert({
      where: { codigo: unidade.codigo },
      update: { nome: unidade.nome, ativo: true },
      create: unidade,
    });
  }

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const senha = process.env.ADMIN_SENHA;
  if (senha && (senha.length < 10 || senha.includes('troque'))) {
    throw new Error('ADMIN_SENHA fraca ou de exemplo: use pelo menos 10 caracteres proprios.');
  }
  if (!email || !senha) {
    console.log('Unidades criadas. ADMIN_EMAIL/ADMIN_SENHA ausentes: administrador nao criado.');
    return;
  }

  const codigoUnidade = process.env.ADMIN_UNIDADE_CODIGO?.trim().toUpperCase() || 'SHOPPING';
  const unidade = await prisma.unidade.findUnique({ where: { codigo: codigoUnidade } });
  if (!unidade) throw new Error(`Unidade do administrador nao encontrada: ${codigoUnidade}`);

  const existente = await prisma.usuario.findUnique({ where: { email } });
  if (existente) {
    console.log('Unidades prontas. Administrador ja existe; senha nao foi alterada.');
    return;
  }

  await prisma.usuario.create({
    data: {
      nome: process.env.ADMIN_NOME?.trim() || 'Administrador',
      email,
      senhaHash: await bcrypt.hash(senha, 12),
      perfil: 'ADMIN',
      unidadeId: unidade.id,
      ativo: true,
    },
  });
  console.log('Unidades e primeiro administrador criados.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
