import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { criarApp } from '../src/app.js';
import { criarAdminEtoken, criarBancoFake } from './helpers/bancoFake.js';

// Fase 11 e revisao mobile no front-end. No back-end, ela fecha com a
// regressao de que toda rota operacional das 11 fases segue protegida
// por login e de que a saude da API continua publica.
describe('Fase 11: regressao das rotas das 11 fases', () => {
  let app: ReturnType<typeof criarApp>;
  let banco: any;
  let auth: any;

  beforeEach(async () => {
    banco = criarBancoFake();
    app = criarApp({ db: banco, jwtSecret: 'segredo-de-teste', jwtExpiresIn: '1h' });
    ({ auth } = await criarAdminEtoken(banco));
  });

  it('saude publica e rotas operacionais protegidas', async () => {
    expect((await request(app).get('/health')).status).toBe(200);
    const protegidas = [
      '/unidades',
      '/cartoes',
      '/recebimentos/pendentes',
      '/producao/filas',
      '/historico',
      '/ocorrencias',
      '/dashboard',
      '/relatorios/resumo',
      '/relatorios/movimentacoes',
      '/relatorios/cartoes',
      '/relatorios/ocorrencias',
      '/usuarios',
    ];
    for (const rota of protegidas) {
      expect((await request(app).get(rota)).status, rota).toBe(401);
      expect((await request(app).get(rota).set(auth)).status, rota).toBe(200);
    }
  });

  it('movimentacao e ocorrencia nao expoem edicao nem exclusao', async () => {
    const id = '99999999-9999-4999-8999-999999999999';
    expect((await request(app).patch(`/cartoes/${id}/movimentacoes`).set(auth).send({})).status).toBe(404);
    expect((await request(app).delete(`/cartoes/${id}/movimentacoes`).set(auth)).status).toBe(404);
    expect((await request(app).patch(`/ocorrencias/${id}`).set(auth).send({})).status).toBe(404);
    expect((await request(app).delete(`/ocorrencias/${id}`).set(auth)).status).toBe(404);
  });
});
