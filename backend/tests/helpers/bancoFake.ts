import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// Banco fake em memoria compartilhado pelos testes das fases 4 a 11.
// Imita a superficie do Prisma que os services usam, com transacao
// simulada por copia profunda e desfazimento em caso de erro.

export const shopping = {
  id: '11111111-1111-4111-8111-111111111111',
  nome: 'Shopping',
  codigo: 'SHOPPING',
  ativo: true,
  criadoEm: new Date(),
  atualizadoEm: new Date(),
};
export const rua15 = {
  id: '11111111-1111-4111-8111-333333333333',
  nome: 'Rua 15',
  codigo: 'RUA15',
  ativo: true,
  criadoEm: new Date(),
  atualizadoEm: new Date(),
};
export const avenida = {
  id: '11111111-1111-4111-8111-444444444444',
  nome: 'Avenida',
  codigo: 'AVENIDA',
  ativo: true,
  criadoEm: new Date(),
  atualizadoEm: new Date(),
};
export const oficina = {
  id: '11111111-1111-4111-8111-222222222222',
  nome: 'Oficina',
  codigo: 'OFICINA',
  ativo: true,
  criadoEm: new Date(),
  atualizadoEm: new Date(),
};

function combina(valor: any, condicao: any): boolean {
  if (condicao === undefined) return true;
  if (condicao && typeof condicao === 'object' && !(condicao instanceof Date)) {
    if ('in' in condicao) return condicao.in.includes(valor);
    if ('contains' in condicao) {
      return String(valor).toUpperCase().includes(String(condicao.contains).toUpperCase());
    }
    if ('gte' in condicao || 'lte' in condicao || 'gt' in condicao || 'lt' in condicao) {
      const tempo = new Date(valor).getTime();
      if (condicao.gte && tempo < new Date(condicao.gte).getTime()) return false;
      if (condicao.lte && tempo > new Date(condicao.lte).getTime()) return false;
      if (condicao.gt && tempo <= new Date(condicao.gt).getTime()) return false;
      if (condicao.lt && tempo >= new Date(condicao.lt).getTime()) return false;
      return true;
    }
    return true;
  }
  return valor === condicao;
}

let estadoAtual: any = null;

function filtrar(itens: any[], where: any = {}) {
  return itens.filter((item) =>
    Object.entries(where).every(([campo, condicao]: any) => {
      if (campo === 'OR') {
        return condicao.some((sub: any) => filtrar([item], sub).length === 1);
      }
      if (campo === 'AND') {
        return condicao.every((sub: any) => filtrar([item], sub).length === 1);
      }
      if (campo === 'cartao' && estadoAtual) {
        const cartao = estadoAtual.cartoes.find((c: any) => c.id === item.cartaoId);
        return cartao ? filtrar([cartao], condicao).length === 1 : false;
      }
      return combina(item[campo], condicao);
    }),
  );
}

export function criarBancoFake() {
  let sequencia = 100;
  const estado: any = {
    usuarios: [],
    unidades: [shopping, rua15, avenida, oficina],
    cartoes: [],
    servicos: [],
    movimentacoes: [],
    ocorrencias: [],
  };
  const novoId = () =>
    `33333333-3333-4333-8333-${String(sequencia++).padStart(12, '0')}`;

  const comUnidade = (usuario: any) => ({
    ...usuario,
    unidade: estado.unidades.find((item: any) => item.id === usuario.unidadeId) || null,
  });
  const servicoBanco = (servico: any) => ({
    ...servico,
    criadoPor: estado.usuarios.find((item: any) => item.id === servico.criadoPorId) || null,
  });
  const movimentacaoBanco = (mov: any) => ({
    ...mov,
    usuario: estado.usuarios.find((item: any) => item.id === mov.usuarioId) || null,
    origem: estado.unidades.find((item: any) => item.id === mov.origemId) || null,
    destino: estado.unidades.find((item: any) => item.id === mov.destinoId) || null,
    servico: estado.servicos.find((item: any) => item.id === mov.servicoId) || null,
    cartao: estado.cartoes.find((item: any) => item.id === mov.cartaoId) || null,
  });
  const ocorrenciaBanco = (ocorrencia: any) => ({
    ...ocorrencia,
    cartao: estado.cartoes.find((item: any) => item.id === ocorrencia.cartaoId) || null,
    registradaPor:
      estado.usuarios.find((item: any) => item.id === ocorrencia.registradaPorId) || null,
    resolvidaPor:
      estado.usuarios.find((item: any) => item.id === ocorrencia.resolvidaPorId) || null,
  });
  const cartaoBanco = (cartao: any) => ({
    ...cartao,
    localizacaoAtual:
      estado.unidades.find((item: any) => item.id === cartao.localizacaoAtualId) || null,
    criadoPor: estado.usuarios.find((item: any) => item.id === cartao.criadoPorId) || null,
    servicos: estado.servicos
      .filter((item: any) => item.cartaoId === cartao.id)
      .sort((a: any, b: any) => b.criadoEm - a.criadoEm)
      .map(servicoBanco),
    movimentacoes: estado.movimentacoes
      .filter((item: any) => item.cartaoId === cartao.id)
      .slice()
      .reverse()
      .sort((a: any, b: any) => b.criadoEm - a.criadoEm)
      .map(movimentacaoBanco),
    ocorrencias: estado.ocorrencias
      .filter((item: any) => item.cartaoId === cartao.id)
      .slice()
      .reverse()
      .map(ocorrenciaBanco),
  });

  estadoAtual = estado;
  const banco: any = {
    estado,
    usuario: {
      async findUnique({ where }: any) {
        const usuario = estado.usuarios.find(
          (item: any) => item.id === where.id || item.email === where.email,
        );
        return usuario ? comUnidade(usuario) : null;
      },
      async findMany({ where }: any = {}) {
        return filtrar(estado.usuarios, where).map(comUnidade);
      },
      async create({ data }: any) {
        const usuario = {
          id: novoId(),
          ativo: true,
          criadoEm: new Date(),
          atualizadoEm: new Date(),
          ...data,
        };
        estado.usuarios.push(usuario);
        return comUnidade(usuario);
      },
      async update({ where, data }: any) {
        const usuario = estado.usuarios.find((item: any) => item.id === where.id);
        Object.assign(usuario, data, { atualizadoEm: new Date() });
        return comUnidade(usuario);
      },
    },
    unidade: {
      async findUnique({ where }: any) {
        return estado.unidades.find((item: any) => item.id === where.id) || null;
      },
      async findMany({ where }: any = {}) {
        return filtrar(estado.unidades, where);
      },
    },
    cartao: {
      async findUnique({ where }: any) {
        const cartao = estado.cartoes.find((item: any) => item.id === where.id);
        return cartao ? cartaoBanco(cartao) : null;
      },
      async findFirst({ where }: any) {
        const cartao = filtrar(estado.cartoes, where)[0];
        return cartao ? cartaoBanco(cartao) : null;
      },
      async findMany({ where, take, skip }: any = {}) {
        let lista = filtrar(estado.cartoes, where).map(cartaoBanco);
        if (skip) lista = lista.slice(skip);
        return take ? lista.slice(0, take) : lista;
      },
      async count({ where }: any = {}) {
        return filtrar(estado.cartoes, where).length;
      },
      async updateMany({ where, data }: any) {
        const cartao = estado.cartoes.find(
          (item: any) => item.id === where.id && item.versao === where.versao,
        );
        if (!cartao) return { count: 0 };
        const { versao, ...resto } = data;
        Object.assign(cartao, resto, {
          versao: cartao.versao + (versao?.increment || 0),
          atualizadoEm: new Date(),
        });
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
        estado.cartoes.push(cartao);
        return cartaoBanco(cartao);
      },
    },
    servico: {
      async findFirst({ where }: any) {
        const servico = filtrar(estado.servicos, where)[0];
        return servico ? servicoBanco(servico) : null;
      },
      async findMany({ where }: any = {}) {
        return filtrar(estado.servicos, where)
          .sort((a: any, b: any) => b.criadoEm - a.criadoEm)
          .map(servicoBanco);
      },
      async update({ where, data }: any) {
        const servico = estado.servicos.find((item: any) => item.id === where.id);
        Object.assign(servico, data, { atualizadoEm: new Date() });
        return servicoBanco(servico);
      },
      async create({ data }: any) {
        const servico = {
          id: novoId(),
          criadoEm: new Date(),
          atualizadoEm: new Date(),
          concluidoEm: null,
          ...data,
        };
        estado.servicos.push(servico);
        return servicoBanco(servico);
      },
    },
    movimentacao: {
      async findFirst({ where }: any) {
        const mov = filtrar(estado.movimentacoes, where)
          .slice()
          .reverse()
          .sort((a: any, b: any) => b.criadoEm - a.criadoEm)[0];
        return mov ? movimentacaoBanco(mov) : null;
      },
      async findMany({ where, take, skip }: any = {}) {
        let lista = filtrar(estado.movimentacoes, where)
          .slice()
          .reverse()
          .sort((a: any, b: any) => b.criadoEm - a.criadoEm)
          .map(movimentacaoBanco);
        if (skip) lista = lista.slice(skip);
        if (take) lista = lista.slice(0, take);
        return lista;
      },
      async count({ where }: any = {}) {
        return filtrar(estado.movimentacoes, where).length;
      },
      async create({ data }: any) {
        const mov = { id: novoId(), criadoEm: new Date(), ...data };
        estado.movimentacoes.push(mov);
        return movimentacaoBanco(mov);
      },
    },
    ocorrencia: {
      async findUnique({ where }: any) {
        const ocorrencia = estado.ocorrencias.find((item: any) => item.id === where.id);
        return ocorrencia ? ocorrenciaBanco(ocorrencia) : null;
      },
      async findFirst({ where }: any) {
        const ocorrencia = filtrar(estado.ocorrencias, where)[0];
        return ocorrencia ? ocorrenciaBanco(ocorrencia) : null;
      },
      async findMany({ where, take, skip }: any = {}) {
        let lista = filtrar(estado.ocorrencias, where)
          .slice()
          .reverse()
          .sort((a: any, b: any) => b.criadoEm - a.criadoEm)
          .map(ocorrenciaBanco);
        if (skip) lista = lista.slice(skip);
        return take ? lista.slice(0, take) : lista;
      },
      async count({ where }: any = {}) {
        return filtrar(estado.ocorrencias, where).length;
      },
      async update({ where, data }: any) {
        const ocorrencia = estado.ocorrencias.find((item: any) => item.id === where.id);
        Object.assign(ocorrencia, data);
        return ocorrenciaBanco(ocorrencia);
      },
      async create({ data }: any) {
        const ocorrencia = {
          id: novoId(),
          statusOcorrencia: 'ABERTA',
          resolvidaPorId: null,
          resolvidoEm: null,
          criadoEm: new Date(),
          ...data,
        };
        estado.ocorrencias.push(ocorrencia);
        return ocorrenciaBanco(ocorrencia);
      },
    },
    async $transaction(fn: any) {
      const copia = JSON.parse(
        JSON.stringify({
          cartoes: estado.cartoes,
          servicos: estado.servicos,
          movimentacoes: estado.movimentacoes,
          ocorrencias: estado.ocorrencias,
        }),
      );
      // Datas viram texto na copia; converto de volta ao restaurar.
      const reviver = (lista: any[]) =>
        lista.map((item) => {
          const saida = { ...item };
          for (const campo of ['criadoEm', 'atualizadoEm', 'concluidoEm', 'resolvidoEm']) {
            if (saida[campo]) saida[campo] = new Date(saida[campo]);
          }
          return saida;
        });
      try {
        return await fn(banco);
      } catch (error) {
        estado.cartoes = reviver(copia.cartoes);
        estado.servicos = reviver(copia.servicos);
        estado.movimentacoes = reviver(copia.movimentacoes);
        estado.ocorrencias = reviver(copia.ocorrencias);
        throw error;
      }
    },
  };
  return banco;
}

export async function criarAdminEtoken(banco: any, secret = 'segredo-de-teste') {
  const admin = await banco.usuario.create({
    data: {
      nome: 'Gustavo Admin',
      email: 'admin@teste.local',
      senhaHash: await bcrypt.hash('senha123', 4),
      perfil: 'ADMIN',
      unidadeId: shopping.id,
    },
  });
  const token = jwt.sign({ sub: admin.id }, secret, { expiresIn: '1h' });
  return { admin, token, auth: { Authorization: `Bearer ${token}` } };
}

export async function criarCartaoComServico(
  request: any,
  app: any,
  auth: any,
  numero: string,
  tipo = 'CJ',
  localizacaoAtualId: string = shopping.id,
) {
  const criado = await request(app)
    .post('/cartoes')
    .set(auth)
    .send({ tipo, numero, localizacaoAtualId });
  const cartao = criado.body.cartao;
  await request(app)
    .post(`/cartoes/${cartao.id}/servicos`)
    .set(auth)
    .send({ descricao: `Servico do cartao ${numero}` });
  return cartao;
}

export async function prepararEnvio(request: any, app: any, auth: any, cartaoId: string) {
  return request(app)
    .post(`/cartoes/${cartaoId}/movimentacoes`)
    .set(auth)
    .send({ statusNovo: 'AGUARDANDO_ENVIO' });
}
