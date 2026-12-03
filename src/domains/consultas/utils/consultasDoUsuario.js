import { obterUsuario } from '../../../api/sessao';
import { buscarPerfil } from '../../login/services/authService';
import { estaCancelada } from './formatacao';

// Id de quem está logado: primeiro o usuário salvo no login (local, sem rede);
// se não houver (sessão antiga), pergunta à API de auth. null = não sabemos quem é.
export async function idUsuarioLogado() {
  const salvo = await obterUsuario();
  if (salvo?.id != null) return salvo.id;
  try {
    const perfil = await buscarPerfil();
    return perfil?.id ?? null;
  } catch {
    return null;
  }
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
