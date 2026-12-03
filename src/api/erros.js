import { ApiIndisponivel, ErroApi } from './http';
import { ServicoExternoIndisponivel } from './httpExterno';

// Regra do app: a tela só mostra frases escritas por nós.
// - Erro nosso (http.js / httpExterno.js): a mensagem já foi escrita para o
//   usuário, então é ela que aparece.
// - Qualquer outro (bug, TypeError, "Network request failed" cru...): a tela
//   mostra a frase padrão de quem chamou, e o detalhe vai só para o console.
// Assim nem um bug do nosso código chega à tela como texto técnico.
export function mensagemAmigavel(erro, padrao) {
    if (erro instanceof ServicoExternoIndisponivel) return `${erro.servico}: ${erro.message}`;
    if (erro instanceof ApiIndisponivel || erro instanceof ErroApi) return erro.message;
    console.log('Erro inesperado:', erro?.name, erro?.message);
    return padrao;
}
