import { Building2, CreditCard, ShieldCheck, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';

const unidades = ['Shopping', 'Rua 15', 'Avenida', 'Oficina'];

export default function Home() {
  const { usuario } = useAuth();
  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-[.22em] text-sky-300">Fase 6 · Produção e entrega</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Olá, {usuario.nome.split(' ')[0]}</h1>
        <p className="mt-2 max-w-2xl leading-relaxed text-slate-400">Sua sessão está ativa. Cadastre cartões CJ e CR, registre o serviço vinculado e movimente cada cartão entre as unidades com registro completo.</p>
      </section>

      <Link to="/cartoes" className="flex min-h-20 items-center gap-4 rounded-3xl border border-sky-300/25 bg-sky-400/10 p-5 transition hover:bg-sky-400/15">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-sky-400 text-slate-950"><CreditCard size={23} aria-hidden="true" /></span>
          <span>
            <span className="block font-extrabold">Abrir cartões</span>
            <span className="mt-1 block text-sm text-slate-400">Buscar, cadastrar, ver serviços e movimentar os cartões CJ e CR.</span>
          </span>
        </Link>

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
