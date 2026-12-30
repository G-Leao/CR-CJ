import { useState } from 'react';
import { CreditCard, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function Login() {
  const { usuario, carregando, entrar } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  if (!carregando && usuario) return <Navigate to="/" replace />;

  async function enviar(event) {
    event.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      await entrar(email.trim(), senha);
      navigate('/', { replace: true });
    } catch (error) {
      setErro(error.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden px-4 py-8">
      <div className="pointer-events-none absolute -left-24 -top-24 size-80 rounded-full bg-sky-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-20 size-96 rounded-full bg-cyan-400/10 blur-3xl" />
      <section className="relative w-full max-w-md rounded-[2rem] border border-white/10 bg-white/[.055] p-6 shadow-2xl shadow-black/35 backdrop-blur-xl sm:p-8">
        <div className="mb-7">
          <div className="mb-5 grid size-14 place-items-center rounded-3xl bg-sky-400 text-slate-950 shadow-lg shadow-sky-500/25">
            <CreditCard size={29} aria-hidden="true" />
          </div>
          <p className="text-xs font-bold uppercase tracking-[.22em] text-sky-300">CJ · CR</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Sistema de Cartões</h1>
          <p className="mt-2 leading-relaxed text-slate-400">Controle interno de joias e relógios entre Shopping, Rua 15, Avenida e Oficina.</p>
        </div>

        <form onSubmit={enviar} className="space-y-4">
          <label className="block">
            <span className="mb-2 flex items-center gap-2 text-sm font-semibold"><Mail size={16} aria-hidden="true" /> E-mail</span>
            <input className="campo" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@empresa.local" disabled={enviando} />
          </label>
          <label className="block">
            <span className="mb-2 flex items-center gap-2 text-sm font-semibold"><LockKeyhole size={16} aria-hidden="true" /> Senha</span>
            <span className="relative block">
              <input className="campo pr-12" type={mostrarSenha ? 'text' : 'password'} autoComplete="current-password" required value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="Sua senha" disabled={enviando} />
              <button type="button" onClick={() => setMostrarSenha((valor) => !valor)} disabled={enviando} className="absolute right-1 top-1 grid size-10 place-items-center rounded-xl text-slate-400 hover:bg-white/5 hover:text-white" aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}>
                {mostrarSenha ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
              </button>
            </span>
          </label>

          {erro && <p role="alert" className="rounded-2xl border border-red-400/25 bg-red-400/10 px-4 py-3 text-sm text-red-200">{erro}</p>}

          <button type="submit" disabled={enviando || carregando} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-sky-400 px-5 font-bold text-slate-950 shadow-lg shadow-sky-500/20 hover:bg-sky-300">
            {enviando && <span className="spinner" aria-hidden="true" />}
            {enviando ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
        <p className="mt-6 text-center text-xs leading-relaxed text-slate-500">Acesso restrito à equipe. Novos usuários são criados somente por um administrador.</p>
      </section>
    </main>
  );
}
