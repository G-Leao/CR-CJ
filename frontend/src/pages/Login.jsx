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
    <main className="relative grid min-h-screen place-items-center overflow-hidden border-l-[10px] border-[#0b3d2e] px-4 py-8">
      <section className="relative w-full max-w-md border-t-2 border-neutral-900 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-7">
          <div className="mb-5 grid size-14 place-items-center rounded-md bg-[#0b3d2e] text-[#d8b36a]">
            <CreditCard size={29} aria-hidden="true" />
          </div>
          <p className="text-xs font-bold uppercase tracking-[.22em] text-[#a97c2f]">Joalherias Gravina · Desde 1906</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight">CR-CJ</h1>
          <p className="mt-1 text-lg text-neutral-600">Controle de Cartões</p>
          <p className="mt-2 leading-relaxed text-neutral-500">Controle interno de joias e relógios entre Shopping, Rua 15, Avenida e Oficina.</p>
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
              <button type="button" onClick={() => setMostrarSenha((valor) => !valor)} disabled={enviando} className="absolute right-1 top-1 grid size-10 place-items-center rounded-xl text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900" aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}>
                {mostrarSenha ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
              </button>
            </span>
          </label>

          {erro && <p role="alert" className="rounded-md border border-red-700/25 bg-red-700/5 px-4 py-3 text-sm text-red-700">{erro}</p>}

          <button type="submit" disabled={enviando || carregando} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-neutral-900 px-5 font-bold text-white hover:bg-neutral-700">
            {enviando && <span className="spinner" aria-hidden="true" />}
            {enviando ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
        <p className="mt-6 text-center text-xs leading-relaxed text-neutral-500">Acesso restrito à equipe. Novos usuários são criados somente por um administrador.</p>
      </section>
    </main>
  );
}
