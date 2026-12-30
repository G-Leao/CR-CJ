import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { criarApp } from '../src/app.js';

const shopping = {
  id: '11111111-1111-4111-8111-111111111111',
  nome: 'Shopping',
  codigo: 'SHOPPING',
  ativo: true,
  criadoEm: new Date(),
  atualizadoEm: new Date(),
};
const oficina = {
  id: '11111111-1111-4111-8111-222222222222',
  nome: 'Oficina',
  codigo: 'OFICINA',
  ativo: true,
  criadoEm: new Date(),
  atualizadoEm: new Date(),
};

function criarBancoFake() {
  let sequencia = 10;
  const usuarios: any[] = [];
  const unidades = [shopping, oficina];
  const cartoes: any[] = [];
  const servicos: any[] = [];
  const novoId = () =>
    `33333333-3333-4333-8333-${String(sequencia++).padStart(12, '0')}`;
  const comUnidade = (usuario: any) => ({
    ...usuario,
    unidade: unidades.find((item) => item.id === usuario.unidadeId) || null,
  });
  const apresentarServicoBanco = (servico: any) => ({
    ...servico,
    criadoPor: usuarios.find((item) => item.id === servico.criadoPorId) || null,
  });
  const comRelacoes = (cartao: any) => ({
    ...cartao,
    localizacaoAtual:
      unidades.find((item) => item.id === cartao.localizacaoAtualId) || null,
    criadoPor: usuarios.find((item) => item.id === cartao.criadoPorId) || null,
    servicos: servicos
      .filter((item) => item.cartaoId === cartao.id)
      .sort((a, b) => b.criadoEm - a.criadoEm)
      .map(apresentarServicoBanco),
  });

  return {
    usuarios,
    unidades,
    cartoes,
    servicos,
    usuario: {
      async findUnique({ where }: any) {
        const usuario = usuarios.find(
          (item) => item.id === where.id || item.email === where.email,
        );
        return usuario ? comUnidade(usuario) : null;
      },
      async findMany() {
        return usuarios.map(comUnidade);
      },
      async create({ data }: any) {
        const usuario = {
          id: novoId(),
          ativo: true,
          criadoEm: new Date(),
          atualizadoEm: new Date(),
          ...data,
        };
        usuarios.push(usuario);
        return comUnidade(usuario);
      },
      async update({ where, data }: any) {
        const usuario = usuarios.find((item) => item.id === where.id);
        Object.assign(usuario, data, { atualizadoEm: new Date() });
        return comUnidade(usuario);
      },
    },
    unidade: {
      async findUnique({ where }: any) {
        return unidades.find((item) => item.id === where.id) || null;
      },
      async findMany() {
        return unidades.filter((item) => item.ativo);
      },
    },
    cartao: {
      async findUnique({ where }: any) {
        const cartao = cartoes.find((item) => item.id === where.id);
        return cartao ? comRelacoes(cartao) : null;
      },
      async findFirst({ where }: any) {
        const cartao = cartoes.find(
          (item) => item.tipo === where.tipo && item.numero === where.numero,
        );
        return cartao ? comRelacoes(cartao) : null;
      },
      async findMany({ where }: any) {
        return cartoes
          .filter((item) => !where.tipo || item.tipo === where.tipo)
          .filter(
            (item) =>
              !where.numero?.contains ||
              item.numero.includes(where.numero.contains),
          )
          .map(comRelacoes);
      },
      async create({ data }: any) {
        const cartao = {
          id: novoId(),
          versao: 1,
          criadoEm: new Date(),
          atualizadoEm: new Date(),
          ...data,
        };
        cartoes.push(cartao);
        return comRelacoes(cartao);
      },
    },
    servico: {
      async findFirst({ where }: any) {
        const servico = servicos.find(
          (item) =>
            item.cartaoId === where.cartaoId &&
            where.status.in.includes(item.status),
        );
        return servico ? apresentarServicoBanco(servico) : null;
      },
      async findMany({ where }: any) {
        return servicos
          .filter((item) => item.cartaoId === where.cartaoId)
          .sort((a, b) => b.criadoEm - a.criadoEm)
          .map(apresentarServicoBanco);
      },
      async create({ data }: any) {
        const servico = {
          id: novoId(),
          criadoEm: new Date(),
          atualizadoEm: new Date(),
          concluidoEm: null,
          ...data,
        };
        servicos.push(servico);
        return apresentarServicoBanco(servico);
      },
    },
  };
}

describe('Fase 2: cartoes e servicos', () => {
  let db: ReturnType<typeof criarBancoFake>;
  let app: ReturnType<typeof criarApp>;
  let comum: any;

  beforeEach(async () => {
    db = criarBancoFake();
    const senhaHash = await bcrypt.hash('senha-segura', 4);
    comum = {
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      nome: 'Atendente',
      email: 'atendente@teste.local',
      senhaHash,
      perfil: 'USUARIO',
      unidadeId: shopping.id,
      ativo: true,
      criadoEm: new Date(),
      atualizadoEm: new Date(),
    };
    db.usuarios.push(comum);
    app = criarApp({ db, jwtSecret: 'segredo-de-teste', jwtExpiresIn: '1h' });
  });

  const auth = () =>
    `Bearer ${jwt.sign({ perfil: comum.perfil }, 'segredo-de-teste', {
      subject: comum.id,
      expiresIn: '1h',
    })}`;

  async function criarCartao(tipo = 'CJ', numero = '100') {
    return request(app)
      .post('/cartoes')
      .set('Authorization', auth())
      .send({ tipo, numero, localizacaoAtualId: shopping.id });
  }

  it('protege cartoes sem login', async () => {
    expect((await request(app).get('/cartoes')).status).toBe(401);
    expect(
      (await request(app).post('/cartoes').send({ tipo: 'CJ', numero: '1' })).status,
    ).toBe(401);
  });

  it('cadastra cartao com status e localizacao separados', async () => {
    const resposta = await criarCartao('CJ', ' cj 100 ');
    expect(resposta.status).toBe(201);
    expect(resposta.body.cartao.numero).toBe('CJ 100');
    expect(resposta.body.cartao.statusAtual).toBe('CADASTRADO');
    expect(resposta.body.cartao.localizacaoAtual.nome).toBe('Shopping');
    expect(resposta.body.cartao.criadoPor.nome).toBe('Atendente');
    expect(resposta.body.cartao.servicos).toEqual([]);
  });

  it('bloqueia duplicado no mesmo tipo e permite o mesmo numero em outro tipo', async () => {
    expect((await criarCartao('CJ', '100')).status).toBe(201);
    const duplicado = await criarCartao('CJ', '100');
    expect(duplicado.status).toBe(409);
    expect(duplicado.body.erro.codigo).toBe('CARTAO_DUPLICADO');
    expect((await criarCartao('CR', '100')).status).toBe(201);
  });

  it('valida dados e unidade do cartao', async () => {
    const invalido = await request(app)
      .post('/cartoes')
      .set('Authorization', auth())
      .send({ tipo: 'XX', numero: '' });
    expect(invalido.status).toBe(400);

    const unidadeInvalida = await request(app)
      .post('/cartoes')
      .set('Authorization', auth())
      .send({
        tipo: 'CJ',
        numero: '200',
        localizacaoAtualId: '99999999-9999-4999-8999-999999999999',
      });
    expect(unidadeInvalida.status).toBe(400);
    expect(unidadeInvalida.body.erro.codigo).toBe('UNIDADE_INVALIDA');
  });

  it('lista, busca por numero e filtra por tipo', async () => {
    await criarCartao('CJ', '100');
    await criarCartao('CJ', '101');
    await criarCartao('CR', '100');

    const todos = await request(app).get('/cartoes').set('Authorization', auth());
    expect(todos.body.cartoes).toHaveLength(3);

    const busca = await request(app)
      .get('/cartoes?busca=101')
      .set('Authorization', auth());
    expect(busca.body.cartoes).toHaveLength(1);
    expect(busca.body.cartoes[0].tipo).toBe('CJ');

    const relogios = await request(app)
      .get('/cartoes?tipo=CR')
      .set('Authorization', auth());
    expect(relogios.body.cartoes).toHaveLength(1);
    expect(relogios.body.cartoes[0].numero).toBe('100');
  });

  it('registra servico vinculado e exibe nos detalhes', async () => {
    const criado = await criarCartao('CR', '555');
    const cartaoId = criado.body.cartao.id;

    const servico = await request(app)
      .post(`/cartoes/${cartaoId}/servicos`)
      .set('Authorization', auth())
      .send({ descricao: 'Troca de bateria', observacao: 'Cliente aguarda retorno' });
    expect(servico.status).toBe(201);
    expect(servico.body.servico.status).toBe('ABERTO');
    expect(servico.body.servico.cartaoId).toBe(cartaoId);

    const detalhes = await request(app)
      .get(`/cartoes/${cartaoId}`)
      .set('Authorization', auth());
    expect(detalhes.body.cartao.servicos).toHaveLength(1);
    expect(detalhes.body.cartao.servicoAtivo.descricao).toBe('Troca de bateria');

    const lista = await request(app)
      .get(`/cartoes/${cartaoId}/servicos`)
      .set('Authorization', auth());
    expect(lista.body.servicos).toHaveLength(1);
  });

  it('bloqueia segundo servico ativo no mesmo cartao', async () => {
    const criado = await criarCartao('CJ', '777');
    const cartaoId = criado.body.cartao.id;
    await request(app)
      .post(`/cartoes/${cartaoId}/servicos`)
      .set('Authorization', auth())
      .send({ descricao: 'Soldagem da alianca' });

    const segundo = await request(app)
      .post(`/cartoes/${cartaoId}/servicos`)
      .set('Authorization', auth())
      .send({ descricao: 'Polimento' });
    expect(segundo.status).toBe(409);
    expect(segundo.body.erro.codigo).toBe('SERVICO_ATIVO_EXISTENTE');
  });

  it('retorna 404 para cartao inexistente e valida servico', async () => {
    const id = '99999999-9999-4999-8999-999999999999';
    expect(
      (await request(app).get(`/cartoes/${id}`).set('Authorization', auth())).status,
    ).toBe(404);

    const criado = await criarCartao('CJ', '888');
    const invalido = await request(app)
      .post(`/cartoes/${criado.body.cartao.id}/servicos`)
      .set('Authorization', auth())
      .send({ descricao: 'ab' });
    expect(invalido.status).toBe(400);
  });
});
