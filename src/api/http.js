import { BASE_URL } from './config';
import { obterToken, limparToken } from './sessao';

// Único ponto do app que fala com a NOSSA API: monta os headers (com o token),
// chama o fetch com timeout e trata as respostas de forma padronizada.
// Mesmo padrão do httpExterno.js (Aula 5): a mensagem técnica vai para o
// console; a amigável vai no próprio erro, para a tela.

// Mais longo que os 8 s que a auth-api espera pelo gateway de SMS: assim o
// servidor responde primeiro, com o erro exato, em vez de o app desistir antes.
const TIMEOUT_MS = 15000;

export class SessaoExpirada extends Error {
    constructor(mensagem = "Sessão expirada") {
        super(mensagem);
        this.name = "SessaoExpirada";
    }
}

// Não chegou resposta: sem rede, servidor fora do ar ou demorou demais.
export class ApiIndisponivel extends Error {
    constructor(mensagem) {
        super(mensagem);
        this.name = "ApiIndisponivel";
    }
}

// Chegou resposta, mas de erro (500, 404...). O status vai junto para quem
// chama decidir a mensagem certa (ex.: o SMS trata 422 e 503).
export class ErroApi extends Error {
    constructor(status, mensagem = 'O servidor da clínica respondeu com erro. Tente novamente.') {
        super(mensagem);
        this.name = "ErroApi";
        this.status = status;
    }
}

// fetch com timeout. Sem ele, um servidor que não responde deixa a tela em
// "Carregando..." para sempre. Usado pelo requisicao e pelo login.
export async function chamarApi(url, opcoes = {}) {
    // AbortController é a forma padrão de cancelar um fetch.
    const controle = new AbortController();
    const timer = setTimeout(() => controle.abort(), TIMEOUT_MS);
    try {
        return await fetch(url, { ...opcoes, signal: controle.signal });
    } catch (e) {
        // A URL não é logada: pode conter dados do paciente.
        console.log('[API da clínica] falha na requisição:', e.name);
        if (e.name === 'AbortError') {
            throw new ApiIndisponivel('O servidor da clínica demorou demais para responder. Tente novamente.');
        }
        throw new ApiIndisponivel('Sem conexão com o servidor da clínica. Verifique sua internet e tente novamente.');
    } finally {
        // Roda com sucesso OU com erro: o timer nunca fica pendurado.
        clearTimeout(timer);
    }
}

// baseUrl: por padrão, a API de dados (json-server). Rotas da nossa API de
// autenticação (ex.: pedido de SMS, perfil) passam AUTH_BASE_URL e reaproveitam
// o mesmo token e o mesmo tratamento de 401.
export async function requisicao(caminho, { baseUrl = BASE_URL, ...opcoes } = {}) {
    const token = await obterToken();
    const temCorpo = opcoes.body !== undefined;

    const headers = {
        ...(temCorpo && { 'Content-Type': 'application/json' }),
        ...opcoes.headers,
        ...(token && { Authorization: `Bearer ${token}` })
    };

    const response = await chamarApi(`${baseUrl}${caminho}`, {
        ...opcoes,
        headers
    });

    //Tratamentos
    if (response.status === 401) {
        await limparToken();
        throw new SessaoExpirada();
    }

    if (!response.ok) {
        console.log(`[API da clínica] respondeu status ${response.status}`);
        throw new ErroApi(response.status);
    }

    if (response.status === 204) {
        return null;
    }

    // Conferir o corpo: resposta que não é JSON viraria "Unexpected token <".
    try {
        return await response.json();
    } catch {
        throw new ErroApi(response.status, 'O servidor da clínica devolveu uma resposta inválida.');
    }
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
