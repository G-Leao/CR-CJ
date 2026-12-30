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

describe('Fase 6: producao, pronto e entrega', () => {
  let app: ReturnType<typeof criarApp>;
  let banco: any;
  let auth: any;

  beforeEach(async () => {
    banco = criarBancoFake();
    app = criarApp({ db: banco, jwtSecret: 'segredo-de-teste', jwtExpiresIn: '1h' });
    ({ auth } = await criarAdminEtoken(banco));
  });

  async function ateRecebido(numero: string) {
    const cartao = await criarCartaoComServico(request, app, auth, numero);
    await prepararEnvio(request, app, auth, cartao.id);
    await request(app)
      .post('/envios/lote')
      .set(auth)
      .send({ cartaoIds: [cartao.id], destinoId: oficina.id });
    await request(app).post(`/cartoes/${cartao.id}/recebimento`).set(auth).send({});
    return cartao;
  }

  function avancar(cartaoId: string, acao: string) {
    return request(app).post(`/cartoes/${cartaoId}/producao`).set(auth).send({ acao });
  }

  it('exige login nas filas e no avanco', async () => {
    expect((await request(app).get('/producao/filas')).status).toBe(401);
    const cartao = await ateRecebido('100');
    const resposta = await request(app)
      .post(`/cartoes/${cartao.id}/producao`)
      .send({ acao: 'INICIAR_PRODUCAO' });
    expect(resposta.status).toBe(401);
  });

  it('fluxo completo: producao coloca servico em andamento e entrega conclui', async () => {
    const cartao = await ateRecebido('200');

    let filas = await request(app).get('/producao/filas').set(auth);
    expect(filas.body.recebidos.map((item: any) => item.numero)).toEqual(['200']);
    expect(filas.body.emProducao).toHaveLength(0);
    expect(filas.body.prontos).toHaveLength(0);

    const producao = await avancar(cartao.id, 'INICIAR_PRODUCAO');
    expect(producao.status).toBe(201);
    expect(producao.body.cartao.statusAtual).toBe('EM_PRODUCAO');
    expect(producao.body.cartao.servicoAtivo.status).toBe('EM_ANDAMENTO');
    expect(producao.body.movimentacao.acao).toBe('INICIAR_PRODUCAO');
    expect(producao.body.cartao.localizacaoAtual.id).toBe(oficina.id);

    filas = await request(app).get('/producao/filas').set(auth);
    expect(filas.body.emProducao.map((item: any) => item.numero)).toEqual(['200']);

    const pronto = await avancar(cartao.id, 'MARCAR_PRONTO');
    expect(pronto.body.cartao.statusAtual).toBe('PRONTO');
    expect(pronto.body.cartao.servicoAtivo.status).toBe('EM_ANDAMENTO');

    const entrega = await avancar(cartao.id, 'ENTREGAR');
    expect(entrega.body.cartao.statusAtual).toBe('ENTREGUE');
    expect(entrega.body.cartao.servicoAtivo).toBeNull();
    const servico = banco.estado.servicos.find((item: any) => item.cartaoId === cartao.id);
    expect(servico.status).toBe('CONCLUIDO');
    expect(servico.concluidoEm).toBeTruthy();

    filas = await request(app).get('/producao/filas').set(auth);
    expect(filas.body.prontos).toHaveLength(0);
  });

  it('bloqueia pular etapa e avancar cartao entregue', async () => {
    const cartao = await ateRecebido('300');
    const entregarCedo = await avancar(cartao.id, 'ENTREGAR');
    expect(entregarCedo.status).toBe(409);
    expect(entregarCedo.body.erro.codigo).toBe('TRANSICAO_INVALIDA');

    await avancar(cartao.id, 'MARCAR_PRONTO');
    await avancar(cartao.id, 'ENTREGAR');
    const depois = await avancar(cartao.id, 'INICIAR_PRODUCAO');
    expect(depois.status).toBe(409);
  });

  it('pronto direto do recebido tambem coloca o servico em andamento', async () => {
    const cartao = await ateRecebido('400');
    const pronto = await avancar(cartao.id, 'MARCAR_PRONTO');
    expect(pronto.status).toBe(201);
    expect(pronto.body.cartao.servicoAtivo.status).toBe('EM_ANDAMENTO');
  });
});
