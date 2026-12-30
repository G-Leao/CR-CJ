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

describe('Fase 4: envios em lote', () => {
  let app: ReturnType<typeof criarApp>;
  let banco: any;
  let auth: any;

  beforeEach(async () => {
    banco = criarBancoFake();
    app = criarApp({ db: banco, jwtSecret: 'segredo-de-teste', jwtExpiresIn: '1h' });
    ({ auth } = await criarAdminEtoken(banco));
  });

  it('exige login e valida o lote', async () => {
    const semLogin = await request(app)
      .post('/envios/lote')
      .send({ cartaoIds: [], destinoId: oficina.id });
    expect(semLogin.status).toBe(401);

    const vazio = await request(app)
      .post('/envios/lote')
      .set(auth)
      .send({ cartaoIds: [], destinoId: oficina.id });
    expect(vazio.status).toBe(400);
  });

  it('envia varios cartoes aguardando envio para o mesmo destino', async () => {
    const um = await criarCartaoComServico(request, app, auth, '100');
    const dois = await criarCartaoComServico(request, app, auth, '200', 'CR');
    await prepararEnvio(request, app, auth, um.id);
    await prepararEnvio(request, app, auth, dois.id);

    const resposta = await request(app)
      .post('/envios/lote')
      .set(auth)
      .send({
        cartaoIds: [um.id, dois.id],
        destinoId: oficina.id,
        observacao: 'Malote da manha',
      });

    expect(resposta.status).toBe(201);
    expect(resposta.body.total).toBe(2);
    for (const enviado of resposta.body.enviados) {
      expect(enviado.cartao.statusAtual).toBe('EM_TRANSITO');
      // Localizacao conhecida continua na origem ate o recebimento.
      expect(enviado.cartao.localizacaoAtual.id).toBe(shopping.id);
      expect(enviado.movimentacao.acao).toBe('ENVIAR');
      expect(enviado.movimentacao.origem.id).toBe(shopping.id);
      expect(enviado.movimentacao.destino.id).toBe(oficina.id);
      expect(enviado.movimentacao.observacao).toBe('Malote da manha');
      expect(enviado.movimentacao.servico).toBeTruthy();
      expect(enviado.movimentacao.usuario.nome).toBeTruthy();
    }
    expect(banco.estado.movimentacoes).toHaveLength(4);
  });

  it('lote inteiro falha se um cartao nao puder ser enviado', async () => {
    const pronto = await criarCartaoComServico(request, app, auth, '300');
    const naoPreparado = await criarCartaoComServico(request, app, auth, '400');
    await prepararEnvio(request, app, auth, pronto.id);

    const resposta = await request(app)
      .post('/envios/lote')
      .set(auth)
      .send({ cartaoIds: [pronto.id, naoPreparado.id], destinoId: oficina.id });

    expect(resposta.status).toBe(409);
    expect(resposta.body.erro.codigo).toBe('TRANSICAO_INVALIDA');
    // Nada do lote ficou gravado: o primeiro cartao segue aguardando.
    const detalhe = await request(app).get(`/cartoes/${pronto.id}`).set(auth);
    expect(detalhe.body.cartao.statusAtual).toBe('AGUARDANDO_ENVIO');
    expect(
      banco.estado.movimentacoes.filter((mov: any) => mov.acao === 'ENVIAR'),
    ).toHaveLength(0);
  });

  it('bloqueia cartao repetido, destino igual a origem e destino invalido', async () => {
    const cartao = await criarCartaoComServico(request, app, auth, '500');
    await prepararEnvio(request, app, auth, cartao.id);

    const repetido = await request(app)
      .post('/envios/lote')
      .set(auth)
      .send({ cartaoIds: [cartao.id, cartao.id], destinoId: oficina.id });
    expect(repetido.status).toBe(400);
    expect(repetido.body.erro.codigo).toBe('CARTAO_REPETIDO_NO_LOTE');

    const mesmoDestino = await request(app)
      .post('/envios/lote')
      .set(auth)
      .send({ cartaoIds: [cartao.id], destinoId: shopping.id });
    expect(mesmoDestino.status).toBe(400);
    expect(mesmoDestino.body.erro.codigo).toBe('DESTINO_IGUAL_ORIGEM');

    const destinoInvalido = await request(app)
      .post('/envios/lote')
      .set(auth)
      .send({
        cartaoIds: [cartao.id],
        destinoId: '99999999-9999-4999-8999-999999999999',
      });
    expect(destinoInvalido.status).toBe(400);
    expect(destinoInvalido.body.erro.codigo).toBe('UNIDADE_INVALIDA');
  });

  it('cartao sem servico ativo nao entra no lote e lista filtra por status', async () => {
    const semServico = await request(app)
      .post('/cartoes')
      .set(auth)
      .send({ tipo: 'CJ', numero: '600', localizacaoAtualId: avenida.id });
    // Sem servico nem prepara o envio.
    const preparar = await prepararEnvio(request, app, auth, semServico.body.cartao.id);
    expect(preparar.status).toBe(409);
    expect(preparar.body.erro.codigo).toBe('SERVICO_OBRIGATORIO');

    const comServico = await criarCartaoComServico(request, app, auth, '700');
    await prepararEnvio(request, app, auth, comServico.id);
    const lista = await request(app)
      .get('/cartoes?status=AGUARDANDO_ENVIO')
      .set(auth);
    expect(lista.status).toBe(200);
    expect(lista.body.cartoes.map((cartao: any) => cartao.numero)).toEqual(['700']);
  });
});
