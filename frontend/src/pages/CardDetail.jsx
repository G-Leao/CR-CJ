import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRightLeft, CalendarClock, Gem, History, MapPin, Plus, UserRound, Watch, Wrench, X } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../services/api.js';
import {
  formatarData,
  rotulosAcao,
  rotulosStatusCartao,
  rotulosStatusServico,
  rotulosTipo,
  transicoesPermitidas,
} from '../utils/cartoes.js';

export default function CardDetail() {
  const { id } = useParams();
  const [cartao, setCartao] = useState(null);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [formulario, setFormulario] = useState({ descricao: '', observacao: '' });
  const [unidades, setUnidades] = useState([]);
  const [mostrarMovimentacao, setMostrarMovimentacao] = useState(false);
  const [movimento, setMovimento] = useState({ statusNovo: '', destinoId: '', observacao: '' });
  const [movimentando, setMovimentando] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const [dados, listaUnidades] = await Promise.all([
        api(`/cartoes/${id}`),
        api('/unidades').catch(() => ({ unidades: [] })),
      ]);
      setCartao(dados.cartao);
      setUnidades(listaUnidades.unidades || []);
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

  async function salvarMovimentacao(event) {
    event.preventDefault();
    setMovimentando(true);
    setErro('');
    setSucesso('');
    try {
      const somenteLocalizacao = movimento.statusNovo === '__LOCALIZACAO__';
      await api(`/cartoes/${id}/movimentacoes`, {
        method: 'POST',
        body: JSON.stringify({
          statusNovo: somenteLocalizacao ? cartao.statusAtual : movimento.statusNovo,
          destinoId: movimento.destinoId || null,
          observacao: movimento.observacao.trim() || null,
        }),
      });
      setMovimento({ statusNovo: '', destinoId: '', observacao: '' });
      setMostrarMovimentacao(false);
      setSucesso('Movimentação registrada. O registro não pode ser editado nem apagado.');
      await carregar();
    } catch (error) {
      setErro(error.message);
    } finally {
      setMovimentando(false);
    }
  }

  if (carregando) {
    return (
      <div className="grid min-h-56 place-items-center rounded-lg border border-neutral-200 bg-white">
        <span className="spinner" aria-label="Carregando detalhes do cartão" />
      </div>
    );
  }

  if (!cartao) {
    return (
      <div className="space-y-5">
        <Link to="/cartoes" className="inline-flex min-h-11 items-center gap-2 font-semibold text-[#0b3d2e]">
          <ArrowLeft size={18} aria-hidden="true" /> Voltar para cartões
        </Link>
        <p role="alert" className="rounded-md border border-red-700/25 bg-red-700/5 px-4 py-3 text-sm text-red-700">
          {erro || 'Cartão não encontrado.'}
        </p>
      </div>
    );
  }

  const Icone = cartao.tipo === 'CJ' ? Gem : Watch;
  const encerrado = cartao.statusAtual === 'ENTREGUE' || cartao.statusAtual === 'CANCELADO';
  const podeRegistrarServico = !encerrado && !cartao.servicoAtivo;
  const proximosStatus = transicoesPermitidas[cartao.statusAtual] || [];
  const podeMudarLocalizacao = !encerrado && cartao.statusAtual !== 'EM_TRANSITO';
  const precisaDestino = movimento.statusNovo === 'EM_TRANSITO' || movimento.statusNovo === '__LOCALIZACAO__';
  const destinoOpcional = movimento.statusNovo === 'RECEBIDO';
  const movimentacoes = cartao.movimentacoes || [];

  return (
    <div className="space-y-6">
      <Link to="/cartoes" className="inline-flex min-h-11 items-center gap-2 font-semibold text-[#0b3d2e]">
        <ArrowLeft size={18} aria-hidden="true" /> Voltar para cartões
      </Link>

      {erro && <p role="alert" className="rounded-md border border-red-700/25 bg-red-700/5 px-4 py-3 text-sm text-red-700">{erro}</p>}
      {sucesso && <p role="status" className="rounded-md border border-emerald-800/25 bg-emerald-800/10 px-4 py-3 text-sm text-emerald-800">{sucesso}</p>}

      <section className="rounded-lg border border-neutral-200 bg-white p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <div className="grid size-14 shrink-0 place-items-center rounded-md bg-neutral-900 text-white">
            <Icone size={27} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[.22em] text-[#a97c2f]">{rotulosTipo[cartao.tipo]}</p>
            <h1 className="mt-1 break-words text-3xl font-extrabold tracking-tight">{cartao.tipo} {cartao.numero}</h1>
            <span className="mt-3 inline-flex rounded-full bg-[#0b3d2e]/5 px-3 py-1 text-xs font-bold text-[#0b3d2e]">
              {rotulosStatusCartao[cartao.statusAtual] || cartao.statusAtual}
            </span>
          </div>
        </div>

        <dl className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-md border border-neutral-200 bg-neutral-50 p-4">
            <dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-500">
              <MapPin size={15} aria-hidden="true" /> Localização atual
            </dt>
            <dd className="mt-2 font-bold">{cartao.localizacaoAtual?.nome || 'Sem localização definida'}</dd>
          </div>
          <div className="rounded-md border border-neutral-200 bg-neutral-50 p-4">
            <dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-500">
              <UserRound size={15} aria-hidden="true" /> Cadastrado por
            </dt>
            <dd className="mt-2 font-bold">{cartao.criadoPor?.nome || 'Não informado'}</dd>
          </div>
          <div className="rounded-md border border-neutral-200 bg-neutral-50 p-4">
            <dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-500">
              <CalendarClock size={15} aria-hidden="true" /> Cadastro
            </dt>
            <dd className="mt-2 font-bold">{formatarData(cartao.criadoEm)}</dd>
          </div>
        </dl>
        <p className="mt-4 text-sm leading-relaxed text-neutral-500">
          Status e localização são informações separadas: o status mostra a etapa do cartão e a localização mostra onde ele está fisicamente.
        </p>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight">Serviços</h2>
            <p className="mt-1 text-sm text-neutral-500">
              {cartao.servicos.length === 1 ? '1 serviço registrado.' : `${cartao.servicos.length} serviços registrados.`}
            </p>
          </div>
          {podeRegistrarServico && (
            <button
              type="button"
              onClick={() => { setMostrarFormulario(true); setErro(''); setSucesso(''); }}
              className="flex min-h-12 items-center gap-2 rounded-md bg-neutral-900 px-5 font-bold text-white hover:bg-neutral-700"
            >
              <Plus size={19} aria-hidden="true" /> Registrar serviço
            </button>
          )}
        </div>

        {cartao.servicoAtivo && (
          <p className="rounded-md border border-[#a97c2f]/30 bg-[#a97c2f]/10 px-4 py-3 text-sm text-[#8a621f]">
            Este cartão já possui um serviço ativo. Um novo serviço poderá ser registrado quando o atual for concluído ou cancelado.
          </p>
        )}
        {encerrado && (
          <p className="rounded-md border border-neutral-200 bg-white/[.04] px-4 py-3 text-sm text-neutral-600">
            Cartão entregue ou cancelado não recebe novo serviço.
          </p>
        )}

        {mostrarFormulario && podeRegistrarServico && (
          <form onSubmit={salvarServico} className="rounded-lg border border-[#a97c2f]/30 bg-white p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h3 className="text-lg font-bold">Novo serviço</h3>
              <button type="button" disabled={salvando} onClick={() => setMostrarFormulario(false)} className="grid size-10 place-items-center rounded-xl border border-neutral-200" aria-label="Fechar formulário">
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
            <button type="submit" disabled={salvando} className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-neutral-900 px-5 font-bold text-white hover:bg-neutral-700 sm:w-auto">
              {salvando && <span className="spinner" aria-hidden="true" />}
              {salvando ? 'Registrando...' : 'Registrar serviço'}
            </button>
          </form>
        )}

        {cartao.servicos.length === 0 ? (
          <div className="rounded-lg border border-dashed border-neutral-300 bg-white/[.03] p-6 text-center">
            <Wrench className="mx-auto text-neutral-500" size={26} aria-hidden="true" />
            <p className="mt-3 font-bold">Nenhum serviço registrado</p>
            <p className="mt-1 text-sm text-neutral-500">Registre o serviço vinculado a este cartão antes de qualquer envio futuro.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {cartao.servicos.map((servico) => (
              <li key={servico.id} className="rounded-lg border border-neutral-200 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h3 className="min-w-0 flex-1 break-words font-bold">{servico.descricao}</h3>
                  <span className="rounded-full bg-[#0b3d2e]/5 px-2.5 py-1 text-[11px] font-bold text-[#0b3d2e]">
                    {rotulosStatusServico[servico.status] || servico.status}
                  </span>
                </div>
                {servico.observacao && (
                  <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-neutral-600">{servico.observacao}</p>
                )}
                <p className="mt-4 text-xs text-neutral-500">
                  Registrado por {servico.criadoPor?.nome || 'usuário não informado'} em {formatarData(servico.criadoEm)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight">Movimentações</h2>
            <p className="mt-1 text-sm text-neutral-500">
              {movimentacoes.length === 1 ? '1 movimentação registrada.' : `${movimentacoes.length} movimentações registradas.`}
              {' '}Registro permanente, sem edição nem exclusão.
            </p>
          </div>
          {(proximosStatus.length > 0 || podeMudarLocalizacao) && (
            <button
              type="button"
              onClick={() => { setMostrarMovimentacao(true); setErro(''); setSucesso(''); }}
              className="flex min-h-12 items-center gap-2 rounded-md bg-neutral-900 px-5 font-bold text-white hover:bg-neutral-700"
            >
              <ArrowRightLeft size={19} aria-hidden="true" /> Movimentar cartão
            </button>
          )}
        </div>

        {mostrarMovimentacao && (
          <form onSubmit={salvarMovimentacao} className="rounded-lg border border-[#a97c2f]/30 bg-white p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h3 className="text-lg font-bold">Nova movimentação</h3>
              <button type="button" disabled={movimentando} onClick={() => setMostrarMovimentacao(false)} className="grid size-10 place-items-center rounded-xl border border-neutral-200" aria-label="Fechar formulário">
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold">O que vai acontecer com o cartão?</span>
              <select
                className="campo"
                required
                value={movimento.statusNovo}
                disabled={movimentando}
                onChange={(event) => setMovimento({ ...movimento, statusNovo: event.target.value, destinoId: '' })}
              >
                <option value="">Selecione</option>
                {proximosStatus.map((status) => (
                  <option key={status} value={status}>
                    {rotulosStatusCartao[status] || status}
                  </option>
                ))}
                {podeMudarLocalizacao && (
                  <option value="__LOCALIZACAO__">Só mudar de unidade, sem trocar o status</option>
                )}
              </select>
            </label>
            {(precisaDestino || destinoOpcional) && (
              <label className="mt-4 block">
                <span className="mb-2 block text-sm font-semibold">
                  {destinoOpcional ? 'Unidade que recebeu (opcional, usa o destino do envio)' : 'Unidade de destino'}
                </span>
                <select
                  className="campo"
                  required={precisaDestino}
                  value={movimento.destinoId}
                  disabled={movimentando}
                  onChange={(event) => setMovimento({ ...movimento, destinoId: event.target.value })}
                >
                  <option value="">{destinoOpcional ? 'Destino do envio' : 'Selecione a unidade'}</option>
                  {unidades
                    .filter((unidade) => !precisaDestino || unidade.id !== cartao.localizacaoAtual?.id)
                    .map((unidade) => (
                      <option key={unidade.id} value={unidade.id}>{unidade.nome}</option>
                    ))}
                </select>
              </label>
            )}
            <label className="mt-4 block">
              <span className="mb-2 block text-sm font-semibold">Observação (opcional)</span>
              <textarea
                className="campo min-h-24 resize-y"
                maxLength={2000}
                placeholder="Ex.: Saiu no malote da tarde, lacre conferido."
                value={movimento.observacao}
                disabled={movimentando}
                onChange={(event) => setMovimento({ ...movimento, observacao: event.target.value })}
              />
            </label>
            <button type="submit" disabled={movimentando} className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-neutral-900 px-5 font-bold text-white hover:bg-neutral-700 sm:w-auto">
              {movimentando && <span className="spinner" aria-hidden="true" />}
              {movimentando ? 'Registrando...' : 'Registrar movimentação'}
            </button>
          </form>
        )}

        {movimentacoes.length === 0 ? (
          <div className="rounded-lg border border-dashed border-neutral-300 bg-white/[.03] p-6 text-center">
            <History className="mx-auto text-neutral-500" size={26} aria-hidden="true" />
            <p className="mt-3 font-bold">Nenhuma movimentação ainda</p>
            <p className="mt-1 text-sm text-neutral-500">Prepare o envio, envie, receba e avance as etapas por aqui. Cada passo fica registrado com usuário, data, origem e destino.</p>
          </div>
        ) : (
          <ol className="space-y-3">
            {movimentacoes.map((movimentacao) => (
              <li key={movimentacao.id} className="rounded-lg border border-neutral-200 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h3 className="font-bold">{rotulosAcao[movimentacao.acao] || movimentacao.acao}</h3>
                  <span className="text-xs text-neutral-500">{formatarData(movimentacao.criadoEm)}</span>
                </div>
                <p className="mt-2 text-sm text-neutral-600">
                  {rotulosStatusCartao[movimentacao.statusAnterior] || movimentacao.statusAnterior || 'Início'}
                  {' → '}
                  {rotulosStatusCartao[movimentacao.statusNovo] || movimentacao.statusNovo}
                  {(movimentacao.origem || movimentacao.destino) && (
                    <> · {movimentacao.origem?.nome || 'Sem origem'} → {movimentacao.destino?.nome || 'Sem destino'}</>
                  )}
                </p>
                {movimentacao.observacao && (
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-neutral-500">{movimentacao.observacao}</p>
                )}
                <p className="mt-3 text-xs text-neutral-500">
                  Por {movimentacao.usuario?.nome || 'usuário não informado'}
                  {movimentacao.servico ? ` · Serviço: ${movimentacao.servico.descricao}` : ''}
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
