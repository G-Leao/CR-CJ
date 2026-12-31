import { useCallback, useEffect, useState } from 'react';
import { Gem, MapPin, PackageCheck, Watch } from 'lucide-react';
import { api } from '../services/api.js';
import { formatarData, rotulosTipo } from '../utils/cartoes.js';

// Fase 5: fila de confirmacao de recebimento. Cada linha confirma a
// chegada no destino esperado do envio; enquanto uma linha salva,
// todos os controles dela ficam desabilitados com spinner.
export default function Recebimentos() {
  const [pendentes, setPendentes] = useState([]);
  const [unidades, setUnidades] = useState([]);
  const [destinoId, setDestinoId] = useState('');
  const [confirmandoId, setConfirmandoId] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const consulta = destinoId ? `?destinoId=${destinoId}` : '';
      const dados = await api(`/recebimentos/pendentes${consulta}`);
      setPendentes(dados.pendentes);
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }, [destinoId]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  useEffect(() => {
    api('/unidades')
      .then((dados) => setUnidades(dados.unidades))
      .catch((error) => setErro(error.message));
  }, []);

  async function confirmar(pendente) {
    setErro('');
    setSucesso('');
    setConfirmandoId(pendente.cartao.id);
    try {
      const dados = await api(`/cartoes/${pendente.cartao.id}/recebimento`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setSucesso(
        `Recebimento do cartão ${dados.cartao.tipo} ${dados.cartao.numero} confirmado em ${dados.cartao.localizacaoAtual?.nome || 'destino'}.`,
      );
      await carregar();
    } catch (error) {
      setErro(error.message);
    } finally {
      setConfirmandoId('');
    }
  }

  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-[.22em] text-[#a97c2f]">Fase 5 · Recebimentos</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Confirmar recebimento</h1>
        <p className="mt-2 max-w-2xl leading-relaxed text-neutral-500">
          Cartões em trânsito aguardando confirmação na unidade de destino. Ao confirmar, a
          localização passa a ser o destino e o registro fica no histórico do cartão.
        </p>
      </section>

      {erro && <p role="alert" className="rounded-md border border-red-700/25 bg-red-700/5 px-4 py-3 text-sm text-red-700">{erro}</p>}
      {sucesso && <p role="status" className="rounded-md border border-emerald-800/25 bg-emerald-800/10 px-4 py-3 text-sm text-emerald-800">{sucesso}</p>}

      <label className="block max-w-sm">
        <span className="mb-2 block text-sm font-semibold">Filtrar por destino esperado</span>
        <select
          className="campo"
          value={destinoId}
          onChange={(event) => setDestinoId(event.target.value)}
          disabled={Boolean(confirmandoId)}
        >
          <option value="">Todos os destinos</option>
          {unidades.map((unidade) => (
            <option key={unidade.id} value={unidade.id}>{unidade.nome}</option>
          ))}
        </select>
      </label>

      {carregando ? (
        <p className="flex items-center gap-3 text-sm text-neutral-500"><span className="spinner" aria-hidden="true" /> Carregando pendentes...</p>
      ) : pendentes.length === 0 ? (
        <section className="rounded-lg border border-neutral-200 bg-white p-5 text-sm text-neutral-500">
          Nenhum cartão em trânsito aguardando recebimento neste filtro.
        </section>
      ) : (
        <ul className="space-y-3">
          {pendentes.map((pendente) => {
            const { cartao, envio, destinoEsperado } = pendente;
            const Icone = cartao.tipo === 'CJ' ? Gem : Watch;
            const salvando = confirmandoId === cartao.id;
            return (
              <li
                key={cartao.id}
                className="flex flex-wrap items-center gap-4 rounded-lg border border-neutral-200 bg-white p-5"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-md bg-[#0b3d2e]/5 text-[#0b3d2e]">
                  <Icone size={23} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-extrabold">{cartao.tipo} {cartao.numero}</span>
                  <span className="mt-1 block text-sm text-neutral-500">
                    {rotulosTipo[cartao.tipo]}
                    {cartao.servicoAtivo ? ` · ${cartao.servicoAtivo.descricao}` : ''}
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-neutral-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={13} aria-hidden="true" />
                      {envio?.origem?.nome || cartao.localizacaoAtual?.nome || 'Origem'} para {destinoEsperado?.nome || 'destino não informado'}
                    </span>
                    {envio?.criadoEm && <span>Enviado em {formatarData(envio.criadoEm)}</span>}
                    {envio?.usuario?.nome && <span>por {envio.usuario.nome}</span>}
                  </span>
                </span>
                <button
                  type="button"
                  disabled={salvando}
                  onClick={() => confirmar(pendente)}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-neutral-900 px-5 font-bold text-white hover:bg-neutral-700 sm:w-auto"
                >
                  {salvando ? <span className="spinner" aria-hidden="true" /> : <PackageCheck size={19} aria-hidden="true" />}
                  {salvando ? 'Confirmando...' : 'Confirmar recebimento'}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
