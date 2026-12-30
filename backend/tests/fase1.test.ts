import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { criarApp } from '../src/app.js';

const unidade = {
  id: '11111111-1111-4111-8111-111111111111',
  nome: 'Shopping',
  codigo: 'SHOPPING',
  ativo: true,
  criadoEm: new Date(),
  atualizadoEm: new Date(),
};

function criarBancoFake() {
  let sequencia = 2;
  const usuarios: any[] = [];
  const unidades = [unidade];
  const comUnidade = (usuario: any) => ({
    ...usuario,
    unidade: unidades.find((item) => item.id === usuario.unidadeId) || null,
  });

  return {
    usuarios,
    unidades,
    usuario: {
      async findUnique({ where }: any) {
        const usuario = usuarios.find((item) => item.id === where.id || item.email === where.email);
        return usuario ? comUnidade(usuario) : null;
      },
      async findMany() {
        return usuarios.map(comUnidade);
      },
      async create({ data }: any) {
        const usuario = {
          id: `22222222-2222-4222-8222-${String(sequencia++).padStart(12, '0')}`,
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
        return unidades.find((item) => item.id === where.id || item.codigo === where.codigo) || null;
      },
      async findMany() {
        return unidades.filter((item) => item.ativo);
      },
    },
  };
}

describe('Fase 1: base e autenticacao', () => {
  let db: ReturnType<typeof criarBancoFake>;
  let app: ReturnType<typeof criarApp>;
  let admin: any;
  let comum: any;
  let inativo: any;

  beforeEach(async () => {
    db = criarBancoFake();
    const senhaHash = await bcrypt.hash('senha-segura', 4);
    admin = { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', nome: 'Admin', email: 'admin@teste.local', senhaHash, perfil: 'ADMIN', unidadeId: unidade.id, ativo: true, criadoEm: new Date(), atualizadoEm: new Date() };
    comum = { id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', nome: 'Comum', email: 'comum@teste.local', senhaHash, perfil: 'USUARIO', unidadeId: unidade.id, ativo: true, criadoEm: new Date(), atualizadoEm: new Date() };
    inativo = { id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', nome: 'Inativo', email: 'inativo@teste.local', senhaHash, perfil: 'USUARIO', unidadeId: unidade.id, ativo: false, criadoEm: new Date(), atualizadoEm: new Date() };
    db.usuarios.push(admin, comum, inativo);
    app = criarApp({ db, jwtSecret: 'segredo-de-teste', jwtExpiresIn: '1h' });
  });

  const token = (usuario: any) => jwt.sign({ perfil: usuario.perfil }, 'segredo-de-teste', { subject: usuario.id, expiresIn: '1h' });

  it('faz login e retorna usuario sem senha', async () => {
    const resposta = await request(app).post('/auth/login').send({ email: 'ADMIN@teste.local', senha: 'senha-segura' });
    expect(resposta.status).toBe(200);
    expect(resposta.body.token).toBeTruthy();
    expect(resposta.body.usuario.email).toBe('admin@teste.local');
    expect(resposta.body.usuario.senhaHash).toBeUndefined();
  });

  it('bloqueia senha incorreta e usuario inativo', async () => {
    expect((await request(app).post('/auth/login').send({ email: admin.email, senha: 'errada' })).status).toBe(401);
    expect((await request(app).post('/auth/login').send({ email: inativo.email, senha: 'senha-segura' })).status).toBe(403);
  });

  it('protege rotas sem token e com token invalido', async () => {
    expect((await request(app).get('/auth/me')).status).toBe(401);
    expect((await request(app).get('/auth/me').set('Authorization', 'Bearer invalido')).status).toBe(401);
  });

  it('retorna o usuario autenticado e lista unidades', async () => {
    const me = await request(app).get('/auth/me').set('Authorization', `Bearer ${token(comum)}`);
    expect(me.status).toBe(200);
    expect(me.body.usuario.unidade.nome).toBe('Shopping');
    const unidades = await request(app).get('/unidades').set('Authorization', `Bearer ${token(comum)}`);
    expect(unidades.body.unidades).toHaveLength(1);
  });

  it('permite ADMIN criar usuario e bloqueia USUARIO', async () => {
    const payload = { nome: 'Novo Usuario', email: 'novo@teste.local', senha: 'senha-nova-123', perfil: 'USUARIO', unidadeId: unidade.id };
    expect((await request(app).post('/usuarios').set('Authorization', `Bearer ${token(comum)}`).send(payload)).status).toBe(403);
    const criado = await request(app).post('/usuarios').set('Authorization', `Bearer ${token(admin)}`).send(payload);
    expect(criado.status).toBe(201);
    expect(criado.body.usuario.senhaHash).toBeUndefined();
  });

  it('bloqueia e-mail duplicado', async () => {
    const resposta = await request(app)
      .post('/usuarios')
      .set('Authorization', `Bearer ${token(admin)}`)
      .send({ nome: 'Duplicado', email: admin.email, senha: 'senha-nova-123', perfil: 'USUARIO', unidadeId: unidade.id });
    expect(resposta.status).toBe(409);
  });

  it('lista, edita, ativa e desativa usuarios', async () => {
    const lista = await request(app).get('/usuarios').set('Authorization', `Bearer ${token(admin)}`);
    expect(lista.body.usuarios).toHaveLength(3);

    const edicao = await request(app)
      .patch(`/usuarios/${comum.id}`)
      .set('Authorization', `Bearer ${token(admin)}`)
      .send({ nome: 'Usuario Editado' });
    expect(edicao.body.usuario.nome).toBe('Usuario Editado');

    const desativado = await request(app)
      .patch(`/usuarios/${comum.id}/status`)
      .set('Authorization', `Bearer ${token(admin)}`)
      .send({ ativo: false });
    expect(desativado.body.usuario.ativo).toBe(false);
    expect((await request(app).get('/auth/me').set('Authorization', `Bearer ${token(comum)}`)).status).toBe(401);

    const ativado = await request(app)
      .patch(`/usuarios/${comum.id}/status`)
      .set('Authorization', `Bearer ${token(admin)}`)
      .send({ ativo: true });
    expect(ativado.body.usuario.ativo).toBe(true);
  });
});
