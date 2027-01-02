// Registro de eventos de seguranca sem dado sensivel: nada de senha,
// token ou e-mail. Serve para investigar acesso indevido e mudancas
// de permissao a partir dos logs do provedor de hospedagem.
export function registrarEventoSeguranca(evento: string, usuarioId?: string) {
  if (process.env.NODE_ENV === 'test') return;
  console.info(JSON.stringify({ tipo: 'seguranca', evento, usuarioId: usuarioId || null, em: new Date().toISOString() }));
}
