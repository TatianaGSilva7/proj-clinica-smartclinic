import * as SecureStore from 'expo-secure-store';


const CHAVE_TOKEN = 'clinica.token';
const CHAVE_USUARIO = 'clinica.usuario';

export async function salvarToken(token) {
  await SecureStore.setItemAsync(CHAVE_TOKEN, token);
}

export async function obterToken() {
  try {
    const token = await SecureStore.getItemAsync(CHAVE_TOKEN);
    return token;
  } catch (erro) {
    // Cofre indisponível: tratado como "não há sessão"
    console.log('Não foi possível acessar o cofre:', erro.message);
    return null;
  }
}

export async function limparToken() {
  await SecureStore.deleteItemAsync(CHAVE_TOKEN);
  // O nome do usuário só faz sentido enquanto a sessão dele existir neste aparelho.
  await SecureStore.deleteItemAsync(CHAVE_USUARIO);
}

// Dados de quem está logado ({ id, nome, perfil }), para a saudação das telas.
export async function salvarUsuario(usuario) {
  await SecureStore.setItemAsync(CHAVE_USUARIO, JSON.stringify(usuario));
}

export async function obterUsuario() {
  try {
    return JSON.parse(await SecureStore.getItemAsync(CHAVE_USUARIO));
  } catch (erro) {
    return null; // é só a saudação: sem ela a tela funciona igual
  }
}

export async function estaLogado() {
  const token = await obterToken();
  return token !== null;
}