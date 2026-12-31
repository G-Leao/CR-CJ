import { History, LoaderCircle, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.js';
import { formatarData, rotulosAcao, rotulosStatusCartao } from '../utils/cartoes.js';

export default function Historico() {
  const [itens, setItens] = useState([]);
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [unidades, setUnidades] = useState([]);
  const [filtros, setFiltros] = useState({ busca: '', tipo: '', acao: '', unidadeId: '', de: '', ate: '' });
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const carregar = useCallback(async (paginaPedida = 1, filtrosAtuais = filtros) => {
    setCarregando(true);
    setErro('');
    try {
      const params = new URLSearchParams({ pagina: String(paginaPedida), limite: '30' });
      Object.entries(filtrosAtuais).forEach(([chave, valor]) => {
        if (valor) params.set(chave, chave === 'ate' ? `${valor}T23:59:59` : valor);
      });
      const dados = await api(`/historico?${params.toString()}`);
      setItens(dados.itens);
      setTotal(dados.total);
      setPagina(dados.pagina);
      setTotalPaginas(dados.totalPaginas);
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    carregar(1);
    api('/unidades').then((dados) => setUnidades(dados.unidades || dados)).catch(() => {});
  }, [carregar]);

  function aplicar(evento) {
    evento.preventDefault();
    carregar(1, filtros);
  }

  const campo = (chave) => ({
    value: filtros[chave],
    onChange: (evento) => setFiltros((atual) => ({ ...atual, [chave]: evento.target.value })),
  });

  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-[.22em] text-[#a97c2f]">Histórico</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Tudo que aconteceu</h1>
        <p className="mt-2 max-w-2xl leading-relaxed text-neutral-500">
          Cada movimentação registrada, com quem fez, quando fez, de onde saiu e para onde foi.
          Registro de histórico não se edita nem se apaga.
        </p>
      </section>

      <form onSubmit={aplicar} className="grid gap-3 rounded-lg border border-neutral-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-neutral-500">Buscar pelo número</span>
          <input className="campo" placeholder="Ex.: 100" {...campo('busca')} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-neutral-500">Tipo</span>
          <select className="campo" {...campo('tipo')}>
            <option value="">CJ e CR</option>
            <option value="CJ">CJ, Cartão Joia</option>
            <option value="CR">CR, Cartão Relógio</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-neutral-500">Ação</span>
          <select className="campo" {...campo('acao')}>
            <option value="">Todas as ações</option>
            {Object.entries(rotulosAcao).map(([valor, rotulo]) => (
              <option key={valor} value={valor}>{rotulo}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-neutral-500">Unidade de origem ou destino</span>
          <select className="campo" {...campo('unidadeId')}>
            <option value="">Todas as unidades</option>
            {unidades.map((unidade) => (
              <option key={unidade.id} value={unidade.id}>{unidade.nome}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-neutral-500">De</span>
          <input type="date" className="campo" {...campo('de')} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-neutral-500">Até</span>
          <input type="date" className="campo" {...campo('ate')} />
        </label>
        <button type="submit" disabled={carregando} className="flex min-h-12 items-center justify-center gap-2 rounded-md bg-neutral-900 px-5 font-extrabold text-white disabled:opacity-60 sm:col-span-2 lg:col-span-3">
          {carregando ? <LoaderCircle className="animate-spin" size={19} aria-hidden="true" /> : <Search size={19} aria-hidden="true" />}
          Filtrar histórico
        </button>
      </form>

      {erro && <p className="rounded-md border border-red-700/25 bg-red-700/5 p-4 text-sm text-red-700">{erro}</p>}

      <section className="space-y-3" aria-live="polite">
        <p className="flex items-center gap-2 text-sm font-bold text-neutral-500">
          <History size={17} aria-hidden="true" /> {total} registro{total === 1 ? '' : 's'} encontrado{total === 1 ? '' : 's'}
        </p>
        {!carregando && itens.length === 0 && (
          <p className="rounded-lg border border-neutral-200 bg-white p-6 text-neutral-500">Nenhuma movimentação com esses filtros.</p>
        )}
        {itens.map((item) => (
          <article key={item.id} className="rounded-lg border border-neutral-200 bg-white p-4">
            <div className="flex flex-wrap items-center gap-2">
              {item.cartao && (
                <Link to={`/cartoes/${item.cartao.id}`} className="rounded-full bg-[#0b3d2e]/5 px-3 py-1 text-sm font-extrabold text-[#0b3d2e]">
                  {item.cartao.tipo} {item.cartao.numero}
                </Link>
              )}
              <span className="font-bold">{rotulosAcao[item.acao] || item.acao}</span>
              <span className="text-sm text-neutral-500">
                {item.statusAnterior ? `${rotulosStatusCartao[item.statusAnterior]} para ` : ''}
                {rotulosStatusCartao[item.statusNovo] || item.statusNovo}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-neutral-500">
              {item.origem?.nome || 'Sem origem'} para {item.destino?.nome || 'sem destino'} · {item.usuario?.nome || 'Usuário'} · {formatarData(item.criadoEm)}
            </p>
            {item.observacao && <p className="mt-1 text-sm text-neutral-600">{item.observacao}</p>}
          </article>
        ))}
      </section>

      {totalPaginas > 1 && (
        <nav className="flex items-center justify-between gap-3" aria-label="Paginação do histórico">
          <button type="button" disabled={carregando || pagina <= 1} onClick={() => carregar(pagina - 1)} className="min-h-12 rounded-md border border-neutral-200 px-5 font-bold disabled:opacity-50">Anterior</button>
          <span className="text-sm font-bold text-neutral-500">Página {pagina} de {totalPaginas}</span>
          <button type="button" disabled={carregando || pagina >= totalPaginas} onClick={() => carregar(pagina + 1)} className="min-h-12 rounded-md border border-neutral-200 px-5 font-bold disabled:opacity-50">Próxima</button>
        </nav>
      )}
    </div>
  );
}
