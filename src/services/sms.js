import { AUTH_BASE_URL } from '../api/config';
import { post, SessaoExpirada } from '../api/http';

// SMS de consulta (Aula 13) - caminho PELO SERVIDOR.
//
// O app NUNCA fala com o gateway de SMS: ele pede à NOSSA API "avise o
// paciente desta consulta", mandando só o id e o tipo. Quem confere a
// consulta, escolhe o número, monta o texto e chama o gateway é o servidor
// (servidor/auth-api.js -> servidor/gateway-sms.js). Assim nenhuma credencial
// de gateway fica dentro do app, e ninguém manda SMS com texto inventado.
//
// tipo: 'confirmacao' | 'reagendamento' | 'cancelamento'
//
// Nunca lança erro: o SMS é um aviso extra e não pode desfazer nem travar o
// agendamento ou o cancelamento. Devolve:
//   { enfileirado: true, texto, para }      -> o gateway ACEITOU (ainda não entregou)
//   { enfileirado: false, motivo }          -> 'sem-telefone' | 'indisponivel' | 'falha'
export async function pedirEnvioPeloServidor(consultaId, tipo) {
  try {
    const resposta = await post(
      `/consultas/${encodeURIComponent(consultaId)}/sms`,
      { tipo },
      { baseUrl: AUTH_BASE_URL },
    );
    return { enfileirado: true, texto: resposta.texto, para: resposta.para };
  } catch (e) {
    if (e instanceof SessaoExpirada) return { enfileirado: false, motivo: 'falha' };
    if (e.status === 422) return { enfileirado: false, motivo: 'sem-telefone' };
    // 502/503: gateway ou API de consultas fora; sem status: sem rede.
    if (e.status === 502 || e.status === 503 || e.status === undefined) {
      return { enfileirado: false, motivo: 'indisponivel' };
    }
    return { enfileirado: false, motivo: 'falha' };
  }
}

const NOMES = { confirmacao: 'confirmação', reagendamento: 'reagendamento', cancelamento: 'cancelamento' };

// Frase para a tela. 'Enfileirado', e não 'enviado' nem 'entregue': o 202 do
// gateway só diz que a mensagem foi aceita para envio.
export function descreverEnvioSms(tipo, resultado) {
  if (!resultado) return 'Pedindo o SMS...';
  if (resultado.enfileirado) return `SMS de ${NOMES[tipo]} enfileirado para ${resultado.para}.`;
  if (resultado.motivo === 'sem-telefone') return 'Nenhum telefone válido na sua conta: o SMS não foi enviado.';
  if (resultado.motivo === 'indisponivel') return 'Serviço de SMS indisponível agora: o SMS não foi enviado.';
  return 'Não foi possível pedir o SMS agora.';
}
