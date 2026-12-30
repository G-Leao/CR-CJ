import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { criarApp } from '../src/app.js';
import {
  criarAdminEtoken,
  criarBancoFake,
  criarCartaoComServico,
  oficina,
  prepararEnvio,
  shopping,
} from './helpers/bancoFake.js';

describe('Fase 8: ocorrencias', () => {
  let app: ReturnType<typeof criarApp>;
  let banco: any;
  let auth: any;

  beforeEach(async () => {
    banco = criarBancoFake();
    app = criarApp({ db: banco, jwtSecret: 'segredo-de-teste', jwtExpiresIn: '1h' });
    ({ auth } = await criarAdminEtoken(banco));
  });

  function registrar(cartaoId: string, tipo = 'NAO_LOCALIZADO', descricao = 'Procurado na gaveta e nao encontrado') {
    return request(app).post('/ocorrencias').set(auth).send({ cartaoId, tipo, descricao });
  }

  it('exige login para registrar, listar e resolver', async () => {
    const cartao = await criarCartaoComServico(request, app, auth, '100');
    expect((await request(app).post('/ocorrencias').send({ cartaoId: cartao.id, tipo: 'OUTRA', descricao: 'Teste' })).status).toBe(401);
    expect((await request(app).get('/ocorrencias')).status).toBe(401);
    const criada = await registrar(cartao.id);
    expect((await request(app).post(`/ocorrencias/${criada.body.ocorrencia.id}/resolver`).send({})).status).toBe(401);
  });

  it('nao localizado nao muda status nem localizacao do cartao', async () => {
    const cartao = await criarCartaoComServico(request, app, auth, '200');
    await prepararEnvio(request, app, auth, cartao.id);
    await request(app).post('/envios/lote').set(auth).send({ cartaoIds: [cartao.id], destinoId: oficina.id });

    const resposta = await registrar(cartao.id);
    expect(resposta.status).toBe(201);
    expect(resposta.body.ocorrencia.tipo).toBe('NAO_LOCALIZADO');
    expect(resposta.body.ocorrencia.status).toBe('ABERTA');
    expect(resposta.body.ocorrencia.registradaPor.nome).toBe('Gustavo Admin');

    const detalhe = await request(app).get(`/cartoes/${cartao.id}`).set(auth);
    expect(detalhe.body.cartao.statusAtual).toBe('EM_TRANSITO');
    expect(detalhe.body.cartao.localizacaoAtual.id).toBe(shopping.id);
  });

  it('bloqueia segunda ocorrencia aberta igual e libera depois de resolver', async () => {
    const cartao = await criarCartaoComServico(request, app, auth, '300');
    const primeira = await registrar(cartao.id);
    expect(primeira.status).toBe(201);

    const duplicada = await registrar(cartao.id);
    expect(duplicada.status).toBe(409);
    expect(duplicada.body.erro.codigo).toBe('OCORRENCIA_ABERTA_EXISTENTE');

    const outraTipo = await registrar(cartao.id, 'DANIFICADO', 'Cartao chegou riscado');
    expect(outraTipo.status).toBe(201);

    await request(app).post(`/ocorrencias/${primeira.body.ocorrencia.id}/resolver`).set(auth).send({});
    const nova = await registrar(cartao.id, 'NAO_LOCALIZADO', 'Sumiu de novo na conferencia');
    expect(nova.status).toBe(201);
  });

  it('resolver registra quem resolveu e bloqueia resolver de novo', async () => {
    const cartao = await criarCartaoComServico(request, app, auth, '400');
    const criada = await registrar(cartao.id, 'DIVERGENCIA', 'Chegou em unidade diferente');
    const resolvida = await request(app)
      .post(`/ocorrencias/${criada.body.ocorrencia.id}/resolver`)
      .set(auth)
      .send({});
    expect(resolvida.status).toBe(200);
    expect(resolvida.body.ocorrencia.status).toBe('RESOLVIDA');
    expect(resolvida.body.ocorrencia.resolvidaPor.nome).toBe('Gustavo Admin');
    expect(resolvida.body.ocorrencia.resolvidoEm).toBeTruthy();

    const deNovo = await request(app)
      .post(`/ocorrencias/${criada.body.ocorrencia.id}/resolver`)
      .set(auth)
      .send({});
    expect(deNovo.status).toBe(409);
    expect(deNovo.body.erro.codigo).toBe('OCORRENCIA_JA_RESOLVIDA');
  });

  it('lista com filtros de status, tipo e busca', async () => {
    const cj = await criarCartaoComServico(request, app, auth, '500', 'CJ');
    const cr = await criarCartaoComServico(request, app, auth, '600', 'CR');
    await registrar(cj.id);
    const doCr = await registrar(cr.id, 'DANIFICADO', 'Vidro trincado');
    await request(app).post(`/ocorrencias/${doCr.body.ocorrencia.id}/resolver`).set(auth).send({});

    let resposta = await request(app).get('/ocorrencias?status=ABERTA').set(auth);
    expect(resposta.body.ocorrencias).toHaveLength(1);
    expect(resposta.body.ocorrencias[0].cartao.numero).toBe('500');

    resposta = await request(app).get('/ocorrencias?tipo=DANIFICADO').set(auth);
    expect(resposta.body.ocorrencias).toHaveLength(1);
    expect(resposta.body.ocorrencias[0].cartao.tipo).toBe('CR');

    resposta = await request(app).get('/ocorrencias?busca=600').set(auth);
    expect(resposta.body.ocorrencias).toHaveLength(1);
  });

  it('valida cartao inexistente e descricao curta', async () => {
    const semCartao = await registrar('99999999-9999-4999-8999-999999999999');
    expect(semCartao.status).toBe(404);
    const cartao = await criarCartaoComServico(request, app, auth, '700');
    const curta = await registrar(cartao.id, 'OUTRA', 'oi');
    expect(curta.status).toBe(400);
  });
});
