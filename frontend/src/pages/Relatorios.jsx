import { AlertTriangle, Download, FileSpreadsheet, LoaderCircle, PackageCheck, Send, Truck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { api, apiDownload } from '../services/api.js';
import { rotulosAcao } from '../utils/cartoes.js';

function hojeIso() {
  return new Date().toISOString().slice(0, 10);
}
function diasAtrasIso(dias) {
  const data = new Date();
  data.setDate(data.getDate() - dias);
  return data.toISOString().slice(0, 10);
}

export default function Relatorios() {
  const [periodo, setPeriodo] = useState({ de: diasAtrasIso(30), ate: hojeIso() });
  const [resumo, setResumo] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [baixando, setBaixando] = useState('');
  const [erro, setErro] = useState('');

  const parametros = useCallback(() => {
    const params = new URLSearchParams();
    if (periodo.de) params.set('de', periodo.de);
    if (periodo.ate) params.set('ate', `${periodo.ate}T23:59:59`);
    return params.toString();
  }, [periodo]);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      setResumo(await api(`/relatorios/resumo?${parametros()}`));
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }, [parametros]);

  useEffect(() => { carregar(); }, [carregar]);

  async function baixar(tipo, nomeArquivo) {
    setBaixando(tipo);
    setErro('');
    try {
      const consulta = tipo === 'cartoes' ? 'formato=csv' : `${parametros()}&formato=csv`;
      await apiDownload(`/relatorios/${tipo}?${consulta}`, nomeArquivo);
    } catch (error) {
      setErro(error.message);
    } finally {
      setBaixando('');
    }
  }

  const downloads = [
    { tipo: 'movimentacoes', titulo: 'Movimentações do período', descricao: 'Cada registro com cartão, ação, origem, destino, usuário e observação.', arquivo: 'relatorio-movimentacoes.csv' },
    { tipo: 'cartoes', titulo: 'Cartões e onde estão', descricao: 'Situação atual de cada cartão CJ e CR, com status e localização separados.', arquivo: 'relatorio-cartoes.csv' },
    { tipo: 'ocorrencias', titulo: 'Ocorrências do período', descricao: 'Não localizados, danos e divergências, com quem registrou e quem resolveu.', arquivo: 'relatorio-ocorrencias.csv' },
  ];

  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-[.22em] text-sky-300">Relatórios</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Fechamento do período</h1>
        <p className="mt-2 max-w-2xl leading-relaxed text-slate-400">
          Resumo do fluxo entre as unidades e exportação em CSV para abrir na planilha,
          com ponto e vírgula e acentos preservados.
        </p>
      </section>

      <form
        onSubmit={(evento) => { evento.preventDefault(); carregar(); }}
        className="grid gap-3 rounded-3xl border border-white/10 bg-white/[.045] p-4 sm:grid-cols-3"
      >
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-slate-400">De</span>
          <input type="date" className="campo" value={periodo.de} onChange={(evento) => setPeriodo((atual) => ({ ...atual, de: evento.target.value }))} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-slate-400">Até</span>
          <input type="date" className="campo" value={periodo.ate} onChange={(evento) => setPeriodo((atual) => ({ ...atual, ate: evento.target.value }))} />
        </label>
        <button type="submit" disabled={carregando} className="flex min-h-12 items-center justify-center gap-2 self-end rounded-2xl bg-sky-400 px-5 font-extrabold text-slate-950 disabled:opacity-60">
          {carregando && <LoaderCircle className="animate-spin" size={19} aria-hidden="true" />}
          Atualizar resumo
        </button>
      </form>

      {erro && <p className="rounded-2xl border border-red-300/30 bg-red-400/10 p-4 text-sm text-red-200">{erro}</p>}

      {resumo && (
        <>
          <section className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4" aria-label="Resumo do período">
            {[
              { Icone: Send, rotulo: 'envios no período', valor: resumo.envios },
              { Icone: Truck, rotulo: 'recebimentos no período', valor: resumo.recebimentos },
              { Icone: PackageCheck, rotulo: 'entregas no período', valor: resumo.entregas },
              { Icone: AlertTriangle, rotulo: `ocorrências no período, ${resumo.ocorrenciasAbertasNoPeriodo} ainda abertas`, valor: resumo.ocorrenciasNoPeriodo },
            ].map(({ Icone, rotulo, valor }) => (
              <article key={rotulo} className="flex min-h-20 items-center gap-3 rounded-3xl border border-white/10 bg-white/[.045] p-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-sky-400/15 text-sky-200"><Icone size={21} aria-hidden="true" /></span>
                <span>
                  <span className="block text-2xl font-extrabold leading-none">{valor}</span>
                  <span className="mt-1 block text-sm text-slate-400">{rotulo}</span>
                </span>
              </article>
            ))}
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <article className="rounded-3xl border border-white/10 bg-white/[.045] p-5">
              <h2 className="font-extrabold">Fluxo entre unidades</h2>
              <div className="mt-4 space-y-2">
                {resumo.fluxoEntreUnidades.length === 0 && <p className="text-slate-400">Nenhum deslocamento entre unidades no período.</p>}
                {resumo.fluxoEntreUnidades.map(({ rota, total }) => (
                  <div key={rota} className="flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/35 px-4 py-2">
                    <span className="font-semibold">{rota}</span>
                    <span className="font-extrabold">{total}</span>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-400">
                {resumo.tempoMedioTransitoHoras === null
                  ? 'Sem trânsito concluído no período para medir o tempo médio.'
                  : `Tempo médio em trânsito de ${resumo.tempoMedioTransitoHoras} horas, em ${resumo.transitosConcluidos} trânsito concluído.`}
              </p>
            </article>

            <article className="rounded-3xl border border-white/10 bg-white/[.045] p-5">
              <h2 className="font-extrabold">Movimentações por ação</h2>
              <div className="mt-4 space-y-2">
                {Object.keys(resumo.porAcao).length === 0 && <p className="text-slate-400">Nenhuma movimentação no período.</p>}
                {Object.entries(resumo.porAcao).map(([acao, total]) => (
                  <div key={acao} className="flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/35 px-4 py-2">
                    <span className="font-semibold">{rotulosAcao[acao] || acao}</span>
                    <span className="font-extrabold">{total}</span>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-sm text-slate-400">Total de {resumo.totalMovimentacoes} movimentações no período.</p>
            </article>
          </section>
        </>
      )}

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 font-extrabold"><FileSpreadsheet size={20} aria-hidden="true" /> Exportar em CSV</h2>
        {downloads.map(({ tipo, titulo, descricao, arquivo }) => (
          <article key={tipo} className="flex flex-wrap items-center gap-4 rounded-3xl border border-white/10 bg-white/[.045] p-4">
            <div className="min-w-0 flex-1">
              <h3 className="font-extrabold">{titulo}</h3>
              <p className="mt-1 text-sm text-slate-400">{descricao}</p>
            </div>
            <button
              type="button"
              disabled={baixando === tipo}
              onClick={() => baixar(tipo, arquivo)}
              className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-sky-400 px-5 font-extrabold text-slate-950 disabled:opacity-60"
            >
              {baixando === tipo ? <LoaderCircle className="animate-spin" size={19} aria-hidden="true" /> : <Download size={19} aria-hidden="true" />}
              Baixar CSV
            </button>
          </article>
        ))}
      </section>
    </div>
  );
}
