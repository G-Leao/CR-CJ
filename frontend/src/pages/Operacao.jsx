import { AlertTriangle, ArrowRight, FileSpreadsheet, Gauge, History, PackageCheck, Send, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';

// Hub de operação: concentra as telas do fluxo fisico para a navegacao
// inferior continuar enxuta, com poucas opcoes e nome sempre visivel.
export const atalhosOperacao = [
  {
    para: '/dashboard',
    titulo: 'Dashboard',
    descricao: 'Números da operação agora: status, unidades, ocorrências e movimentações recentes.',
    Icone: Gauge,
  },
  {
    para: '/relatorios',
    titulo: 'Relatórios',
    descricao: 'Resumo do período, fluxo entre unidades e exportação em CSV.',
    Icone: FileSpreadsheet,
  },
  {
    para: '/envios',
    titulo: 'Envios em lote',
    descricao: 'Enviar varios cartões aguardando envio para a mesma unidade.',
    Icone: Send,
  },
  {
    para: '/recebimentos',
    titulo: 'Recebimentos',
    descricao: 'Confirmar a chegada dos cartões em trânsito.',
    Icone: PackageCheck,
  },
  {
    para: '/ocorrencias',
    titulo: 'Ocorrências',
    descricao: 'Cartão não localizado, danificado ou com divergência, sem mudar o status dele.',
    Icone: AlertTriangle,
  },
  {
    para: '/historico',
    titulo: 'Histórico',
    descricao: 'Todas as movimentações registradas, com filtros por cartão, ação, unidade e período.',
    Icone: History,
  },
  {
    para: '/producao',
    titulo: 'Produção, pronto e entrega',
    descricao: 'Filas de produção, cartões prontos e entrega.',
    Icone: Wrench,
  },
];

export default function Operação() {
  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-[.22em] text-[#a97c2f]">Operação</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Fluxo dos cartões</h1>
        <p className="mt-2 max-w-2xl leading-relaxed text-neutral-500">
          Envie, confirme o recebimento e acompanhe a produção ate a entrega, sempre com
          registro de quem fez, quando fez e para onde o cartão foi.
        </p>
      </section>
      <section className="grid gap-4 sm:grid-cols-2">
        {atalhosOperacao.map(({ para, titulo, descricao, Icone }) => (
          <Link
            key={para}
            to={para}
            className="flex min-h-24 items-center gap-4 rounded-lg border border-neutral-200 bg-white p-5 transition hover:border-[#a97c2f]/40 hover:bg-[#0b3d2e]/5"
          >
            <span className="grid size-12 shrink-0 place-items-center rounded-md bg-[#0b3d2e]/5 text-[#0b3d2e]">
              <Icone size={23} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-extrabold">{titulo}</span>
              <span className="mt-1 block text-sm text-neutral-500">{descricao}</span>
            </span>
            <ArrowRight className="shrink-0 text-neutral-500" size={20} aria-hidden="true" />
          </Link>
        ))}
      </section>
    </div>
  );
}
