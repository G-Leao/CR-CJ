import { useCallback, useEffect, useState } from 'react';
import { CheckSquare, Gem, MapPin, Send, Square, Watch } from 'lucide-react';
import { api } from '../services/api.js';
import { rotulosTipo } from '../utils/cartoes.js';

// Fase 4: envio em lote. Lista apenas cartões aguardando envio, a
// pessoa marca os que vão juntos, escolhe o destino e confirma. O
// back-end grava o lote inteiro ou nada.
export default function Envios() {
  const [cartões, setCartoes] = useState([]);
  const [unidades, setUnidades] = useState([]);
  const [selecionados, setSelecionados] = useState([]);
  const [destinoId, setDestinoId] = useState('');
  const [observacao, setObservacao] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const [dadosCartoes, dadosUnidades] = await Promise.all([
        api('/cartões?status=AGUARDANDO_ENVIO'),
        api('/unidades'),
      ]);
      setCartoes(dadosCartoes.cartões);
      setUnidades(dadosUnidades.unidades);
      setSelecionados((atuais) =>
        atuais.filter((id) => dadosCartoes.cartões.some((cartão) => cartão.id === id)),
      );
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  function alternar(id) {
    setSelecionados((atuais) =>
      atuais.includes(id) ? atuais.filter((item) => item !== id) : [...atuais, id],
    );
  }

  async function enviar(event) {
    event.preventDefault();
    setErro('');
    setSucesso('');
    if (!selecionados.length) {
      setErro('Selecione pelo menos um cartão para enviar.');
      return;
    }
    if (!destinoId) {
      setErro('Escolha a unidade de destino do lote.');
      return;
    }
    setSalvando(true);
    try {
      const dados = await api('/envios/lote', {
        method: 'POST',
        body: JSON.stringify({
          cartaoIds: selecionados,
          destinoId,
          observacao: observacao.trim() || null,
        }),
      });
      const destino = unidades.find((unidade) => unidade.id === destinoId);
      setSucesso(
        `${dados.total} ${dados.total === 1 ? 'cartão enviado' : 'cartões enviados'} para ${destino?.nome || 'o destino'}.`,
      );
      setSelecionados([]);
      setObservacao('');
      await carregar();
    } catch (error) {
      setErro(error.message);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-[.22em] text-[#a97c2f]">Fase 4 · Envios em lote</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Enviar em lote</h1>
        <p className="mt-2 max-w-2xl leading-relaxed text-neutral-500">
          Marque os cartões aguardando envio que vão juntos para a mesma unidade. Se um
          cartão do lote não puder ser enviado, nenhum é enviado.
        </p>
      </section>

      {erro && <p role="alert" className="rounded-md border border-red-700/25 bg-red-700/5 px-4 py-3 text-sm text-red-700">{erro}</p>}
      {sucesso && <p role="status" className="rounded-md border border-emerald-800/25 bg-emerald-800/10 px-4 py-3 text-sm text-emerald-800">{sucesso}</p>}

      <form onSubmit={enviar} className="space-y-4">
        <fieldset disabled={salvando} className="space-y-4">
          <section className="rounded-lg border border-neutral-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-bold">Aguardando envio</h2>
              <span className="rounded-full bg-[#0b3d2e]/5 px-3 py-1 text-xs font-bold text-[#0b3d2e]">
                {selecionados.length} selecionado{selecionados.length === 1 ? '' : 's'}
              </span>
            </div>
            {carregando ? (
              <p className="mt-4 flex items-center gap-3 text-sm text-neutral-500"><span className="spinner" aria-hidden="true" /> Carregando cartões...</p>
            ) : cartões.length === 0 ? (
              <p className="mt-4 text-sm text-neutral-500">
                Nenhum cartão aguardando envio. Prepare o envio no detalhe do cartão para ele
                aparecer aqui.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {cartões.map((cartão) => {
                  const marcado = selecionados.includes(cartão.id);
                  const Icone = cartão.tipo === 'CJ' ? Gem : Watch;
                  return (
                    <li key={cartão.id}>
                      <button
                        type="button"
                        onClick={() => alternar(cartão.id)}
                        aria-pressed={marcado}
                        className={`flex min-h-16 w-full items-center gap-3 rounded-md border p-4 text-left transition ${
                          marcado
                            ? 'border-[#a97c2f]/50 bg-[#0b3d2e]/5'
                            : 'border-neutral-200 bg-neutral-50 hover:bg-neutral-100'
                        }`}
                      >
                        {marcado ? (
                          <CheckSquare className="shrink-0 text-[#0b3d2e]" size={22} aria-hidden="true" />
                        ) : (
                          <Square className="shrink-0 text-neutral-500" size={22} aria-hidden="true" />
                        )}
                        <Icone className="shrink-0 text-[#0b3d2e]" size={20} aria-hidden="true" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-bold">
                            {cartão.tipo} {cartão.numero}
                          </span>
                          <span className="mt-0.5 flex items-center gap-1 truncate text-xs text-neutral-500">
                            <MapPin size={13} aria-hidden="true" />
                            {cartão.localizacaoAtual?.nome || 'Sem localização'} · {rotulosTipo[cartão.tipo]}
                            {cartão.servicoAtivo ? ` · ${cartão.servicoAtivo.descricao}` : ' · sem serviço ativo'}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="grid gap-4 rounded-lg border border-neutral-200 bg-white p-5 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold">Unidade de destino</span>
              <select
                className="campo"
                value={destinoId}
                onChange={(event) => setDestinoId(event.target.value)}
              >
                <option value="">Escolha o destino</option>
                {unidades.map((unidade) => (
                  <option key={unidade.id} value={unidade.id}>{unidade.nome}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold">Observação do lote</span>
              <input
                className="campo"
                value={observacao}
                onChange={(event) => setObservacao(event.target.value)}
                placeholder="Opcional"
                maxLength={2000}
              />
            </label>
          </section>
        </fieldset>

        <button
          type="submit"
          disabled={salvando || carregando}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-md bg-neutral-900 px-5 font-extrabold text-white hover:bg-neutral-700 sm:w-auto"
        >
          {salvando ? <span className="spinner" aria-hidden="true" /> : <Send size={20} aria-hidden="true" />}
          {salvando ? 'Enviando lote...' : `Enviar ${selecionados.length || ''} em lote`}
        </button>
      </form>
    </div>
  );
}
