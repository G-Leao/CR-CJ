import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, tokenStorage } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [carregando, setCarregando] = useState(true);

  const sair = useCallback(() => {
    tokenStorage.clear();
    setUsuario(null);
  }, []);

  useEffect(() => {
    let ativo = true;
    async function restaurar() {
      if (!tokenStorage.get()) {
        if (ativo) setCarregando(false);
        return;
      }
      try {
        const data = await api('/auth/me');
        if (ativo) setUsuario(data.usuario);
      } catch {
        tokenStorage.clear();
        if (ativo) setUsuario(null);
      } finally {
        if (ativo) setCarregando(false);
      }
    }
    restaurar();
    return () => { ativo = false; };
  }, []);

  const entrar = useCallback(async (email, senha) => {
    const data = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, senha }),
    });
    tokenStorage.set(data.token);
    setUsuario(data.usuario);
    return data.usuario;
  }, []);

  const valor = useMemo(() => ({ usuario, carregando, entrar, sair }), [usuario, carregando, entrar, sair]);
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth precisa estar dentro de AuthProvider');
  return context;
}
