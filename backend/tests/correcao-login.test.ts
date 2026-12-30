import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { criarApp } from '../src/app.js';
import { criarAdminEtoken, criarBancoFake } from './helpers/bancoFake.js';

describe('Correcao: limite de tentativas de login', () => {
  it('depois do limite de falhas, login recebe 429 mesmo com a senha certa', async () => {
    const banco = criarBancoFake();
    await criarAdminEtoken(banco);
    const app = criarApp({
      db: banco, jwtSecret: 'segredo-de-teste', loginLimite: { maxFalhas: 3, janelaMs: 60000 },
    });
    for (let i = 0; i < 3; i += 1) {
      const errada = await request(app).post('/auth/login')
        .send({ email: 'admin@teste.local', senha: 'senha-errada' });
      expect(errada.status).toBe(401);
    }
    const bloqueada = await request(app).post('/auth/login')
      .send({ email: 'admin@teste.local', senha: 'senha123' });
    expect(bloqueada.status).toBe(429);
    expect(bloqueada.body.erro.codigo).toBe('MUITAS_TENTATIVAS');
  });

  it('e-mail inexistente e senha errada respondem igual', async () => {
    const banco = criarBancoFake();
    await criarAdminEtoken(banco);
    const app = criarApp({ db: banco, jwtSecret: 'segredo-de-teste' });
    const inexistente = await request(app).post('/auth/login')
      .send({ email: 'ninguem@teste.local', senha: 'senha123' });
    const errada = await request(app).post('/auth/login')
      .send({ email: 'admin@teste.local', senha: 'senha-errada' });
    expect(inexistente.status).toBe(401);
    expect(errada.status).toBe(401);
    expect(inexistente.body).toEqual(errada.body);
  });

  it('login certo antes do limite continua funcionando', async () => {
    const banco = criarBancoFake();
    await criarAdminEtoken(banco);
    const app = criarApp({ db: banco, jwtSecret: 'segredo-de-teste' });
    const resposta = await request(app).post('/auth/login')
      .send({ email: 'admin@teste.local', senha: 'senha123' });
    expect(resposta.status).toBe(200);
    expect(resposta.body.token).toBeTruthy();
  });
});
