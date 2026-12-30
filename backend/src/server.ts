import { criarApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';

const app = criarApp({
  db: prisma,
  jwtSecret: env.jwtSecret,
  jwtExpiresIn: env.jwtExpiresIn,
  corsOrigin: env.corsOrigin,
});

const server = app.listen(env.port, () => {
  console.log(`API do Sistema de Cartoes ouvindo na porta ${env.port}`);
});

async function encerrar() {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', encerrar);
process.on('SIGTERM', encerrar);
