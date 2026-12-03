import { BASE_URL } from './config';
import { obterToken, limparToken } from './sessao';

// Único ponto do app que fala com a rede: monta os headers (com o token),
// chama o fetch e trata as respostas de forma padronizada.

export class SessaoExpirada extends Error {
    constructor(mensagem = "Sessão expirada") {
        super(mensagem);
        this.name = "SessaoExpirada";
    }
}

// baseUrl: por padrão, a API de dados (json-server). Rotas da nossa API de
// autenticação (ex.: pedido de SMS) passam AUTH_BASE_URL e reaproveitam o
// mesmo token e o mesmo tratamento de 401.
export async function requisicao(caminho, { baseUrl = BASE_URL, ...opcoes } = {}) {
    const token = await obterToken();
    const temCorpo = opcoes.body !== undefined;

    const headers = {
        ...(temCorpo && { 'Content-Type': 'application/json' }),
        ...opcoes.headers,
        ...(token && { Authorization: `Bearer ${token}` })
    };

    const response = await fetch(`${baseUrl}${caminho}`, {
        ...opcoes,
        headers
    });

    //Tratamentos
    if (response.status === 401) {
        await limparToken();
        throw new SessaoExpirada();
    }

    if (!response.ok) {
        // O status vai junto para quem chama decidir a mensagem (ex.: 422, 503).
        const erro = new Error(`Erro: ${response.status}`);
        erro.status = response.status;
        throw erro;
    }

    if (response.status === 204) {
        return null;
    }

    return response.json();
}


// Funções auxiliares para facilitar o uso das requisições
export const get = (caminho, opcoes = {}) =>
    requisicao(caminho, { ...opcoes, method: 'GET' });

export const post = (caminho, dados, opcoes = {}) =>
    requisicao(caminho, { ...opcoes, method: 'POST', body: JSON.stringify(dados) });

export const put = (caminho, dados, opcoes = {}) =>
    requisicao(caminho, { ...opcoes, method: 'PUT', body: JSON.stringify(dados) });

export const remover = (caminho, opcoes = {}) =>
    requisicao(caminho, { ...opcoes, method: 'DELETE' });
