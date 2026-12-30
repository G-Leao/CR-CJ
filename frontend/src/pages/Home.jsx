import { Building2, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';

const unidades = ['Shopping', 'Rua 15', 'Avenida', 'Oficina'];

export default function Home() {
  const { usuario } = useAuth();
  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-[.22em] text-sky-300">Fase 1 · Base e autenticação</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Olá, {usuario.nome.split(' ')[0]}</h1>
        <p className="mt-2 max-w-2xl leading-relaxed text-slate-400">Sua sessão está ativa. Cartões e serviços entram na próxima fase, depois da aprovação.</p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <article className="rounded-3xl border border-white/10 bg-white/[.045] p-5">
          <UserRound className="text-sky-300" aria-hidden="true" />
          <h2 className="mt-4 font-bold">Seu acesso</h2>
          <p className="mt-1 text-sm text-slate-400">{usuario.email}</p>
          <p className="mt-3 inline-flex rounded-full bg-sky-400/10 px-3 py-1 text-xs font-bold text-sky-200">
            {usuario.perfil === 'ADMIN' ? 'Administrador' : 'Usuário'}
          </p>
        </article>
        <article className="rounded-3xl border border-white/10 bg-white/[.045] p-5">
          <Building2 className="text-sky-300" aria-hidden="true" />
          <h2 className="mt-4 font-bold">Unidade principal</h2>
          <p className="mt-1 text-sm text-slate-400">{usuario.unidade?.nome || 'Nenhuma unidade vinculada'}</p>
          <p className="mt-3 flex items-center gap-2 text-xs text-slate-500"><ShieldCheck size={15} aria-hidden="true" /> Rotas protegidas por login e perfil.</p>
        </article>
      </section>

      <section className="rounded-3xl border border-white/10 bg-white/[.045] p-5">
        <h2 className="font-bold">Unidades do fluxo</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {unidades.map((unidade) => (
            <div key={unidade} className="rounded-2xl border border-white/10 bg-slate-950/35 px-4 py-3 text-sm font-semibold">{unidade}</div>
          ))}
        </div>
      </section>
    </div>
  );
}
