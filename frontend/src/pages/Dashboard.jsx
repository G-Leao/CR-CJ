import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  CreditCard,
  History,
  LoaderCircle,
  PackageCheck,
  Send,
  Truck,
  Wrench,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.js';
import { formatarData, rotulosAcao, rotulosStatusCartao } from '../utils/cartoes.js';

function Numero({ Icone, rotulo, valor, para, destaque = false }) {
  const conteudo = (
    <>
      <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${destaque ? 'bg-amber-400/15 text-amber-200' : 'bg-sky-400/15 text-sky-200'}`}>
        <Icone size={21} aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block text-2xl font-extrabold leading-none">{valor}</span>
        <span className="mt-1 block text-sm text-slate-400">{rotulo}</span>
      </span>
    </>
  );
  const classe = 'flex min-h-20 items-center gap-3 rounded-3xl border border-white/10 bg-white/[.045] p-4';
  return para ? <Link to={para} className={`${classe} transition hover:border-sky-300/30 hover:bg-sky-400/10`}>{conteudo}</Link> : <article className={classe}>{conteudo}</article>;
}

export default function Dashboard() {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    api('/dashboard').then(setDados).catch((error) => setErro(error.message));
  }, []);

  if (erro) return <p className="rounded-2xl border border-red-300/30 bg-red-400/10 p-4 text-sm text-red-200">{erro}</p>;
  if (!dados) {
    return (
      <p className="flex items-center gap-2 text-slate-400">
        <LoaderCircle className="animate-spin" size={19} aria-hidden="true" /> Carregando dashboard...
      </p>
    );
  }

  const { totais, porStatus, porTipo, porUnidade, recentes } = dados;
  const maiorStatus = Math.max(...Object.values(porStatus), 1);

  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-[.22em] text-sky-300">Dashboard</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">A operação agora</h1>
        <p className="mt-2 max-w-2xl leading-relaxed text-slate-400">
          Números ao vivo dos cartões CJ e CR entre Shopping, Rua 15, Avenida e Oficina.
          Atualizado em {formatarData(dados.geradoEm)}.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4" aria-label="Números principais">
        <Numero Icone={CreditCard} rotulo={`cartões no total, ${porTipo.CJ} CJ e ${porTipo.CR} CR`} valor={totais.cartoes} para="/cartoes" />
        <Numero Icone={Send} rotulo="aguardando envio" valor={totais.aguardandoEnvio} para="/envios" />
        <Numero Icone={Truck} rotulo="em trânsito" valor={totais.emTransito} para="/recebimentos" />
        <Numero Icone={Wrench} rotulo="em produção" valor={totais.emProducao} para="/producao" />
        <Numero Icone={PackageCheck} rotulo="prontos para entrega" valor={totais.prontos} para="/producao" />
        <Numero Icone={CheckCircle2} rotulo="entregues" valor={totais.entregues} />
        <Numero Icone={AlertTriangle} rotulo={`ocorrências abertas, ${totais.naoLocalizadosAbertos} não localizados`} valor={totais.ocorrenciasAbertas} para="/ocorrencias" destaque={totais.ocorrenciasAbertas > 0} />
        <Numero Icone={History} rotulo={`movimentações hoje, ${totais.movimentacoesUltimos7Dias} nos últimos 7 dias`} valor={totais.movimentacoesHoje} para="/historico" />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-3xl border border-white/10 bg-white/[.045] p-5">
          <h2 className="font-extrabold">Cartões por status</h2>
          <div className="mt-4 space-y-3">
            {Object.entries(porStatus).map(([status, total]) => (
              <div key={status}>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-semibold text-slate-300">{rotulosStatusCartao[status]}</span>
                  <span className="font-extrabold">{total}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-800" aria-hidden="true">
                  <div className="h-full rounded-full bg-sky-400" style={{ width: `${Math.round((total / maiorStatus) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-3xl border border-white/10 bg-white/[.045] p-5">
          <h2 className="flex items-center gap-2 font-extrabold"><Building2 size={19} aria-hidden="true" /> Cartões por unidade</h2>
          <div className="mt-4 space-y-3">
            {porUnidade.map(({ unidade, total, prontos }) => (
              <div key={unidade.id} className="flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/35 px-4 py-3">
                <span className="font-semibold">{unidade.nome}</span>
                <span className="text-right text-sm text-slate-400">
                  <span className="block text-lg font-extrabold leading-none text-white">{total}</span>
                  {prontos} pronto{prontos === 1 ? '' : 's'}
                </span>
              </div>
            ))}
            {totais.semLocalizacao > 0 && (
              <p className="text-sm text-amber-200">{totais.semLocalizacao} cartão sem localização definida.</p>
            )}
          </div>
        </article>
      </section>

      <section className="rounded-3xl border border-white/10 bg-white/[.045] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-extrabold">Movimentações recentes</h2>
          <Link to="/historico" className="text-sm font-bold text-sky-300">Ver histórico completo</Link>
        </div>
        <div className="mt-4 space-y-3">
          {recentes.length === 0 && <p className="text-slate-400">Nenhuma movimentação registrada ainda.</p>}
          {recentes.map((item) => (
            <article key={item.id} className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-slate-950/35 px-4 py-3">
              {item.cartao && (
                <Link to={`/cartoes/${item.cartao.id}`} className="rounded-full bg-sky-400/15 px-3 py-1 text-sm font-extrabold text-sky-200">
                  {item.cartao.tipo} {item.cartao.numero}
                </Link>
              )}
              <span className="font-bold">{rotulosAcao[item.acao] || item.acao}</span>
              <span className="text-sm text-slate-400">
                {item.origem?.nome || 'Sem origem'} para {item.destino?.nome || 'sem destino'} · {item.usuario?.nome || 'Usuário'} · {formatarData(item.criadoEm)}
              </span>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
