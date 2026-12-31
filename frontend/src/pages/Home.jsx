import { Building2, CreditCard, ShieldCheck, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';

const unidades = ['Shopping', 'Rua 15', 'Avenida', 'Oficina'];

export default function Home() {
  const { usuario } = useAuth();
  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-[.22em] text-[#a97c2f]">Joalherias Gravina · Desde 1906</p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">Olá, {usuario.nome.split(' ')[0]}</h1>
        <p className="mt-2 max-w-2xl leading-relaxed text-neutral-500">Sua sessão está ativa. Cadastre cartões CJ e CR, registre o serviço vinculado e movimente cada cartão entre as unidades com registro completo.</p>
      </section>

      <Link to="/cartoes" className="flex min-h-20 items-center gap-4 rounded-lg border border-[#a97c2f]/40 bg-[#0b3d2e]/5 p-5 transition hover:bg-[#0b3d2e]/10">
          <span className="grid size-12 shrink-0 place-items-center rounded-md bg-neutral-900 text-white"><CreditCard size={23} aria-hidden="true" /></span>
          <span>
            <span className="block font-extrabold">Abrir cartões</span>
            <span className="mt-1 block text-sm text-neutral-500">Buscar, cadastrar, ver serviços e movimentar os cartões CJ e CR.</span>
          </span>
        </Link>

      <section className="grid gap-4 sm:grid-cols-2">
        <article className="rounded-lg border border-neutral-200 bg-white p-5">
          <UserRound className="text-[#0b3d2e]" aria-hidden="true" />
          <h2 className="mt-4 font-bold">Seu acesso</h2>
          <p className="mt-1 text-sm text-neutral-500">{usuario.email}</p>
          <p className="mt-3 inline-flex rounded-full bg-[#0b3d2e]/5 px-3 py-1 text-xs font-bold text-[#0b3d2e]">
            {usuario.perfil === 'ADMIN' ? 'Administrador' : 'Usuário'}
          </p>
        </article>
        <article className="rounded-lg border border-neutral-200 bg-white p-5">
          <Building2 className="text-[#0b3d2e]" aria-hidden="true" />
          <h2 className="mt-4 font-bold">Unidade principal</h2>
          <p className="mt-1 text-sm text-neutral-500">{usuario.unidade?.nome || 'Nenhuma unidade vinculada'}</p>
          <p className="mt-3 flex items-center gap-2 text-xs text-neutral-500"><ShieldCheck size={15} aria-hidden="true" /> Rotas protegidas por login e perfil.</p>
        </article>
      </section>

      <section className="rounded-lg border border-neutral-200 bg-white p-5">
        <h2 className="font-bold">Unidades do fluxo</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {unidades.map((unidade) => (
            <div key={unidade} className="rounded-md border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm font-semibold">{unidade}</div>
          ))}
        </div>
      </section>
    </div>
  );
}
