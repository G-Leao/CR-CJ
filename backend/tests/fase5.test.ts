import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { criarApp } from '../src/app.js';
import {
  avenida,
  criarAdminEtoken,
  criarBancoFake,
  criarCartaoComServico,
  oficina,
  prepararEnvio,
  shopping,
} from './helpers/bancoFake.js';

describe('Fase 5: confirmacao de recebimento', () => {
  let app: ReturnType<typeof criarApp>;
  let banco: any;
  let auth: any;

  beforeEach(async () => {
    banco = criarBancoFake();
    app = criarApp({ db: banco, jwtSecret: 'segredo-de-teste', jwtExpiresIn: '1h' });
    ({ auth } = await criarAdminEtoken(banco));
  });

  async function enviar(numero: string, destinoId = oficina.id) {
    const cartao = await criarCartaoComServico(request, app, auth, numero);
    await prepararEnvio(request, app, auth, cartao.id);
    const envio = await request(app)
      .post('/envios/lote')
      .set(auth)
      .send({ cartaoIds: [cartao.id], destinoId });
    expect(envio.status).toBe(201);
    return cartao;
  }

  it('exige login na fila e na confirmacao', async () => {
    expect((await request(app).get('/recebimentos/pendentes')).status).toBe(401);
    const cartao = await enviar('100');
    const resposta = await request(app).post(`/cartoes/${cartao.id}/recebimento`).send({});
    expect(resposta.status).toBe(401);
  });

  it('lista pendentes com destino esperado e filtra por destino', async () => {
    await enviar('200', oficina.id);
    await enviar('300', avenida.id);

    const todos = await request(app).get('/recebimentos/pendentes').set(auth);
    expect(todos.status).toBe(200);
    expect(todos.body.pendentes).toHaveLength(2);
    const paraOficina = todos.body.pendentes.find(
      (item: any) => item.cartao.numero === '200',
    );
    expect(paraOficina.destinoEsperado.id).toBe(oficina.id);
    expect(paraOficina.envio.origem.id).toBe(shopping.id);
    expect(paraOficina.envio.acao).toBe('ENVIAR');

    const filtrado = await request(app)
      .get(`/recebimentos/pendentes?destinoId=${avenida.id}`)
      .set(auth);
    expect(filtrado.body.pendentes.map((item: any) => item.cartao.numero)).toEqual(['300']);
  });

  it('confirma o recebimento e muda a localizacao para o destino', async () => {
    const cartao = await enviar('400');
    const resposta = await request(app)
      .post(`/cartoes/${cartao.id}/recebimento`)
      .set(auth)
      .send({ observacao: 'Chegou no malote' });

    expect(resposta.status).toBe(201);
    expect(resposta.body.cartao.statusAtual).toBe('RECEBIDO');
    expect(resposta.body.cartao.localizacaoAtual.id).toBe(oficina.id);
    expect(resposta.body.movimentacao.acao).toBe('RECEBER');
    expect(resposta.body.movimentacao.statusAnterior).toBe('EM_TRANSITO');
    expect(resposta.body.movimentacao.statusNovo).toBe('RECEBIDO');
    expect(resposta.body.movimentacao.origem.id).toBe(shopping.id);
    expect(resposta.body.movimentacao.destino.id).toBe(oficina.id);
    expect(resposta.body.movimentacao.observacao).toBe('Chegou no malote');

    const pendentes = await request(app).get('/recebimentos/pendentes').set(auth);
    expect(pendentes.body.pendentes).toHaveLength(0);
  });

  it('bloqueia confirmar cartao que nao esta em transito', async () => {
    const cartao = await criarCartaoComServico(request, app, auth, '500');
    const resposta = await request(app)
      .post(`/cartoes/${cartao.id}/recebimento`)
      .set(auth)
      .send({});
    expect(resposta.status).toBe(409);
    expect(resposta.body.erro.codigo).toBe('CARTAO_NAO_ESTA_EM_TRANSITO');
  });

  it('chegada em unidade diferente do destino e divergencia, sem confirmar', async () => {
    const cartao = await enviar('600', oficina.id);
    const resposta = await request(app)
      .post(`/cartoes/${cartao.id}/recebimento`)
      .set(auth)
      .send({ unidadeId: avenida.id });

    expect(resposta.status).toBe(409);
    expect(resposta.body.erro.codigo).toBe('RECEBIMENTO_DIVERGENTE');
    const detalhe = await request(app).get(`/cartoes/${cartao.id}`).set(auth);
    expect(detalhe.body.cartao.statusAtual).toBe('EM_TRANSITO');
    expect(detalhe.body.cartao.localizacaoAtual.id).toBe(shopping.id);
  });
});
