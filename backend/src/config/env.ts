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
obrigatoria('DATABASE_URL');
const port = Number(process.env.PORT || 3333);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT invalida: informe um numero entre 1 e 65535.');
}
const corsOrigin = process.env.CORS_ORIGIN?.trim() || 'http://localhost:5173';
if (process.env.NODE_ENV === 'production' && corsOrigin.includes('localhost')) {
  throw new Error('CORS_ORIGIN em producao nao pode ser localhost: informe o dominio do front-end.');
}

export const env = {
  port,
  corsOrigin,
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
};
