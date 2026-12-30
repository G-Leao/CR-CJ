import { Router } from 'express';
import { criarAuthController } from '../controllers/authController.js';
import { criarCartaoController } from '../controllers/cartaoController.js';
import { criarDashboardController } from '../controllers/dashboardController.js';
import { criarEnvioController } from '../controllers/envioController.js';
import { criarHistoricoController } from '../controllers/historicoController.js';
import { criarMovimentacaoController } from '../controllers/movimentacaoController.js';
import { criarOcorrenciaController } from '../controllers/ocorrenciaController.js';
import { criarProducaoController } from '../controllers/producaoController.js';
import { criarRelatorioController } from '../controllers/relatorioController.js';
import { criarRecebimentoController } from '../controllers/recebimentoController.js';
import { criarUnidadeController } from '../controllers/unidadeController.js';
import { criarUsuarioController } from '../controllers/usuarioController.js';
import { autenticar, exigirPerfil } from '../middlewares/auth.js';
import { criarLimiteLogin } from '../middlewares/limiteLogin.js';

export function criarRotas(db: never, jwtSecret: string, jwtExpiresIn: string, loginLimite?: { maxFalhas?: number; janelaMs?: number }) {
  const router = Router();
  const auth = criarAuthController(db, jwtSecret, jwtExpiresIn);
  const usuarios = criarUsuarioController(db);
  const unidades = criarUnidadeController(db);
  const cartoes = criarCartaoController(db);
  const movimentacoes = criarMovimentacaoController(db);
  const envios = criarEnvioController(db);
  const recebimentos = criarRecebimentoController(db);
  const producao = criarProducaoController(db);
  const historico = criarHistoricoController(db);
  const ocorrencias = criarOcorrenciaController(db);
  const dashboard = criarDashboardController(db);
  const relatorios = criarRelatorioController(db);
  const protegido = autenticar(db, jwtSecret);
  const somenteAdmin = [protegido, exigirPerfil('ADMIN')];

  router.get('/health', async (_req, res) => {
    // Health de verdade: sem banco, a API nao opera, entao nao
    // respondo ok. Sem $queryRaw (testes) considero o banco presente.
    try {
      const banco = db as unknown as { $queryRaw?: (strings: TemplateStringsArray) => Promise<unknown> };
      if (banco.$queryRaw) await banco.$queryRaw`SELECT 1`;
      res.json({ status: 'ok', banco: 'ok' });
    } catch {
      res.status(503).json({ status: 'erro', banco: 'indisponivel' });
    }
  });
  router.post('/auth/login', criarLimiteLogin(loginLimite), auth.login);
  router.get('/auth/me', protegido, auth.me);
  router.get('/unidades', protegido, unidades.listar);

  router.post('/cartoes', protegido, cartoes.criar);
  router.get('/cartoes', protegido, cartoes.listar);
  router.get('/cartoes/:id', protegido, cartoes.buscar);
  router.post('/cartoes/:id/servicos', protegido, cartoes.criarServico);
  router.get('/cartoes/:id/servicos', protegido, cartoes.listarServicos);
  // Movimentacao e imutavel: so existe registrar e listar, sem editar nem apagar.
  router.post('/cartoes/:id/movimentacoes', protegido, movimentacoes.registrar);
  router.get('/cartoes/:id/movimentacoes', protegido, movimentacoes.listar);
  router.post('/envios/lote', protegido, envios.lote);
  router.get('/recebimentos/pendentes', protegido, recebimentos.pendentes);
  router.post('/cartoes/:id/recebimento', protegido, recebimentos.confirmar);
  router.get('/producao/filas', protegido, producao.filas);
  router.post('/cartoes/:id/producao', protegido, producao.avancar);
  // Historico e somente leitura sobre os registros imutaveis.
  router.get('/historico', protegido, historico.listar);
  router.get('/cartoes/:id/historico', protegido, historico.doCartao);
  // Ocorrencia nunca substitui o status: registrar nao toca o cartao.
  router.post('/ocorrencias', protegido, ocorrencias.criar);
  router.get('/ocorrencias', protegido, ocorrencias.listar);
  router.post('/ocorrencias/:id/resolver', protegido, ocorrencias.resolver);
  router.get('/dashboard', protegido, dashboard.mostrar);
  router.get('/relatorios/resumo', protegido, relatorios.resumo);
  router.get('/relatorios/movimentacoes', protegido, relatorios.movimentacoes);
  router.get('/relatorios/cartoes', protegido, relatorios.cartoes);
  router.get('/relatorios/ocorrencias', protegido, relatorios.ocorrencias);

  router.post('/usuarios', ...somenteAdmin, usuarios.criar);
  router.get('/usuarios', ...somenteAdmin, usuarios.listar);
  router.get('/usuarios/:id', ...somenteAdmin, usuarios.buscar);
  router.patch('/usuarios/:id', ...somenteAdmin, usuarios.atualizar);
  router.patch('/usuarios/:id/status', ...somenteAdmin, usuarios.status);

  return router;
}
