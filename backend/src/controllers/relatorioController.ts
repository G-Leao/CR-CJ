import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import {
  gerarCsv,
  relatorioCartoes,
  relatorioMovimentacoes,
  relatorioOcorrencias,
  resumoRelatorio,
} from '../services/relatorioService.js';

const filtrosSchema = z.object({
  de: z.coerce.date().optional(),
  ate: z.coerce.date().optional(),
  formato: z.enum(['json', 'csv']).default('json'),
}).refine((dados) => !dados.de || !dados.ate || dados.de <= dados.ate, {
  message: 'A data inicial nao pode ser maior que a data final.',
});

function responder(
  res: Response,
  formato: string,
  nomeArquivo: string,
  linhas: Array<Record<string, unknown>>,
  colunas: string[],
) {
  if (formato === 'csv') {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${nomeArquivo}.csv"`);
    return res.send(gerarCsv(linhas, colunas));
  }
  return res.json({ total: linhas.length, itens: linhas });
}

export function criarRelatorioController(db: never) {
  return {
    async resumo(req: Request, res: Response, next: NextFunction) {
      try {
        const { de, ate } = filtrosSchema.parse(req.query);
        res.json(await resumoRelatorio(db, { de, ate }));
      } catch (error) {
        next(error);
      }
    },
    async movimentacoes(req: Request, res: Response, next: NextFunction) {
      try {
        const { de, ate, formato } = filtrosSchema.parse(req.query);
        const linhas = await relatorioMovimentacoes(db, { de, ate });
        responder(res, formato, 'relatorio-movimentacoes', linhas, [
          'dataHora', 'cartao', 'acao', 'statusAnterior', 'statusNovo',
          'origem', 'destino', 'usuario', 'servico', 'observacao',
        ]);
      } catch (error) {
        next(error);
      }
    },
    async cartoes(req: Request, res: Response, next: NextFunction) {
      try {
        const { formato } = filtrosSchema.parse(req.query);
        const linhas = await relatorioCartoes(db);
        responder(res, formato, 'relatorio-cartoes', linhas, [
          'cartao', 'tipo', 'numero', 'status', 'localizacao', 'cadastradoEm', 'atualizadoEm',
        ]);
      } catch (error) {
        next(error);
      }
    },
    async ocorrencias(req: Request, res: Response, next: NextFunction) {
      try {
        const { de, ate, formato } = filtrosSchema.parse(req.query);
        const linhas = await relatorioOcorrencias(db, { de, ate });
        responder(res, formato, 'relatorio-ocorrencias', linhas, [
          'dataHora', 'cartao', 'tipo', 'descricao', 'situacao',
          'registradaPor', 'resolvidaPor', 'resolvidoEm',
        ]);
      } catch (error) {
        next(error);
      }
    },
  };
}
