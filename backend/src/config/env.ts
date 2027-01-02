import 'dotenv/config';

function obrigatoria(nome: string): string {
  const valor = process.env[nome]?.trim();
  if (!valor) throw new Error(`Variavel de ambiente obrigatoria ausente: ${nome}`);
  return valor;
}

const jwtSecret = obrigatoria('JWT_SECRET');
if (jwtSecret.length < 32 || jwtSecret.includes('troque')) {
  throw new Error('JWT_SECRET fraco: use pelo menos 32 caracteres aleatorios, fora do valor de exemplo.');
}
const databaseUrl = obrigatoria('DATABASE_URL');
if (process.env.NODE_ENV === 'production' && /sslmode=disable/i.test(databaseUrl)) {
  throw new Error('DATABASE_URL em producao nao pode desativar TLS (sslmode=disable).');
}
const port = Number(process.env.PORT || 3333);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT invalida: informe um numero entre 1 e 65535.');
}
const corsOrigin = process.env.CORS_ORIGIN?.trim() || 'http://localhost:5173';
if (process.env.NODE_ENV === 'production') {
  let origemValida = false;
  try {
    const url = new URL(corsOrigin);
    origemValida = url.protocol === 'https:' && url.pathname === '/' && !url.search && !url.hash;
  } catch {
    origemValida = false;
  }
  if (!origemValida || corsOrigin.includes('localhost')) {
    throw new Error('CORS_ORIGIN em producao deve ser a origem HTTPS exata do front-end, sem caminho.');
  }
}
const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '8h';
const duracao = /^(\d+)([smhd])$/.exec(jwtExpiresIn);
const segundosPorUnidade: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };
if (!duracao || Number(duracao[1]) * segundosPorUnidade[duracao[2]] > 24 * 3600) {
  throw new Error('JWT_EXPIRES_IN invalido: use ate 24h, por exemplo 8h.');
}

export const env = {
  port,
  corsOrigin,
  jwtSecret,
  jwtExpiresIn,
};
