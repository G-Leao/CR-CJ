import { useCallback, useEffect, useState } from 'react';
import { ChevronRight, Gem, MapPin, Plus, Search, Watch, Wrench, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import { api } from '../services/api.js';
import { rotulosStatusCartao, rotulosTipo } from '../utils/cartoes.js';

const filtros = [
  { valor: '', rotulo: 'Todos' },
  { valor: 'CJ', rotulo: 'CJ Joia' },
  { valor: 'CR', rotulo: 'CR Relógio' },
];

export default function Cards() {
  const { usuario } = useAuth();
  const [cartoes, setCartoes] = useState([]);
  const [unidades, setUnidades] = useState([]);
  const [busca, setBusca] = useState('');
  const [tipo, setTipo] = useState('');
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [formulario, setFormulario] = useState({
    tipo: 'CJ',
    numero: '',
    localizacaoAtualId: usuario.unidade?.id || '',
  });
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const parametros = new URLSearchParams();
      if (busca.trim()) parametros.set('busca', busca.trim());
      if (tipo) parametros.set('tipo', tipo);
      const consulta = parametros.toString();
      const dados = await api(`/cartoes${consulta ? `?${consulta}` : ''}`);
      setCartoes(dados.cartoes);
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }, [busca, tipo]);

  useEffect(() => {
    const temporizador = setTimeout(carregar, 250);
    return () => clearTimeout(temporizador);
  }, [carregar]);

  useEffect(() => {
    api('/unidades')
      .then((dados) => setUnidades(dados.unidades))
      .catch((error) => setErro(error.message));
  }, []);

  async function salvar(event) {
    event.preventDefault();
    setSalvando(true);
    setErro('');
    setSucesso('');
    try {
      const dados = await api('/cartoes', {
        method: 'POST',
        body: JSON.stringify({
          tipo: formulario.tipo,
          numero: formulario.numero.trim(),
          localizacaoAtualId: formulario.localizacaoAtualId || null,
        }),
      });
      setSucesso(`Cartão ${dados.cartao.tipo} ${dados.cartao.numero} cadastrado.`);
      setFormulario({
        tipo: formulario.tipo,
        numero: '',
        localizacaoAtualId: formulario.localizacaoAtualId,
      });
      setMostrarFormulario(false);
      await carregar();
    } catch (error) {
      setErro(error.message);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.22em] text-sky-300">Fase 2 · Cartões e serviços</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Cartões</h1>
          <p className="mt-2 text-slate-400">Cadastre, busque pelo número e abra os detalhes de cada cartão.</p>
        </div>
        <button
          type="button"
          onClick={() => { setMostrarFormulario(true); setErro(''); setSucesso(''); }}
          className="flex min-h-12 items-center gap-2 rounded-2xl bg-sky-400 px-5 font-bold text-slate-950 hover:bg-sky-300"
        >
          <Plus size={19} aria-hidden="true" /> Novo cartão
        </button>
      </section>

      {erro && <p role="alert" className="rounded-2xl border border-red-400/25 bg-red-400/10 px-4 py-3 text-sm text-red-200">{erro}</p>}
      {sucesso && <p role="status" className="rounded-2xl border border-emerald-400/25 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">{sucesso}</p>}

      {mostrarFormulario && (
        <form onSubmit={salvar} className="rounded-3xl border border-sky-300/20 bg-white/[.055] p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold">Novo cartão</h2>
            <button type="button" disabled={salvando} onClick={() => setMostrarFormulario(false)} className="grid size-10 place-items-center rounded-xl border border-white/10" aria-label="Fechar formulário">
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <fieldset disabled={salvando}>
            <legend className="mb-2 text-sm font-semibold">Tipo do cartão</legend>
            <div className="grid grid-cols-2 gap-3">
              {['CJ', 'CR'].map((opcao) => {
                const Icone = opcao === 'CJ' ? Gem : Watch;
                const selecionado = formulario.tipo === opcao;
                return (
                  <button
                    key={opcao}
                    type="button"
                    aria-pressed={selecionado}
                    onClick={() => setFormulario({ ...formulario, tipo: opcao })}
                    className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border px-3 font-bold transition ${
                      selecionado
                        ? 'border-sky-300 bg-sky-400/15 text-sky-100'
                        : 'border-white/10 bg-slate-950/35 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    <Icone size={21} aria-hidden="true" />
                    {opcao} · {rotulosTipo[opcao]}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold">Número do cartão</span>
              <input
                className="campo"
                required
                maxLength={50}
                autoComplete="off"
                placeholder="Ex.: 100"
                value={formulario.numero}
                disabled={salvando}
                onChange={(event) => setFormulario({ ...formulario, numero: event.target.value })}
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold">Onde o cartão está agora</span>
              <select
                className="campo"
                value={formulario.localizacaoAtualId}
                disabled={salvando}
                onChange={(event) => setFormulario({ ...formulario, localizacaoAtualId: event.target.value })}
              >
                <option value="">Sem localização definida</option>
                {unidades.map((unidade) => (
                  <option key={unidade.id} value={unidade.id}>{unidade.nome}</option>
                ))}
              </select>
            </label>
          </div>

          <button type="submit" disabled={salvando} className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-sky-400 px-5 font-bold text-slate-950 hover:bg-sky-300 sm:w-auto">
            {salvando && <span className="spinner" aria-hidden="true" />}
            {salvando ? 'Cadastrando...' : 'Cadastrar cartão'}
          </button>
        </form>
      )}

      <section className="space-y-3">
        <label className="relative block">
          <span className="sr-only">Buscar pelo número do cartão</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={19} aria-hidden="true" />
          <input
            className="campo pl-11"
            type="search"
            inputMode="search"
            autoComplete="off"
            placeholder="Buscar pelo número do cartão"
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
          />
        </label>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Filtrar por tipo">
          {filtros.map((filtro) => (
            <button
              key={filtro.valor || 'todos'}
              type="button"
              aria-pressed={tipo === filtro.valor}
              onClick={() => setTipo(filtro.valor)}
              className={`min-h-11 rounded-2xl border px-3 text-sm font-bold transition ${
                tipo === filtro.valor
                  ? 'border-sky-300 bg-sky-400/15 text-sky-100'
                  : 'border-white/10 bg-white/[.04] text-slate-300 hover:bg-white/5'
              }`}
            >
              {filtro.rotulo}
            </button>
          ))}
        </div>
      </section>

      <section aria-live="polite">
        {carregando ? (
          <div className="grid min-h-40 place-items-center rounded-3xl border border-white/10 bg-white/[.045]">
            <span className="spinner" aria-label="Carregando cartões" />
          </div>
        ) : cartoes.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/15 bg-white/[.03] p-6 text-center">
            <p className="font-bold">Nenhum cartão encontrado</p>
            <p className="mt-1 text-sm text-slate-400">
              {busca || tipo ? 'Confira a busca e o filtro de tipo.' : 'Cadastre o primeiro cartão pelo botão Novo cartão.'}
            </p>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {cartoes.map((cartao) => {
              const Icone = cartao.tipo === 'CJ' ? Gem : Watch;
              return (
                <li key={cartao.id}>
                  <Link
                    to={`/cartoes/${cartao.id}`}
                    className="flex min-h-32 gap-4 rounded-3xl border border-white/10 bg-white/[.045] p-5 transition hover:border-sky-300/30 hover:bg-white/[.065]"
                  >
                    <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-sky-400/12 text-sky-200">
                      <Icone size={23} aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-extrabold tracking-tight">{cartao.tipo} {cartao.numero}</h2>
                        <span className="rounded-full bg-sky-400/10 px-2.5 py-1 text-[11px] font-bold text-sky-200">
                          {rotulosStatusCartao[cartao.statusAtual] || cartao.statusAtual}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-400">{rotulosTipo[cartao.tipo]}</p>
                      <p className="mt-3 flex items-center gap-1.5 text-sm text-slate-300">
                        <MapPin size={15} aria-hidden="true" />
                        {cartao.localizacaoAtual?.nome || 'Sem localização definida'}
                      </p>
                      <p className="mt-1 flex items-start gap-1.5 text-sm text-slate-400">
                        <Wrench className="mt-0.5 shrink-0" size={15} aria-hidden="true" />
                        <span className="line-clamp-2">
                          {cartao.servicoAtivo ? cartao.servicoAtivo.descricao : 'Sem serviço ativo'}
                        </span>
                      </p>
                    </div>
                    <ChevronRight className="mt-1 shrink-0 text-slate-500" size={20} aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
