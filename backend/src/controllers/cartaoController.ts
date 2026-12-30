import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import {
  buscarCartao,
  criarCartao,
  criarServico,
  listarCartoes,
  listarServicosDoCartao,
} from '../services/cartaoService.js';

const idSchema = z.uuid();
const tipoSchema = z.enum(['CJ', 'CR']);

const statusSchema = z.enum([
  'CADASTRADO',
  'AGUARDANDO_ENVIO',
  'EM_TRANSITO',
  'RECEBIDO',
  'EM_PRODUCAO',
  'PRONTO',
  'ENTREGUE',
  'CANCELADO',
]);

const listarSchema = z.object({
  busca: z.string().trim().max(50).optional(),
  tipo: tipoSchema.optional(),
  status: statusSchema.optional(),
});

const criarCartaoSchema = z.object({
  tipo: tipoSchema,
  numero: z
    .string()
    .trim()
    .min(1, 'Informe o numero do cartao.')
    .max(50, 'O numero deve ter no maximo 50 caracteres.')
    .regex(/^[A-Za-z0-9][A-Za-z0-9 .\-/]*$/, 'Use apenas letras, numeros, espaco, ponto, hifen ou barra.'),
  localizacaoAtualId: z.uuid().nullable().optional(),
});

const criarServicoSchema = z.object({
  descricao: z.string().trim().min(3, 'Descreva o servico.').max(500),
  observacao: z.string().trim().max(2000).nullable().optional(),
});

export function criarCartaoController(db: never) {
  return {
    async listar(req: Request, res: Response, next: NextFunction) {
      try {
        const filtros = listarSchema.parse(req.query);
        res.json({ cartoes: await listarCartoes(db, filtros) });
      } catch (error) {
        next(error);
      }
    },
    async buscar(req: Request, res: Response, next: NextFunction) {
      try {
        res.json({ cartao: await buscarCartao(db, idSchema.parse(req.params.id)) });
      } catch (error) {
        next(error);
      }
    },
    async criar(req: Request, res: Response, next: NextFunction) {
      try {
        const dados = criarCartaoSchema.parse(req.body);
        res.status(201).json({ cartao: await criarCartao(db, dados, req.usuario!.id) });
      } catch (error) {
        next(error);
      }
    },
    async listarServicos(req: Request, res: Response, next: NextFunction) {
      try {
        const cartaoId = idSchema.parse(req.params.id);
        res.json({ servicos: await listarServicosDoCartao(db, cartaoId) });
      } catch (error) {
        next(error);
      }
    },
    async criarServico(req: Request, res: Response, next: NextFunction) {
      try {
        const cartaoId = idSchema.parse(req.params.id);
        const dados = criarServicoSchema.parse(req.body);
        res.status(201).json({
          servico: await criarServico(db, cartaoId, dados, req.usuario!.id),
        });
      } catch (error) {
        next(error);
      }
    },
  };
}
