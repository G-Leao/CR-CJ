import { CreditCard, Home, LayoutGrid, LogOut, MapPin, Users } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';

function classeLink({ isActive }) {
  return `flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-3 text-xs font-semibold transition sm:flex-row sm:text-sm ${
    isActive ? 'bg-sky-400/15 text-sky-200' : 'text-slate-400 hover:bg-white/5 hover:text-white'
  }`;
}

export default function Layout() {
  const { usuario, sair } = useAuth();
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(14,165,233,.18),transparent_34rem),linear-gradient(180deg,#0b1220,#070d18)]">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0b1220]/88 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-sky-400 text-slate-950 shadow-lg shadow-sky-500/20">
            <CreditCard size={23} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold tracking-tight">Sistema de Cartões</p>
            <p className="flex items-center gap-1 truncate text-xs text-slate-400">
              <MapPin size={13} aria-hidden="true" /> {usuario.unidade?.nome || 'Sem unidade principal'}
            </p>
          </div>
          <div className="hidden text-right sm:block">
            <p className="max-w-44 truncate text-sm font-semibold">{usuario.nome}</p>
            <p className="text-xs text-slate-400">{usuario.perfil === 'ADMIN' ? 'Administrador' : 'Usuário'}</p>
          </div>
          <button type="button" onClick={sair} className="grid size-11 place-items-center rounded-2xl border border-white/10 text-slate-300 hover:bg-white/5" aria-label="Sair">
            <LogOut size={20} aria-hidden="true" />
          </button>
        </div>
      </header>

      <main className="conteudo-principal mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6">
        <Outlet />
      </main>

      <nav className="nav-inferior fixed inset-x-3 z-20 mx-auto flex max-w-xl gap-2 rounded-3xl border border-white/10 bg-[#0d1729]/94 p-2 shadow-2xl shadow-black/40 backdrop-blur-xl sm:inset-x-auto sm:right-6 sm:w-[26rem]" aria-label="Navegação principal">
        <NavLink to="/" end className={classeLink}><Home size={20} aria-hidden="true" /> Início</NavLink>
        <NavLink to="/cartoes" className={classeLink}><CreditCard size={20} aria-hidden="true" /> Cartões</NavLink>
        <NavLink to="/operacao" className={classeLink}><LayoutGrid size={20} aria-hidden="true" /> Operação</NavLink>
        {usuario.perfil === 'ADMIN' && (
          <NavLink to="/usuarios" className={classeLink}><Users size={20} aria-hidden="true" /> Usuários</NavLink>
        )}
      </nav>
    </div>
  );
}
