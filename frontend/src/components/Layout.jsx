import { CreditCard, Home, LayoutGrid, LogOut, MapPin, Users } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';

function classeLink({ isActive }) {
  return `flex min-h-14 flex-1 flex-col items-center justify-center gap-1 border-t-2 px-3 text-xs font-semibold transition sm:flex-row sm:text-sm ${
    isActive
      ? 'border-[#a97c2f] text-[#0b3d2e]'
      : 'border-transparent text-neutral-500 hover:text-neutral-900'
  }`;
}

export default function Layout() {
  const { usuario, sair } = useAuth();
  return (
    <div className="min-h-screen border-l-[10px] border-[#0b3d2e] bg-[#faf8f3]">
      <header className="sticky top-0 z-20 border-b border-neutral-200 bg-[#faf8f3]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <div className="grid size-11 shrink-0 place-items-center rounded-md bg-[#0b3d2e] text-[#d8b36a]">
            <CreditCard size={23} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-[.22em] text-[#a97c2f]">Joalherias Gravina · Desde 1906</p>
            <p className="truncate text-lg font-extrabold leading-tight tracking-tight">CR-CJ · Controle de Cartões</p>
            <p className="flex items-center gap-1 truncate text-xs text-neutral-500">
              <MapPin size={13} aria-hidden="true" /> {usuario.unidade?.nome || 'Sem unidade principal'}
            </p>
          </div>
          <div className="hidden text-right sm:block">
            <p className="max-w-44 truncate text-sm font-semibold">{usuario.nome}</p>
            <p className="text-xs text-neutral-500">{usuario.perfil === 'ADMIN' ? 'Administrador' : 'Usuário'}</p>
          </div>
          <button type="button" onClick={sair} className="grid size-11 place-items-center rounded-md border border-neutral-300 text-neutral-600 hover:bg-neutral-100" aria-label="Sair">
            <LogOut size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="h-px bg-neutral-900" aria-hidden="true" />
      </header>

      <main className="conteudo-principal mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6">
        <Outlet />
      </main>

      <nav className="nav-inferior fixed inset-x-3 z-20 mx-auto flex max-w-xl gap-1 rounded-lg border border-neutral-200 bg-white p-2 shadow-lg shadow-black/10 sm:inset-x-auto sm:right-6 sm:w-[26rem]" aria-label="Navegação principal">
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
