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

describe('Fase 7: historico', () => {
  let app: ReturnType<typeof criarApp>;
  let banco: any;
  let auth: any;

  beforeEach(async () => {
    banco = criarBancoFake();
    app = criarApp({ db: banco, jwtSecret: 'segredo-de-teste', jwtExpiresIn: '1h' });
    ({ auth } = await criarAdminEtoken(banco));
  });

  async function cartaoMovimentado(numero: string, tipo = 'CJ') {
    const cartao = await criarCartaoComServico(request, app, auth, numero, tipo);
    await prepararEnvio(request, app, auth, cartao.id);
    await request(app)
      .post('/envios/lote')
      .set(auth)
      .send({ cartaoIds: [cartao.id], destinoId: oficina.id });
    return cartao;
  }

  it('exige login no historico geral e no do cartao', async () => {
    const cartao = await cartaoMovimentado('100');
    expect((await request(app).get('/historico')).status).toBe(401);
    expect((await request(app).get(`/cartoes/${cartao.id}/historico`)).status).toBe(401);
  });

  it('lista o historico geral com cartao, usuario, origem e destino', async () => {
    await cartaoMovimentado('200');
    const resposta = await request(app).get('/historico').set(auth);
    expect(resposta.status).toBe(200);
    expect(resposta.body.total).toBe(2);
    const envio = resposta.body.itens.find((item: any) => item.acao === 'ENVIAR');
    expect(envio.cartao).toMatchObject({ tipo: 'CJ', numero: '200' });
    expect(envio.usuario.nome).toBe('Gustavo Admin');
    expect(envio.origem.id).toBe(shopping.id);
    expect(envio.destino.id).toBe(oficina.id);
    expect(envio.statusAnterior).toBe('AGUARDANDO_ENVIO');
    expect(envio.statusNovo).toBe('EM_TRANSITO');
  });

  it('filtra por numero, tipo, acao, unidade e periodo', async () => {
    await cartaoMovimentado('300', 'CJ');
    await cartaoMovimentado('400', 'CR');

    let resposta = await request(app).get('/historico?busca=300').set(auth);
    expect(resposta.body.itens.every((item: any) => item.cartao.numero === '300')).toBe(true);

    resposta = await request(app).get('/historico?tipo=CR').set(auth);
    expect(resposta.body.total).toBe(2);
    expect(resposta.body.itens[0].cartao.tipo).toBe('CR');

    resposta = await request(app).get('/historico?acao=ENVIAR').set(auth);
    expect(resposta.body.total).toBe(2);

    resposta = await request(app).get(`/historico?unidadeId=${oficina.id}`).set(auth);
    expect(resposta.body.total).toBe(2);
    expect(resposta.body.itens.every((item: any) => item.destino.id === oficina.id)).toBe(true);

    const amanha = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    resposta = await request(app).get(`/historico?de=${encodeURIComponent(amanha)}`).set(auth);
    expect(resposta.body.total).toBe(0);
  });

  it('pagina o historico sem repetir itens', async () => {
    await cartaoMovimentado('500');
    await cartaoMovimentado('600');
    const pagina1 = await request(app).get('/historico?limite=3&pagina=1').set(auth);
    const pagina2 = await request(app).get('/historico?limite=3&pagina=2').set(auth);
    expect(pagina1.body.total).toBe(4);
    expect(pagina1.body.totalPaginas).toBe(2);
    expect(pagina1.body.itens).toHaveLength(3);
    expect(pagina2.body.itens).toHaveLength(1);
    const ids = [...pagina1.body.itens, ...pagina2.body.itens].map((item: any) => item.id);
    expect(new Set(ids).size).toBe(4);
  });

  it('linha do tempo do cartao junta movimentacoes e servico', async () => {
    const cartao = await cartaoMovimentado('700');
    const resposta = await request(app).get(`/cartoes/${cartao.id}/historico`).set(auth);
    expect(resposta.status).toBe(200);
    const tipos = resposta.body.eventos.map((evento: any) => evento.tipoEvento);
    expect(tipos).toContain('MOVIMENTACAO');
    expect(tipos).toContain('SERVICO');
    const servico = resposta.body.eventos.find((evento: any) => evento.tipoEvento === 'SERVICO');
    expect(servico.servico.descricao).toContain('700');
  });

  it('historico de cartao inexistente retorna 404', async () => {
    const resposta = await request(app)
      .get('/cartoes/99999999-9999-4999-8999-999999999999/historico')
      .set(auth);
    expect(resposta.status).toBe(404);
  });
});
