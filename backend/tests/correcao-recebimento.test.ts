import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { criarApp } from '../src/app.js';
import {
  avenida, criarAdminEtoken, criarBancoFake, criarCartaoComServico, oficina, prepararEnvio,
} from './helpers/bancoFake.js';

describe('Correcao: recebimento divergente', () => {
  it('rota generica de movimentacoes nao confirma recebimento em unidade diferente', async () => {
    const banco = criarBancoFake();
    const { auth } = await criarAdminEtoken(banco);
    const app = criarApp({ db: banco, jwtSecret: 'segredo-de-teste' });
    const cartao = await criarCartaoComServico(request, app, auth, '700');
    await prepararEnvio(request, app, auth, cartao.id);
    const envio = await request(app).post(`/cartoes/${cartao.id}/movimentacoes`).set(auth)
      .send({ statusNovo: 'EM_TRANSITO', destinoId: oficina.id });
    expect(envio.status).toBe(201);

    const divergente = await request(app).post(`/cartoes/${cartao.id}/movimentacoes`).set(auth)
      .send({ statusNovo: 'RECEBIDO', destinoId: avenida.id });
    expect(divergente.status).toBe(409);
    expect(divergente.body.erro.codigo).toBe('RECEBIMENTO_DIVERGENTE');

    const detalhe = await request(app).get(`/cartoes/${cartao.id}`).set(auth);
    expect(detalhe.body.cartao.statusAtual).toBe('EM_TRANSITO');

    const certo = await request(app).post(`/cartoes/${cartao.id}/movimentacoes`).set(auth)
      .send({ statusNovo: 'RECEBIDO', destinoId: oficina.id });
    expect(certo.status).toBe(201);
    expect(certo.body.cartao.statusAtual).toBe('RECEBIDO');
    expect(certo.body.cartao.localizacaoAtual.id).toBe(oficina.id);
  });
});
