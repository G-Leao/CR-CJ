import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, CalendarClock, Gem, MapPin, Plus, UserRound, Watch, Wrench, X } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../services/api.js';
import {
  formatarData,
  rotulosStatusCartao,
  rotulosStatusServico,
  rotulosTipo,
} from '../utils/cartoes.js';

export default function CardDetail() {
  const { id } = useParams();
  const [cartao, setCartao] = useState(null);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [formulario, setFormulario] = useState({ descricao: '', observacao: '' });
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const dados = await api(`/cartoes/${id}`);
      setCartao(dados.cartao);
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }, [id]);

  useEffect(() => { carregar(); }, [carregar]);

  async function salvarServico(event) {
    event.preventDefault();
    setSalvando(true);
    setErro('');
    setSucesso('');
    try {
      await api(`/cartoes/${id}/servicos`, {
        method: 'POST',
        body: JSON.stringify({
          descricao: formulario.descricao.trim(),
          observacao: formulario.observacao.trim() || null,
        }),
      });
      setFormulario({ descricao: '', observacao: '' });
      setMostrarFormulario(false);
      setSucesso('Serviço registrado neste cartão.');
      await carregar();
    } catch (error) {
      setErro(error.message);
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) {
    return (
      <div className="grid min-h-56 place-items-center rounded-3xl border border-white/10 bg-white/[.045]">
        <span className="spinner" aria-label="Carregando detalhes do cartão" />
      </div>
    );
  }

  if (!cartao) {
    return (
      <div className="space-y-5">
        <Link to="/cartoes" className="inline-flex min-h-11 items-center gap-2 font-semibold text-sky-200">
          <ArrowLeft size={18} aria-hidden="true" /> Voltar para cartões
        </Link>
        <p role="alert" className="rounded-2xl border border-red-400/25 bg-red-400/10 px-4 py-3 text-sm text-red-200">
          {erro || 'Cartão não encontrado.'}
        </p>
      </div>
    );
  }

  const Icone = cartao.tipo === 'CJ' ? Gem : Watch;
  const encerrado = cartao.statusAtual === 'ENTREGUE' || cartao.statusAtual === 'CANCELADO';
  const podeRegistrarServico = !encerrado && !cartao.servicoAtivo;

  return (
    <div className="space-y-6">
      <Link to="/cartoes" className="inline-flex min-h-11 items-center gap-2 font-semibold text-sky-200">
        <ArrowLeft size={18} aria-hidden="true" /> Voltar para cartões
      </Link>

      {erro && <p role="alert" className="rounded-2xl border border-red-400/25 bg-red-400/10 px-4 py-3 text-sm text-red-200">{erro}</p>}
      {sucesso && <p role="status" className="rounded-2xl border border-emerald-400/25 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">{sucesso}</p>}

      <section className="rounded-3xl border border-white/10 bg-white/[.045] p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-sky-400 text-slate-950">
            <Icone size={27} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[.22em] text-sky-300">{rotulosTipo[cartao.tipo]}</p>
            <h1 className="mt-1 break-words text-3xl font-extrabold tracking-tight">{cartao.tipo} {cartao.numero}</h1>
            <span className="mt-3 inline-flex rounded-full bg-sky-400/10 px-3 py-1 text-xs font-bold text-sky-200">
              {rotulosStatusCartao[cartao.statusAtual] || cartao.statusAtual}
            </span>
          </div>
        </div>

        <dl className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-slate-950/35 p-4">
            <dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <MapPin size={15} aria-hidden="true" /> Localização atual
            </dt>
            <dd className="mt-2 font-bold">{cartao.localizacaoAtual?.nome || 'Sem localização definida'}</dd>
          </div>
          <div className="rounded-2xl border border-white/10 bg-slate-950/35 p-4">
            <dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <UserRound size={15} aria-hidden="true" /> Cadastrado por
            </dt>
            <dd className="mt-2 font-bold">{cartao.criadoPor?.nome || 'Não informado'}</dd>
          </div>
          <div className="rounded-2xl border border-white/10 bg-slate-950/35 p-4">
            <dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <CalendarClock size={15} aria-hidden="true" /> Cadastro
            </dt>
            <dd className="mt-2 font-bold">{formatarData(cartao.criadoEm)}</dd>
          </div>
        </dl>
        <p className="mt-4 text-sm leading-relaxed text-slate-400">
          Status e localização são informações separadas: o status mostra a etapa do cartão e a localização mostra onde ele está fisicamente.
        </p>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight">Serviços</h2>
            <p className="mt-1 text-sm text-slate-400">
              {cartao.servicos.length === 1 ? '1 serviço registrado.' : `${cartao.servicos.length} serviços registrados.`}
            </p>
          </div>
          {podeRegistrarServico && (
            <button
              type="button"
              onClick={() => { setMostrarFormulario(true); setErro(''); setSucesso(''); }}
              className="flex min-h-12 items-center gap-2 rounded-2xl bg-sky-400 px-5 font-bold text-slate-950 hover:bg-sky-300"
            >
              <Plus size={19} aria-hidden="true" /> Registrar serviço
            </button>
          )}
        </div>

        {cartao.servicoAtivo && (
          <p className="rounded-2xl border border-amber-300/25 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
            Este cartão já possui um serviço ativo. Um novo serviço poderá ser registrado quando o atual for concluído ou cancelado.
          </p>
        )}
        {encerrado && (
          <p className="rounded-2xl border border-white/10 bg-white/[.04] px-4 py-3 text-sm text-slate-300">
            Cartão entregue ou cancelado não recebe novo serviço.
          </p>
        )}

        {mostrarFormulario && podeRegistrarServico && (
          <form onSubmit={salvarServico} className="rounded-3xl border border-sky-300/20 bg-white/[.055] p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h3 className="text-lg font-bold">Novo serviço</h3>
              <button type="button" disabled={salvando} onClick={() => setMostrarFormulario(false)} className="grid size-10 place-items-center rounded-xl border border-white/10" aria-label="Fechar formulário">
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold">Descrição do serviço</span>
              <input
                className="campo"
                required
                minLength={3}
                maxLength={500}
                placeholder={cartao.tipo === 'CJ' ? 'Ex.: Soldagem e polimento' : 'Ex.: Revisão e troca de bateria'}
                value={formulario.descricao}
                disabled={salvando}
                onChange={(event) => setFormulario({ ...formulario, descricao: event.target.value })}
              />
            </label>
            <label className="mt-4 block">
              <span className="mb-2 block text-sm font-semibold">Observação (opcional)</span>
              <textarea
                className="campo min-h-28 resize-y"
                maxLength={2000}
                placeholder="Detalhes internos do serviço, sem dados comerciais do cliente."
                value={formulario.observacao}
                disabled={salvando}
                onChange={(event) => setFormulario({ ...formulario, observacao: event.target.value })}
              />
            </label>
            <button type="submit" disabled={salvando} className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-sky-400 px-5 font-bold text-slate-950 hover:bg-sky-300 sm:w-auto">
              {salvando && <span className="spinner" aria-hidden="true" />}
              {salvando ? 'Registrando...' : 'Registrar serviço'}
            </button>
          </form>
        )}

        {cartao.servicos.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/15 bg-white/[.03] p-6 text-center">
            <Wrench className="mx-auto text-slate-500" size={26} aria-hidden="true" />
            <p className="mt-3 font-bold">Nenhum serviço registrado</p>
            <p className="mt-1 text-sm text-slate-400">Registre o serviço vinculado a este cartão antes de qualquer envio futuro.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {cartao.servicos.map((servico) => (
              <li key={servico.id} className="rounded-3xl border border-white/10 bg-white/[.045] p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h3 className="min-w-0 flex-1 break-words font-bold">{servico.descricao}</h3>
                  <span className="rounded-full bg-sky-400/10 px-2.5 py-1 text-[11px] font-bold text-sky-200">
                    {rotulosStatusServico[servico.status] || servico.status}
                  </span>
                </div>
                {servico.observacao && (
                  <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-300">{servico.observacao}</p>
                )}
                <p className="mt-4 text-xs text-slate-500">
                  Registrado por {servico.criadoPor?.nome || 'usuário não informado'} em {formatarData(servico.criadoEm)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
