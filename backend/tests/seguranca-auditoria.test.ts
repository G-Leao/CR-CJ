import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { criarApp } from '../src/app.js';
import { gerarCsv } from '../src/services/relatorioService.js';
import { criarAdminEtoken, criarBancoFake } from './helpers/bancoFake.js';

const segredo = 'segredo-de-teste';

describe('Auditoria de seguranca', () => {
  it('responde com cabecalhos de seguranca e sem cache', async () => {
    const banco = criarBancoFake();
    const app = criarApp({ db: banco, jwtSecret: segredo });
    const resposta = await request(app).get('/health');
    expect(resposta.headers['x-content-type-options']).toBe('nosniff');
    expect(resposta.headers['x-frame-options']).toBe('DENY');
    expect(resposta.headers['content-security-policy']).toContain("default-src 'none'");
    expect(resposta.headers['cache-control']).toBe('no-store');
    expect(resposta.headers['x-powered-by']).toBeUndefined();
  });

  it('aplica teto geral de requisicoes por IP fora do health', async () => {
    const banco = criarBancoFake();
    const app = criarApp({ db: banco, jwtSecret: segredo, apiLimite: { maxRequisicoes: 2, janelaMs: 60000 } });
    expect((await request(app).get('/unidades')).status).toBe(401);
    expect((await request(app).get('/unidades')).status).toBe(401);
    const bloqueada = await request(app).get('/unidades');
    expect(bloqueada.status).toBe(429);
    expect(bloqueada.headers['retry-after']).toBeTruthy();
    expect((await request(app).get('/health')).status).toBe(200);
  });

  it('recusa token assinado com algoritmo diferente de HS256', async () => {
    const banco = criarBancoFake();
    const { admin } = await criarAdminEtoken(banco);
    const app = criarApp({ db: banco, jwtSecret: segredo });
    const tokenHs384 = jwt.sign({ sub: admin.id }, segredo, { algorithm: 'HS384', expiresIn: '1h' });
    const resposta = await request(app).get('/auth/me').set('Authorization', `Bearer ${tokenHs384}`);
    expect(resposta.status).toBe(401);
  });

  it('recusa senha gigante no login antes de comparar o hash', async () => {
    const banco = criarBancoFake();
    await criarAdminEtoken(banco);
    const app = criarApp({ db: banco, jwtSecret: segredo });
    const resposta = await request(app).post('/auth/login')
      .send({ email: 'admin@teste.local', senha: 'a'.repeat(5000) });
    expect(resposta.status).toBe(400);
  });

  it('mudar perfil e desativar revogam o token aberto do usuario', async () => {
    const banco = criarBancoFake();
    const { auth } = await criarAdminEtoken(banco);
    const app = criarApp({ db: banco, jwtSecret: segredo });
    const criado = await request(app).post('/usuarios').set(auth)
      .send({ nome: 'Pessoa Teste', email: 'pessoa@teste.local', senha: 'senha12345', perfil: 'USUARIO' });
    expect(criado.status).toBe(201);
    const login = await request(app).post('/auth/login')
      .send({ email: 'pessoa@teste.local', senha: 'senha12345' });
    const authPessoa = { Authorization: `Bearer ${login.body.token}` };
    expect((await request(app).get('/auth/me').set(authPessoa)).status).toBe(200);

    await request(app).patch(`/usuarios/${criado.body.usuario.id}`).set(auth).send({ perfil: 'ADMIN' });
    expect((await request(app).get('/auth/me').set(authPessoa)).status).toBe(401);

    const novoLogin = await request(app).post('/auth/login')
      .send({ email: 'pessoa@teste.local', senha: 'senha12345' });
    const authNovo = { Authorization: `Bearer ${novoLogin.body.token}` };
    await request(app).patch(`/usuarios/${criado.body.usuario.id}/status`).set(auth).send({ ativo: false });
    await request(app).patch(`/usuarios/${criado.body.usuario.id}/status`).set(auth).send({ ativo: true });
    expect((await request(app).get('/auth/me').set(authNovo)).status).toBe(401);
  });

  it('usuario comum nao cria administrador nem acessa a gestao', async () => {
    const banco = criarBancoFake();
    const { auth } = await criarAdminEtoken(banco);
    const app = criarApp({ db: banco, jwtSecret: segredo });
    await request(app).post('/usuarios').set(auth)
      .send({ nome: 'Pessoa Comum', email: 'comum@teste.local', senha: 'senha12345', perfil: 'USUARIO' });
    const login = await request(app).post('/auth/login')
      .send({ email: 'comum@teste.local', senha: 'senha12345' });
    const authComum = { Authorization: `Bearer ${login.body.token}` };
    const tentativa = await request(app).post('/usuarios').set(authComum)
      .send({ nome: 'Invasor', email: 'invasor@teste.local', senha: 'senha12345', perfil: 'ADMIN' });
    expect(tentativa.status).toBe(403);
    expect((await request(app).get('/usuarios').set(authComum)).status).toBe(403);
  });

  it('periodo invertido e recusado em relatorios e historico', async () => {
    const banco = criarBancoFake();
    const { auth } = await criarAdminEtoken(banco);
    const app = criarApp({ db: banco, jwtSecret: segredo });
    const periodo = 'de=2027-02-01&ate=2027-01-01';
    expect((await request(app).get(`/relatorios/resumo?${periodo}`).set(auth)).status).toBe(400);
    expect((await request(app).get(`/historico?${periodo}`).set(auth)).status).toBe(400);
  });

  it('csv neutraliza formula mesmo com espaco inicial', () => {
    const csv = gerarCsv([{ observacao: ' =1+1' }], ['observacao']);
    expect(csv).toContain("' =1+1");
  });
});
