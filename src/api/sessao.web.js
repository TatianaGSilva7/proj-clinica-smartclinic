// A sessão web fica em memória enquanto a página está aberta.
let tokenAtual = null;

export async function salvarToken(token) {
  tokenAtual = token;
}

export async function obterToken() {
  return tokenAtual;
}

export async function limparToken() {
  tokenAtual = null;
}

export async function estaLogado() {
  return tokenAtual !== null;
}
