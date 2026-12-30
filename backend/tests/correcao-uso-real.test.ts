import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { criarApp } from '../src/app.js';
import { montarDashboard } from '../src/services/dashboardService.js';
import { gerarCsv } from '../src/services/relatorioService.js';
import { criarAdminEtoken, criarBancoFake, shopping } from './helpers/bancoFake.js';

describe('Correcao: uso real na loja', () => {
  it('CSV nao vira formula na planilha', () => {
    const csv = gerarCsv(
      [{ descricao: '=2+2' }, { descricao: '+SUM(A1:A2)' }, { descricao: 'normal' }],
      ['descricao'],
    );
    expect(csv).toContain("'=2+2");
    expect(csv).toContain("'+SUM(A1:A2)");
    expect(csv).toContain('normal');
  });

  it('respostas levam headers de seguranca e health confere o banco', async () => {
    const banco = criarBancoFake();
    const app = criarApp({ db: banco, jwtSecret: 'segredo-de-teste' });
    const ok = await request(app).get('/health');
    expect(ok.status).toBe(200);
    expect(ok.headers['x-content-type-options']).toBe('nosniff');
    expect(ok.headers['x-frame-options']).toBe('DENY');

    const semBanco = criarApp({
      db: { ...banco, $queryRaw: async () => { throw new Error('fora'); } },
      jwtSecret: 'segredo-de-teste',
    });
    const erro = await request(semBanco).get('/health');
    expect(erro.status).toBe(503);
  });

  it('trocar a senha derruba o token antigo', async () => {
    const banco = criarBancoFake();
    const { admin } = await criarAdminEtoken(banco);
    const app = criarApp({ db: banco, jwtSecret: 'segredo-de-teste' });
    const login = await request(app).post('/auth/login')
      .send({ email: 'admin@teste.local', senha: 'senha123' });
    expect(login.status).toBe(200);
    const auth = { Authorization: `Bearer ${login.body.token}` };
    expect((await request(app).get('/auth/me').set(auth)).status).toBe(200);

    const troca = await request(app).patch(`/usuarios/${admin.id}`).set(auth)
      .send({ senha: 'senha-nova-forte' });
    expect(troca.status).toBe(200);
    expect((await request(app).get('/auth/me').set(auth)).status).toBe(401);

    const relogin = await request(app).post('/auth/login')
      .send({ email: 'admin@teste.local', senha: 'senha-nova-forte' });
    expect(relogin.status).toBe(200);
  });

  it('dashboard conta o hoje no fuso de Sao Paulo', async () => {
    const banco = criarBancoFake();
    // 01h UTC de 31/12 ainda e 22h de 30/12 em Sao Paulo: movimentacao
    // das 23h de Brasilia do dia 30 conta como hoje, nao como ontem.
    banco.estado.movimentacoes.push({
      id: 'm1', cartaoId: 'c1', servicoId: null, usuarioId: 'u1', acao: 'ENVIAR',
      statusAnterior: 'AGUARDANDO_ENVIO', statusNovo: 'EM_TRANSITO',
      origemId: shopping.id, destinoId: null, observacao: null,
      criadoEm: new Date('2026-12-31T01:30:00Z'),
    });
    const dashboard = await montarDashboard(banco, new Date('2026-12-31T02:00:00Z'));
    expect(dashboard.totais.movimentacoesHoje).toBe(1);
  });
});
