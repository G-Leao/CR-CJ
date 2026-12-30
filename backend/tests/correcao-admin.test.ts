import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { criarApp } from '../src/app.js';
import { criarAdminEtoken, criarBancoFake } from './helpers/bancoFake.js';

describe('Correcao: ultimo administrador', () => {
  it('admin nao consegue rebaixar o proprio usuario', async () => {
    const banco = criarBancoFake();
    const { admin, auth } = await criarAdminEtoken(banco);
    const app = criarApp({ db: banco, jwtSecret: 'segredo-de-teste' });
    const resposta = await request(app).patch(`/usuarios/${admin.id}`).set(auth).send({ perfil: 'USUARIO' });
    expect(resposta.status).toBe(409);
    expect(resposta.body.erro.codigo).toBe('AUTO_REBAIXAMENTO');
    const lista = await request(app).get('/usuarios').set(auth);
    expect(lista.body.usuarios[0].perfil).toBe('ADMIN');
  });

  it('rebaixar outro admin funciona quando resta administrador ativo', async () => {
    const banco = criarBancoFake();
    const { auth } = await criarAdminEtoken(banco);
    const app = criarApp({ db: banco, jwtSecret: 'segredo-de-teste' });
    const criado = await request(app).post('/usuarios').set(auth)
      .send({ nome: 'Segunda Admin', email: 'segunda@teste.local', senha: 'senha12345', perfil: 'ADMIN' });
    expect(criado.status).toBe(201);
    const resposta = await request(app).patch(`/usuarios/${criado.body.usuario.id}`).set(auth).send({ perfil: 'USUARIO' });
    expect(resposta.status).toBe(200);
    expect(resposta.body.usuario.perfil).toBe('USUARIO');
  });

  it('desativar o ultimo administrador ativo e bloqueado', async () => {
    const banco = criarBancoFake();
    const { admin, auth } = await criarAdminEtoken(banco);
    const app = criarApp({ db: banco, jwtSecret: 'segredo-de-teste' });
    // Outro admin inativo nao conta como reserva: o ativo continua sendo o ultimo.
    const criado = await request(app).post('/usuarios').set(auth)
      .send({ nome: 'Admin Reserva', email: 'reserva@teste.local', senha: 'senha12345', perfil: 'ADMIN' });
    await request(app).patch(`/usuarios/${criado.body.usuario.id}/status`).set(auth).send({ ativo: false });
    const resposta = await request(app).patch(`/usuarios/${admin.id}/status`).set(auth).send({ ativo: false });
    expect(resposta.status).toBe(400);
    expect(resposta.body.erro.codigo).toBe('AUTO_DESATIVACAO');
  });
});
