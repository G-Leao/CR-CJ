import { AlertTriangle, CheckCircle2, LoaderCircle, Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.js';
import { formatarData, rotulosStatusCartao, rotulosTipoOcorrencia } from '../utils/cartoes.js';

export default function Ocorrencias() {
  const [ocorrencias, setOcorrencias] = useState([]);
  const [cartoes, setCartoes] = useState([]);
  const [status, setStatus] = useState('ABERTA');
  const [formulario, setFormulario] = useState({ cartaoId: '', tipo: 'NAO_LOCALIZADO', descricao: '' });
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [resolvendoId, setResolvendoId] = useState('');
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const dados = await api(`/ocorrencias${status ? `?status=${status}` : ''}`);
      setOcorrencias(dados.ocorrencias);
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }, [status]);

  useEffect(() => { carregar(); }, [carregar]);
  useEffect(() => {
    api('/cartoes').then((dados) => setCartoes(dados.cartoes)).catch((error) => setErro(error.message));
  }, []);

  async function registrar(evento) {
    evento.preventDefault();
    setSalvando(true);
    setErro('');
    setSucesso('');
    try {
      await api('/ocorrencias', { method: 'POST', body: JSON.stringify(formulario) });
      setFormulario((atual) => ({ ...atual, descricao: '' }));
      setSucesso('Ocorrência registrada. O status e a localização do cartão não mudaram.');
      await carregar();
    } catch (error) {
      setErro(error.message);
    } finally {
      setSalvando(false);
    }
  }

  async function resolver(id) {
    setResolvendoId(id);
    setErro('');
    try {
      await api(`/ocorrencias/${id}/resolver`, { method: 'POST', body: JSON.stringify({}) });
      await carregar();
    } catch (error) {
      setErro(error.message);
    } finally {
      setResolvendoId('');
    }
  }

  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-[.22em] text-sky-300">Ocorrências</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Quando algo sai do fluxo</h1>
        <p className="mt-2 max-w-2xl leading-relaxed text-slate-400">
          Cartão não localizado, danificado ou com divergência vira ocorrência aberta até alguém
          resolver. Registrar ocorrência nunca muda o status nem a localização conhecida do cartão.
        </p>
      </section>

      <form onSubmit={registrar} className="grid gap-3 rounded-3xl border border-white/10 bg-white/[.045] p-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-slate-400">Cartão</span>
          <select
            className="campo"
            required
            disabled={salvando}
            value={formulario.cartaoId}
            onChange={(evento) => setFormulario((atual) => ({ ...atual, cartaoId: evento.target.value }))}
          >
            <option value="">Selecione o cartão</option>
            {cartoes.map((cartao) => (
              <option key={cartao.id} value={cartao.id}>
                {cartao.tipo} {cartao.numero} · {rotulosStatusCartao[cartao.statusAtual]}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-slate-400">Tipo de ocorrência</span>
          <select
            className="campo"
            disabled={salvando}
            value={formulario.tipo}
            onChange={(evento) => setFormulario((atual) => ({ ...atual, tipo: evento.target.value }))}
          >
            {Object.entries(rotulosTipoOcorrencia).map(([valor, rotulo]) => (
              <option key={valor} value={valor}>{rotulo}</option>
            ))}
          </select>
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1 block text-xs font-bold text-slate-400">Descrição</span>
          <textarea
            className="campo"
            required
            minLength={3}
            rows={3}
            disabled={salvando}
            placeholder="O que aconteceu, onde foi procurado e quem conferiu"
            value={formulario.descricao}
            onChange={(evento) => setFormulario((atual) => ({ ...atual, descricao: evento.target.value }))}
          />
        </label>
        <button type="submit" disabled={salvando} className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-sky-400 px-5 font-extrabold text-slate-950 disabled:opacity-60 sm:col-span-2">
          {salvando ? <LoaderCircle className="animate-spin" size={19} aria-hidden="true" /> : <Plus size={19} aria-hidden="true" />}
          Registrar ocorrência
        </button>
      </form>

      {erro && <p className="rounded-2xl border border-red-300/30 bg-red-400/10 p-4 text-sm text-red-200">{erro}</p>}
      {sucesso && <p className="rounded-2xl border border-emerald-300/30 bg-emerald-400/10 p-4 text-sm text-emerald-200">{sucesso}</p>}

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar ocorrências">
        {[['ABERTA', 'Abertas'], ['RESOLVIDA', 'Resolvidas'], ['', 'Todas']].map(([valor, rotulo]) => (
          <button
            key={rotulo}
            type="button"
            onClick={() => setStatus(valor)}
            className={`min-h-11 rounded-full px-4 text-sm font-bold ${status === valor ? 'bg-sky-400 text-slate-950' : 'border border-white/10 text-slate-300'}`}
          >
            {rotulo}
          </button>
        ))}
      </div>

      <section className="space-y-3" aria-live="polite">
        {carregando && <p className="text-slate-400">Carregando ocorrências...</p>}
        {!carregando && ocorrencias.length === 0 && (
          <p className="rounded-3xl border border-white/10 bg-white/[.045] p-6 text-slate-400">Nenhuma ocorrência neste filtro.</p>
        )}
        {ocorrencias.map((ocorrencia) => (
          <article key={ocorrencia.id} className="rounded-3xl border border-white/10 bg-white/[.045] p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold ${ocorrencia.status === 'ABERTA' ? 'bg-amber-400/15 text-amber-200' : 'bg-emerald-400/15 text-emerald-200'}`}>
                {ocorrencia.status === 'ABERTA' ? <AlertTriangle size={14} aria-hidden="true" /> : <CheckCircle2 size={14} aria-hidden="true" />}
                {rotulosTipoOcorrencia[ocorrencia.tipo] || ocorrencia.tipo}
              </span>
              {ocorrencia.cartao && (
                <Link to={`/cartoes/${ocorrencia.cartao.id}`} className="rounded-full bg-sky-400/15 px-3 py-1 text-sm font-extrabold text-sky-200">
                  {ocorrencia.cartao.tipo} {ocorrencia.cartao.numero}
                </Link>
              )}
              <span className="text-sm text-slate-400">Status do cartão: {rotulosStatusCartao[ocorrencia.cartao?.statusAtual] || 'sem status'}</span>
            </div>
            <p className="mt-2 leading-relaxed text-slate-200">{ocorrencia.descricao}</p>
            <p className="mt-2 text-sm text-slate-400">
              Registrada por {ocorrencia.registradaPor?.nome || 'usuário'} em {formatarData(ocorrencia.criadoEm)}
              {ocorrencia.status === 'RESOLVIDA' && ` · resolvida por ${ocorrencia.resolvidaPor?.nome || 'usuário'} em ${formatarData(ocorrencia.resolvidoEm)}`}
            </p>
            {ocorrencia.status === 'ABERTA' && (
              <button
                type="button"
                disabled={resolvendoId === ocorrencia.id}
                onClick={() => resolver(ocorrencia.id)}
                className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-5 font-extrabold text-slate-950 disabled:opacity-60"
              >
                {resolvendoId === ocorrencia.id && <LoaderCircle className="animate-spin" size={18} aria-hidden="true" />}
                Marcar como resolvida
              </button>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}
