import { enviarSms } from '../../../api/sms';
import { usuarioLogado } from '../utils/consultasDoUsuario';

// Textos dos SMS de consulta. Ficam aqui (e não na tela) para a prévia mostrada
// ao paciente ser exatamente o texto enviado.
function dataEHora(dataHora) {
  const data = new Date(dataHora).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' });
  return { data, hora: dataHora.slice(11, 16) };
}

export function textoSms(tipo, consulta, nomeMedico) {
  const { data, hora } = dataEHora(consulta.dataHora);
  const com = nomeMedico ? ` com ${nomeMedico}` : '';
  if (tipo === 'cancelamento') return `SmartClinic: sua consulta${com} em ${data}, às ${hora}, foi cancelada.`;
  if (tipo === 'reagendamento') return `SmartClinic: consulta reagendada${com} para ${data}, às ${hora}.`;
  return `SmartClinic: consulta confirmada${com} em ${data}, às ${hora}.`;
}

// Envia o SMS para o telefone do paciente logado. Nunca lança erro: SMS é um
// aviso extra e não pode desfazer nem travar o agendamento/cancelamento.
// Devolve { enviado, para } ou { enviado: false, motivo } para a tela explicar.
export async function avisarPorSms(tipo, consulta, nomeMedico) {
  try {
    const usuario = await usuarioLogado();
    if (!usuario?.telefone) return { enviado: false, motivo: 'sem-telefone' };
    await enviarSms(usuario.telefone, textoSms(tipo, consulta, nomeMedico));
    return { enviado: true, para: usuario.telefone };
  } catch {
    return { enviado: false, motivo: 'falha' };
  }
}
