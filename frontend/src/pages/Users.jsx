import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Power, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { api } from '../services/api.js';

const formularioVazio = { nome: '', email: '', senha: '', perfil: 'USUARIO', unidadeId: '' };

export default function Users() {
  const { usuario: usuarioAtual } = useAuth();
  const [usuarios, setUsuarios] = useState([]);
  const [unidades, setUnidades] = useState([]);
  const [formulario, setFormulario] = useState(formularioVazio);
  const [editandoId, setEditandoId] = useState(null);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [alterandoId, setAlterandoId] = useState(null);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      const [dadosUsuarios, dadosUnidades] = await Promise.all([api('/usuarios'), api('/unidades')]);
      setUsuarios(dadosUsuarios.usuarios);
      setUnidades(dadosUnidades.unidades);
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  function novo() {
    setEditandoId(null);
    setFormulario(formularioVazio);
    setMostrarFormulario(true);
    setErro(''); setSucesso('');
  }

  function editar(usuario) {
    setEditandoId(usuario.id);
    setFormulario({
      nome: usuario.nome,
      email: usuario.email,
      senha: '',
      perfil: usuario.perfil,
      unidadeId: usuario.unidade?.id || '',
    });
    setMostrarFormulario(true);
    setErro(''); setSucesso('');
  }

  async function salvar(event) {
    event.preventDefault();
    setSalvando(true); setErro(''); setSucesso('');
    try {
      const payload = {
        nome: formulario.nome.trim(),
        email: formulario.email.trim(),
        perfil: formulario.perfil,
        unidadeId: formulario.unidadeId || null,
        ...(formulario.senha ? { senha: formulario.senha } : {}),
      };
      if (editandoId) {
        await api(`/usuarios/${editandoId}`, { method: 'PATCH', body: JSON.stringify(payload) });
        setSucesso('Usuário atualizado.');
      } else {
        await api('/usuarios', { method: 'POST', body: JSON.stringify(payload) });
        setSucesso('Usuário criado.');
      }
      setMostrarFormulario(false);
      setFormulario(formularioVazio);
      setEditandoId(null);
      await carregar();
    } catch (error) {
      setErro(error.message);
    } finally {
      setSalvando(false);
    }
  }

  async function alternarStatus(usuario) {
    setAlterandoId(usuario.id); setErro(''); setSucesso('');
    try {
      await api(`/usuarios/${usuario.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ ativo: !usuario.ativo }),
      });
      setSucesso(usuario.ativo ? 'Usuário desativado.' : 'Usuário ativado.');
      await carregar();
    } catch (error) {
      setErro(error.message);
    } finally {
      setAlterandoId(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.22em] text-[#a97c2f]">Administração</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Usuários</h1>
          <p className="mt-2 text-neutral-500">Somente administradores criam e gerenciam acessos.</p>
        </div>
        <button type="button" onClick={novo} className="flex min-h-12 items-center gap-2 rounded-md bg-neutral-900 px-5 font-bold text-white hover:bg-neutral-700">
          <Plus size={19} aria-hidden="true" /> Novo usuário
        </button>
      </section>

      {erro && <p role="alert" className="rounded-md border border-red-700/25 bg-red-700/5 px-4 py-3 text-sm text-red-700">{erro}</p>}
      {sucesso && <p role="status" className="rounded-md border border-emerald-800/25 bg-emerald-800/10 px-4 py-3 text-sm text-emerald-800">{sucesso}</p>}

      {mostrarFormulario && (
        <form onSubmit={salvar} className="rounded-lg border border-[#a97c2f]/30 bg-white p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold">{editandoId ? 'Editar usuário' : 'Novo usuário'}</h2>
            <button type="button" disabled={salvando} onClick={() => setMostrarFormulario(false)} className="grid size-10 place-items-center rounded-xl border border-neutral-200" aria-label="Fechar formulário"><X size={18} aria-hidden="true" /></button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className="mb-2 block text-sm font-semibold">Nome</span>
              <input className="campo" required minLength={2} value={formulario.nome} disabled={salvando} onChange={(e) => setFormulario({ ...formulario, nome: e.target.value })} />
            </label>
            <label className="block"><span className="mb-2 block text-sm font-semibold">E-mail</span>
              <input className="campo" required type="email" value={formulario.email} disabled={salvando} onChange={(e) => setFormulario({ ...formulario, email: e.target.value })} />
            </label>
            <label className="block"><span className="mb-2 block text-sm font-semibold">{editandoId ? 'Nova senha (opcional)' : 'Senha inicial'}</span>
              <input className="campo" required={!editandoId} minLength={8} maxLength={72} type="password" autoComplete="new-password" value={formulario.senha} disabled={salvando} onChange={(e) => setFormulario({ ...formulario, senha: e.target.value })} placeholder={editandoId ? 'Deixe vazio para manter' : 'Mínimo de 8 caracteres'} />
            </label>
            <label className="block"><span className="mb-2 block text-sm font-semibold">Perfil</span>
              <select className="campo" value={formulario.perfil} disabled={salvando} onChange={(e) => setFormulario({ ...formulario, perfil: e.target.value })}>
                <option value="USUARIO">Usuário</option>
                <option value="ADMIN">Administrador</option>
              </select>
            </label>
            <label className="block sm:col-span-2"><span className="mb-2 block text-sm font-semibold">Unidade principal</span>
              <select className="campo" value={formulario.unidadeId} disabled={salvando} onChange={(e) => setFormulario({ ...formulario, unidadeId: e.target.value })}>
                <option value="">Sem unidade principal</option>
                {unidades.map((unidade) => <option key={unidade.id} value={unidade.id}>{unidade.nome}</option>)}
              </select>
            </label>
          </div>
          <button type="submit" disabled={salvando} className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-neutral-900 px-5 font-bold text-white hover:bg-neutral-700 sm:w-auto">
            {salvando && <span className="spinner" aria-hidden="true" />}
            {salvando ? 'Salvando...' : editandoId ? 'Salvar alterações' : 'Criar usuário'}
          </button>
        </form>
      )}

      <section className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
        {carregando ? (
          <div className="grid min-h-40 place-items-center"><span className="spinner" aria-label="Carregando usuários" /></div>
        ) : usuarios.length === 0 ? (
          <p className="p-6 text-neutral-500">Nenhum usuário encontrado.</p>
        ) : (
          <ul className="divide-y divide-neutral-200">
            {usuarios.map((usuario) => {
              const alterando = alterandoId === usuario.id;
              return (
                <li key={usuario.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-bold">{usuario.nome}</h2>
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${usuario.ativo ? 'bg-emerald-800/10 text-emerald-800' : 'bg-red-700/5 text-red-700'}`}>{usuario.ativo ? 'Ativo' : 'Inativo'}</span>
                      <span className="rounded-full bg-[#0b3d2e]/5 px-2.5 py-1 text-[11px] font-bold text-[#0b3d2e]">{usuario.perfil === 'ADMIN' ? 'Administrador' : 'Usuário'}</span>
                    </div>
                    <p className="mt-1 truncate text-sm text-neutral-500">{usuario.email}</p>
                    <p className="mt-1 text-xs text-neutral-500">{usuario.unidade?.nome || 'Sem unidade principal'}</p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" disabled={alterando} onClick={() => editar(usuario)} className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md border border-neutral-200 px-4 text-sm font-semibold hover:bg-neutral-100 sm:flex-none">
                      <Pencil size={16} aria-hidden="true" /> Editar
                    </button>
                    <button type="button" disabled={alterando || (usuario.id === usuarioAtual.id && usuario.ativo)} onClick={() => alternarStatus(usuario)} className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md border border-neutral-200 px-4 text-sm font-semibold hover:bg-neutral-100 sm:flex-none">
                      {alterando ? <span className="spinner" aria-hidden="true" /> : <Power size={16} aria-hidden="true" />}
                      {usuario.ativo ? 'Desativar' : 'Ativar'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
