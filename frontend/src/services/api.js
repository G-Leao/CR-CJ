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
  if (response.status === 401 && token) {
    // Sessao expirada ou derrubada: limpo o token e volto ao login
    // em vez de deixar a tela mostrando erro generico.
    tokenStorage.clear();
    if (!window.location.pathname.startsWith('/login')) window.location.assign('/login');
  }
  if (!response.ok) {
    const error = new Error(data?.erro?.mensagem || 'Nao foi possivel concluir a operacao.');
    error.status = response.status;
    error.codigo = data?.erro?.codigo;
    error.detalhes = data?.erro?.detalhes;
    throw error;
  }
  return data;
}

// Download autenticado de arquivo, como o CSV dos relatorios.
export async function apiDownload(path, nomeArquivo) {
  const token = tokenStorage.get();
  const response = await fetch(`${API_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data?.erro?.mensagem || 'Nao foi possivel baixar o arquivo.');
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
