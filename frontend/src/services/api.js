const API_URL = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'sistema-cartoes-token';

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export async function api(path, options = {}) {
  const token = tokenStorage.get();
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data?.erro?.mensagem || 'Nao foi possivel concluir a operacao.');
    error.status = response.status;
    error.codigo = data?.erro?.codigo;
    error.detalhes = data?.erro?.detalhes;
    throw error;
  }
  return data;
}
