import { obterUsuario } from '../../../api/sessao';
import { buscarPerfil } from '../../login/services/authService';
import { estaCancelada } from './formatacao';

// Quem está logado: primeiro o usuário salvo no login (local, sem rede);
// se não houver (sessão antiga), pergunta à API de auth. null = não sabemos quem é.
// Devolve { id, nome, perfil } e, para médicos, medicoId.
export async function usuarioLogado() {
  const salvo = await obterUsuario();
  if (salvo?.id != null) return salvo;
  try {
    return (await buscarPerfil()) ?? null;
  } catch {
    return null;
  }
}

export async function idUsuarioLogado() {
  return (await usuarioLogado())?.id ?? null;
}

// Próxima consulta futura e ativa DESTE usuário, ou null.
// Sem usuarioId não há como saber de quem é a consulta, então nada é devolvido:
// melhor não mostrar (ou não anexar sinais vitais) do que usar a de outro paciente.
// Consultas antigas do mock, sem usuarioId, ficam de fora pelo mesmo motivo.
export function proximaDoUsuario(consultas, usuarioId) {
  if (usuarioId == null) return null;
  const agora = new Date();
  return consultas
    .filter((c) => c.usuarioId != null && String(c.usuarioId) === String(usuarioId))
    .filter((c) => new Date(c.dataHora) >= agora && !estaCancelada(c))
    .sort((a, b) => new Date(a.dataHora) - new Date(b.dataHora))[0] ?? null;
}
