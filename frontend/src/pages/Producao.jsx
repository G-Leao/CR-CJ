import { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, Gem, HandHeart, MapPin, Play, Watch } from 'lucide-react';
import { api } from '../services/api.js';
import { rotulosTipo } from '../utils/cartoes.js';

// Fase 6: filas de producao, pronto e entrega. Cada fila tem a acao da
// etapa; enquanto uma linha salva, os controles dela ficam
// desabilitados com spinner.
const filas = [
  {
    chave: 'recebidos',
    titulo: 'Recebidos',
    descricao: 'Chegaram na unidade e aguardam entrar em produção.',
    acao: 'INICIAR_PRODUCAO',
    rotuloAcao: 'Iniciar produção',
    IconeAcao: Play,
  },
  {
    chave: 'emProducao',
    titulo: 'Em produção',
    descricao: 'Serviço em andamento na unidade.',
    acao: 'MARCAR_PRONTO',
    rotuloAcao: 'Marcar pronto',
    IconeAcao: BadgeCheck,
  },
  {
    chave: 'prontos',
    titulo: 'Prontos',
    descricao: 'Prontos para entrega. Entregar conclui o serviço.',
    acao: 'ENTREGAR',
    rotuloAcao: 'Entregar',
    IconeAcao: HandHeart,
  },
];

export default function Producao() {
  const [dadosFilas, setDadosFilas] = useState({ recebidos: [], emProducao: [], prontos: [] });
  const [salvandoId, setSalvandoId] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      setDadosFilas(await api('/producao/filas'));
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function avancar(cartao, fila) {
    setErro('');
    setSucesso('');
    setSalvandoId(cartao.id);
    try {
      const dados = await api(`/cartoes/${cartao.id}/producao`, {
        method: 'POST',
        body: JSON.stringify({ acao: fila.acao }),
      });
      setSucesso(
        `Cartão ${dados.cartao.tipo} ${dados.cartao.numero}: ${fila.rotuloAcao.toLowerCase()} registrado.`,
      );
      await carregar();
    } catch (error) {
      setErro(error.message);
    } finally {
      setSalvandoId('');
    }
  }

  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-[.22em] text-[#a97c2f]">Fase 6 · Produção, pronto e entrega</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Produção e entrega</h1>
        <p className="mt-2 max-w-2xl leading-relaxed text-neutral-500">
          Filas na ordem do fluxo. Iniciar a produção coloca o serviço em andamento e a
          entrega conclui o serviço, sempre com registro no histórico do cartão.
        </p>
      </section>

      {erro && <p role="alert" className="rounded-md border border-red-700/25 bg-red-700/5 px-4 py-3 text-sm text-red-700">{erro}</p>}
      {sucesso && <p role="status" className="rounded-md border border-emerald-800/25 bg-emerald-800/10 px-4 py-3 text-sm text-emerald-800">{sucesso}</p>}

      {carregando ? (
        <p className="flex items-center gap-3 text-sm text-neutral-500"><span className="spinner" aria-hidden="true" /> Carregando filas...</p>
      ) : (
        filas.map((fila) => (
          <section key={fila.chave} className="rounded-lg border border-neutral-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-bold">{fila.titulo}</h2>
                <p className="mt-0.5 text-sm text-neutral-500">{fila.descricao}</p>
              </div>
              <span className="rounded-full bg-[#0b3d2e]/5 px-3 py-1 text-xs font-bold text-[#0b3d2e]">
                {dadosFilas[fila.chave].length}
              </span>
            </div>
            {dadosFilas[fila.chave].length === 0 ? (
              <p className="mt-4 text-sm text-neutral-500">Nenhum cartão nesta fila.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {dadosFilas[fila.chave].map((cartao) => {
                  const Icone = cartao.tipo === 'CJ' ? Gem : Watch;
                  const salvando = salvandoId === cartao.id;
                  return (
                    <li
                      key={cartao.id}
                      className="flex flex-wrap items-center gap-4 rounded-md border border-neutral-200 bg-neutral-50 p-4"
                    >
                      <span className="grid size-11 shrink-0 place-items-center rounded-md bg-[#0b3d2e]/5 text-[#0b3d2e]">
                        <Icone size={21} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold">{cartao.tipo} {cartao.numero}</span>
                        <span className="mt-0.5 block truncate text-sm text-neutral-500">
                          {rotulosTipo[cartao.tipo]}
                          {cartao.servicoAtivo ? ` · ${cartao.servicoAtivo.descricao}` : ''}
                        </span>
                        <span className="mt-0.5 flex items-center gap-1 text-xs text-neutral-500">
                          <MapPin size={13} aria-hidden="true" />
                          {cartao.localizacaoAtual?.nome || 'Sem localização'}
                        </span>
                      </span>
                      <button
                        type="button"
                        disabled={salvando}
                        onClick={() => avancar(cartao, fila)}
                        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-neutral-900 px-5 font-bold text-white hover:bg-neutral-700 sm:w-auto"
                      >
                        {salvando ? <span className="spinner" aria-hidden="true" /> : <fila.IconeAcao size={19} aria-hidden="true" />}
                        {salvando ? 'Salvando...' : fila.rotuloAcao}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ))
      )}
    </div>
  );
}
