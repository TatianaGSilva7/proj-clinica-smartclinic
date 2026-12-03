import { AUTH_BASE_URL } from '../../../api/config';
import { chamarApi, ErroApi, get } from '../../../api/http';
import { salvarToken, salvarUsuario, limparToken } from '../../../api/sessao';

// =======================================================================
// LOGIN — POST /login e guarda o token no cofre
// =======================================================================
// O login não passa pelo requisicao do api/http.js: aqui um 401 significa
// credencial inválida, e não sessão expirada. Mas usa o chamarApi, para ter o
// mesmo timeout e as mesmas mensagens amigáveis de rede.
export async function login(email, senha) {
  const resposta = await chamarApi(`${AUTH_BASE_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, senha }),
  });

  const dados = await resposta.json().catch(() => null);

  if (!resposta.ok) {
    // O status vai no erro para o hook decidir a mensagem certa
    // (401 = credencial inválida; o resto é falha do servidor).
    throw new ErroApi(resposta.status);
  }

  await salvarToken(dados.token);
  if (dados.usuario) await salvarUsuario(dados.usuario);
  return dados.usuario; // { id, nome, perfil }
}

// Rota protegida comum: passa pelo http.js (token, timeout e 401 = sessão expirada).
export function buscarPerfil() {
  return get('/perfil', { baseUrl: AUTH_BASE_URL });
}

// =======================================================================
// LOGOUT — apaga o token do cofre (a navegação fica por conta da tela)
// =======================================================================
export async function logout() {
  await limparToken();
}
