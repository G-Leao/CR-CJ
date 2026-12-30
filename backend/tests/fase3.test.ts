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
  const movimentacoes: any[] = [];
  let falharMovimentacao = false;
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
    movimentacoes: movimentacoes
      .filter((item) => item.cartaoId === cartao.id)
      .slice().reverse().sort((a, b) => b.criadoEm - a.criadoEm)
      .map(apresentarMovimentacaoBanco),
  });
  const apresentarMovimentacaoBanco = (mov: any) => ({
    ...mov,
    usuario: usuarios.find((item) => item.id === mov.usuarioId) || null,
    origem: unidades.find((item) => item.id === mov.origemId) || null,
    destino: unidades.find((item) => item.id === mov.destinoId) || null,
    servico: servicos.find((item) => item.id === mov.servicoId) || null,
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
      async updateMany({ where, data }: any) {
        const cartao = cartoes.find((item) => item.id === where.id && item.versao === where.versao);
        if (!cartao) return { count: 0 };
        const { versao, ...resto } = data;
        Object.assign(cartao, resto, { versao: cartao.versao + (versao?.increment || 0), atualizadoEm: new Date() });
        return { count: 1 };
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
      async update({ where, data }: any) {
        const servico = servicos.find((item) => item.id === where.id);
        Object.assign(servico, data, { atualizadoEm: new Date() });
        return apresentarServicoBanco(servico);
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
    movimentacao: {
      async findFirst({ where }: any) {
        const mov = movimentacoes
          .filter((item) => item.cartaoId === where.cartaoId && (!where.statusNovo || item.statusNovo === where.statusNovo))
          .sort((a, b) => b.criadoEm - a.criadoEm)[0];
        return mov ? apresentarMovimentacaoBanco(mov) : null;
      },
      async findMany({ where }: any) {
        return movimentacoes
          .filter((item) => item.cartaoId === where.cartaoId)
          .slice().reverse().sort((a, b) => b.criadoEm - a.criadoEm)
          .map(apresentarMovimentacaoBanco);
      },
      async create({ data }: any) {
        if (falharMovimentacao) throw new Error('falha simulada ao gravar movimentacao');
        const mov = { id: novoId(), criadoEm: new Date(), ...data };
        movimentacoes.push(mov);
        return apresentarMovimentacaoBanco(mov);
      },
    },
    async $transaction(fn: any) {
      const copiaCartoes = JSON.parse(JSON.stringify(cartoes));
      const copiaServicos = JSON.parse(JSON.stringify(servicos));
      const copiaMovs = JSON.parse(JSON.stringify(movimentacoes));
      try {
        return await fn(this);
      } catch (error) {
        cartoes.splice(0, cartoes.length, ...copiaCartoes);
        servicos.splice(0, servicos.length, ...copiaServicos);
        movimentacoes.splice(0, movimentacoes.length, ...copiaMovs);
        throw error;
      }
    },
    definirFalhaMovimentacao(valor: boolean) { falharMovimentacao = valor; },
    movimentacoes,
  };
}


describe('Fase 3: movimentacoes', () => {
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

  async function cartaoComServico(numero = '100') {
    const criado = await request(app)
      .post('/cartoes')
      .set('Authorization', auth())
      .send({ tipo: 'CJ', numero, localizacaoAtualId: shopping.id });
    const id = criado.body.cartao.id;
    await request(app)
      .post(`/cartoes/${id}/servicos`)
      .set('Authorization', auth())
      .send({ descricao: 'Soldagem e polimento' });
    return id;
  }

  const mover = (id: string, corpo: any) =>
    request(app).post(`/cartoes/${id}/movimentacoes`).set('Authorization', auth()).send(corpo);

  it('protege movimentacoes sem login e nao expoe edicao nem exclusao', async () => {
    const id = await cartaoComServico();
    expect((await request(app).get(`/cartoes/${id}/movimentacoes`)).status).toBe(401);
    expect(
      (await request(app).patch(`/cartoes/${id}/movimentacoes/x`).set('Authorization', auth()).send({})).status,
    ).toBe(404);
    expect(
      (await request(app).delete(`/cartoes/${id}/movimentacoes/x`).set('Authorization', auth())).status,
    ).toBe(404);
  });

  it('bloqueia transicao invalida e envio sem servico ativo', async () => {
    const criado = await request(app)
      .post('/cartoes')
      .set('Authorization', auth())
      .send({ tipo: 'CR', numero: '9', localizacaoAtualId: shopping.id });
    const id = criado.body.cartao.id;

    const salto = await mover(id, { statusNovo: 'PRONTO' });
    expect(salto.status).toBe(409);
    expect(salto.body.erro.codigo).toBe('TRANSICAO_INVALIDA');

    const semServico = await mover(id, { statusNovo: 'AGUARDANDO_ENVIO' });
    expect(semServico.status).toBe(409);
    expect(semServico.body.erro.codigo).toBe('SERVICO_OBRIGATORIO');
  });

  it('envia com servico, registra tudo e mantem localizacao na origem ate receber', async () => {
    const id = await cartaoComServico();
    expect((await mover(id, { statusNovo: 'AGUARDANDO_ENVIO' })).status).toBe(201);

    const semDestino = await mover(id, { statusNovo: 'EM_TRANSITO' });
    expect(semDestino.status).toBe(400);
    expect(semDestino.body.erro.codigo).toBe('DESTINO_OBRIGATORIO');

    const mesmoDestino = await mover(id, { statusNovo: 'EM_TRANSITO', destinoId: shopping.id });
    expect(mesmoDestino.body.erro.codigo).toBe('DESTINO_IGUAL_ORIGEM');

    const envio = await mover(id, {
      statusNovo: 'EM_TRANSITO',
      destinoId: oficina.id,
      observacao: 'Saiu no malote da tarde',
    });
    expect(envio.status).toBe(201);
    expect(envio.body.movimentacao.acao).toBe('ENVIAR');
    expect(envio.body.movimentacao.statusAnterior).toBe('AGUARDANDO_ENVIO');
    expect(envio.body.movimentacao.statusNovo).toBe('EM_TRANSITO');
    expect(envio.body.movimentacao.origem.nome).toBe('Shopping');
    expect(envio.body.movimentacao.destino.nome).toBe('Oficina');
    expect(envio.body.movimentacao.usuario.nome).toBe('Atendente');
    expect(envio.body.movimentacao.servico.descricao).toBe('Soldagem e polimento');
    expect(envio.body.movimentacao.observacao).toBe('Saiu no malote da tarde');
    expect(envio.body.cartao.statusAtual).toBe('EM_TRANSITO');
    expect(envio.body.cartao.localizacaoAtual.nome).toBe('Shopping');

    const recebimento = await mover(id, { statusNovo: 'RECEBIDO' });
    expect(recebimento.status).toBe(201);
    expect(recebimento.body.cartao.localizacaoAtual.nome).toBe('Oficina');
    expect(recebimento.body.movimentacao.destino.nome).toBe('Oficina');

    const lista = await request(app)
      .get(`/cartoes/${id}/movimentacoes`)
      .set('Authorization', auth());
    expect(lista.body.movimentacoes).toHaveLength(3);
    expect(lista.body.movimentacoes[0].acao).toBe('RECEBER');

    const detalhes = await request(app).get(`/cartoes/${id}`).set('Authorization', auth());
    expect(detalhes.body.cartao.movimentacoes).toHaveLength(3);
  });

  it('percorre producao, pronto e entrega concluindo o servico', async () => {
    const id = await cartaoComServico('200');
    await mover(id, { statusNovo: 'AGUARDANDO_ENVIO' });
    await mover(id, { statusNovo: 'EM_TRANSITO', destinoId: oficina.id });
    await mover(id, { statusNovo: 'RECEBIDO' });
    expect((await mover(id, { statusNovo: 'EM_PRODUCAO' })).status).toBe(201);
    expect((await mover(id, { statusNovo: 'ENTREGUE' })).status).toBe(409);
    expect((await mover(id, { statusNovo: 'PRONTO' })).status).toBe(201);
    const entrega = await mover(id, { statusNovo: 'ENTREGUE' });
    expect(entrega.status).toBe(201);
    expect(entrega.body.cartao.servicoAtivo).toBeNull();
    expect(entrega.body.cartao.servicos[0].status).toBe('CONCLUIDO');

    const depois = await mover(id, { statusNovo: 'AGUARDANDO_ENVIO' });
    expect(depois.status).toBe(409);
    expect(depois.body.erro.codigo).toBe('TRANSICAO_INVALIDA');
  });

  it('muda so a localizacao sem trocar o status', async () => {
    const id = await cartaoComServico('300');
    const mudanca = await mover(id, { statusNovo: 'CADASTRADO', destinoId: oficina.id });
    expect(mudanca.status).toBe(201);
    expect(mudanca.body.movimentacao.acao).toBe('MUDANCA_LOCALIZACAO');
    expect(mudanca.body.cartao.statusAtual).toBe('CADASTRADO');
    expect(mudanca.body.cartao.localizacaoAtual.nome).toBe('Oficina');
  });

  it('desfaz status e localizacao se a movimentacao falhar na transacao', async () => {
    const id = await cartaoComServico('400');
    (db as any).definirFalhaMovimentacao(true);
    const resposta = await mover(id, { statusNovo: 'AGUARDANDO_ENVIO' });
    expect(resposta.status).toBe(500);
    (db as any).definirFalhaMovimentacao(false);

    const detalhes = await request(app).get(`/cartoes/${id}`).set('Authorization', auth());
    expect(detalhes.body.cartao.statusAtual).toBe('CADASTRADO');
    expect(detalhes.body.cartao.movimentacoes).toHaveLength(0);
  });
});
