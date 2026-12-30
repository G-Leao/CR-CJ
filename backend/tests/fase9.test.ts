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

describe('Fase 9: dashboard', () => {
  let app: ReturnType<typeof criarApp>;
  let banco: any;
  let auth: any;

  beforeEach(async () => {
    banco = criarBancoFake();
    app = criarApp({ db: banco, jwtSecret: 'segredo-de-teste', jwtExpiresIn: '1h' });
    ({ auth } = await criarAdminEtoken(banco));
  });

  it('exige login', async () => {
    expect((await request(app).get('/dashboard')).status).toBe(401);
  });

  it('dashboard vazio zera os numeros sem quebrar', async () => {
    const resposta = await request(app).get('/dashboard').set(auth);
    expect(resposta.status).toBe(200);
    expect(resposta.body.totais.cartoes).toBe(0);
    expect(resposta.body.porStatus.EM_TRANSITO).toBe(0);
    expect(resposta.body.porTipo).toEqual({ CJ: 0, CR: 0 });
    expect(resposta.body.porUnidade).toHaveLength(4);
    expect(resposta.body.recentes).toEqual([]);
  });

  it('agrega status, tipo, unidade, ocorrencias e movimentacoes', async () => {
    const emTransito = await criarCartaoComServico(request, app, auth, '100', 'CJ');
    await prepararEnvio(request, app, auth, emTransito.id);
    await request(app).post('/envios/lote').set(auth).send({ cartaoIds: [emTransito.id], destinoId: oficina.id });

    const pronto = await criarCartaoComServico(request, app, auth, '200', 'CR', oficina.id);
    await prepararEnvio(request, app, auth, pronto.id);
    await request(app).post('/envios/lote').set(auth).send({ cartaoIds: [pronto.id], destinoId: shopping.id });
    await request(app).post(`/cartoes/${pronto.id}/recebimento`).set(auth).send({});
    await request(app).post(`/cartoes/${pronto.id}/producao`).set(auth).send({ acao: 'INICIAR_PRODUCAO' });
    await request(app).post(`/cartoes/${pronto.id}/producao`).set(auth).send({ acao: 'MARCAR_PRONTO' });

    await criarCartaoComServico(request, app, auth, '300', 'CJ');
    await request(app).post('/ocorrencias').set(auth).send({
      cartaoId: emTransito.id,
      tipo: 'NAO_LOCALIZADO',
      descricao: 'Nao chegou na oficina ainda',
    });

    const resposta = await request(app).get('/dashboard').set(auth);
    expect(resposta.status).toBe(200);
    expect(resposta.body.totais.cartoes).toBe(3);
    expect(resposta.body.totais.emTransito).toBe(1);
    expect(resposta.body.totais.prontos).toBe(1);
    expect(resposta.body.totais.ocorrenciasAbertas).toBe(1);
    expect(resposta.body.totais.naoLocalizadosAbertos).toBe(1);
    expect(resposta.body.porTipo).toEqual({ CJ: 2, CR: 1 });
    expect(resposta.body.porStatus.CADASTRADO).toBe(1);
    expect(resposta.body.totais.movimentacoesHoje).toBeGreaterThanOrEqual(7);
    expect(resposta.body.totais.movimentacoesUltimos7Dias).toBe(resposta.body.totais.movimentacoesHoje);

    const shoppingResumo = resposta.body.porUnidade.find((item: any) => item.unidade.id === shopping.id);
    // Em transito a localizacao conhecida segue na origem, entao o Shopping
    // concentra o cartao em transito, o pronto recebido e o cadastrado.
    expect(shoppingResumo.total).toBe(3);
    expect(shoppingResumo.prontos).toBe(1);

    expect(resposta.body.recentes.length).toBeGreaterThan(0);
    expect(resposta.body.recentes[0].cartao.numero).toBeTruthy();
    expect(resposta.body.recentes[0].usuario.nome).toBe('Gustavo Admin');
  });
});
