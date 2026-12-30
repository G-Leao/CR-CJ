import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { criarApp } from '../src/app.js';
import {
  criarAdminEtoken,
  criarBancoFake,
  criarCartaoComServico,
  oficina,
  prepararEnvio,
} from './helpers/bancoFake.js';

describe('Fase 10: relatorios', () => {
  let app: ReturnType<typeof criarApp>;
  let banco: any;
  let auth: any;

  beforeEach(async () => {
    banco = criarBancoFake();
    app = criarApp({ db: banco, jwtSecret: 'segredo-de-teste', jwtExpiresIn: '1h' });
    ({ auth } = await criarAdminEtoken(banco));
  });

  async function fluxoCompleto(numero: string) {
    const cartao = await criarCartaoComServico(request, app, auth, numero);
    await prepararEnvio(request, app, auth, cartao.id);
    await request(app).post('/envios/lote').set(auth).send({
      cartaoIds: [cartao.id],
      destinoId: oficina.id,
      observacao: 'Lote da manha; conferir na chegada',
    });
    await request(app).post(`/cartoes/${cartao.id}/recebimento`).set(auth).send({});
    await request(app).post(`/cartoes/${cartao.id}/producao`).set(auth).send({ acao: 'INICIAR_PRODUCAO' });
    await request(app).post(`/cartoes/${cartao.id}/producao`).set(auth).send({ acao: 'MARCAR_PRONTO' });
    await request(app).post(`/cartoes/${cartao.id}/producao`).set(auth).send({ acao: 'ENTREGAR' });
    return cartao;
  }

  it('exige login nos relatorios', async () => {
    expect((await request(app).get('/relatorios/resumo')).status).toBe(401);
    expect((await request(app).get('/relatorios/movimentacoes')).status).toBe(401);
    expect((await request(app).get('/relatorios/cartoes')).status).toBe(401);
    expect((await request(app).get('/relatorios/ocorrencias')).status).toBe(401);
  });

  it('resumo do periodo conta envios, recebimentos, entregas e fluxo', async () => {
    await fluxoCompleto('100');
    await fluxoCompleto('200');
    const resposta = await request(app).get('/relatorios/resumo').set(auth);
    expect(resposta.status).toBe(200);
    expect(resposta.body.envios).toBe(2);
    expect(resposta.body.recebimentos).toBe(2);
    expect(resposta.body.entregas).toBe(2);
    expect(resposta.body.totalMovimentacoes).toBe(12);
    expect(resposta.body.fluxoEntreUnidades).toContainEqual({ rota: 'Shopping para Oficina', total: 2 });
    expect(resposta.body.transitosConcluidos).toBe(2);
    expect(resposta.body.tempoMedioTransitoHoras).not.toBeNull();
  });

  it('periodo fora dos registros zera o resumo', async () => {
    await fluxoCompleto('300');
    const amanha = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const resposta = await request(app)
      .get(`/relatorios/resumo?de=${encodeURIComponent(amanha)}`)
      .set(auth);
    expect(resposta.body.totalMovimentacoes).toBe(0);
    expect(resposta.body.tempoMedioTransitoHoras).toBeNull();
  });

  it('exporta movimentacoes em CSV com escape de ponto e virgula', async () => {
    await fluxoCompleto('400');
    const resposta = await request(app).get('/relatorios/movimentacoes?formato=csv').set(auth);
    expect(resposta.status).toBe(200);
    expect(resposta.headers['content-type']).toContain('text/csv');
    expect(resposta.headers['content-disposition']).toContain('relatorio-movimentacoes.csv');
    expect(resposta.text).toContain('dataHora;cartao;acao');
    expect(resposta.text).toContain('CJ 400');
    expect(resposta.text).toContain('"Lote da manha; conferir na chegada"');
  });

  it('relatorio de cartoes separa status e localizacao', async () => {
    const cartao = await criarCartaoComServico(request, app, auth, '500', 'CR');
    await prepararEnvio(request, app, auth, cartao.id);
    await request(app).post('/envios/lote').set(auth).send({ cartaoIds: [cartao.id], destinoId: oficina.id });

    const json = await request(app).get('/relatorios/cartoes').set(auth);
    expect(json.body.total).toBe(1);
    expect(json.body.itens[0]).toMatchObject({
      cartao: 'CR 500',
      status: 'EM_TRANSITO',
      localizacao: 'Shopping',
    });

    const csv = await request(app).get('/relatorios/cartoes?formato=csv').set(auth);
    expect(csv.text).toContain('CR 500');
    expect(csv.text).toContain('EM_TRANSITO');
  });

  it('relatorio de ocorrencias traz situacao e responsaveis', async () => {
    const cartao = await criarCartaoComServico(request, app, auth, '600');
    const criada = await request(app).post('/ocorrencias').set(auth).send({
      cartaoId: cartao.id,
      tipo: 'NAO_LOCALIZADO',
      descricao: 'Nao encontrado na conferencia',
    });
    await request(app).post(`/ocorrencias/${criada.body.ocorrencia.id}/resolver`).set(auth).send({});

    const resposta = await request(app).get('/relatorios/ocorrencias').set(auth);
    expect(resposta.body.total).toBe(1);
    expect(resposta.body.itens[0]).toMatchObject({
      cartao: 'CJ 600',
      tipo: 'NAO_LOCALIZADO',
      situacao: 'RESOLVIDA',
      registradaPor: 'Gustavo Admin',
      resolvidaPor: 'Gustavo Admin',
    });
  });
});
