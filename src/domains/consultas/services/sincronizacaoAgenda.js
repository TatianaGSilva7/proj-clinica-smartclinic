import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { estaLogado } from '../../../api/sessao';
import { sincronizarLembretes } from '../../../services/lembretes';
import { buscarMedicos } from '../../medicos/services/medicosService';
import { usuarioLogado } from '../utils/consultasDoUsuario';
import { buscarConsultas } from './consultasService';

// Sincronização da agenda em SEGUNDO PLANO: o sistema operacional acorda o app
// de tempos em tempos (mesmo fechado), fora da thread da interface, e esta tarefa
// baixa as consultas do paciente e acerta os lembretes do aparelho. Assim uma
// consulta cancelada pela recepção não dispara lembrete, e uma remarcada avisa
// no horário novo, sem o paciente precisar abrir o app.
//
// O intervalo é um MÍNIMO: quem decide quando rodar é o Android/iOS (bateria,
// rede, uso do app). No Android o menor intervalo aceito é 15 minutos.

export const TAREFA_SINCRONIZAR_AGENDA = 'smartclinic-sincronizar-agenda';
const INTERVALO_MINUTOS = 30;

export async function sincronizarAgenda() {
  if (!(await estaLogado())) return { sincronizado: false, motivo: 'sem-sessao' };
  const [consultas, medicos, usuario] = await Promise.all([buscarConsultas(), buscarMedicos(), usuarioLogado()]);
  if (usuario?.id == null) return { sincronizado: false, motivo: 'sem-usuario' };

  const minhas = consultas.filter((c) => c.usuarioId != null && String(c.usuarioId) === String(usuario.id));
  const nomeDoMedico = (c) => medicos.find((m) => String(m.id) === String(c.medicoId))?.nome;
  await sincronizarLembretes(minhas, nomeDoMedico);
  return { sincronizado: true, total: minhas.length };
}

// defineTask precisa rodar no carregamento do JS (escopo global), antes de o
// sistema chamar a tarefa: por isso este arquivo é importado no index.js.
TaskManager.defineTask(TAREFA_SINCRONIZAR_AGENDA, async () => {
  try {
    await sincronizarAgenda();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    // Sem rede ou sessão expirada: tenta de novo na próxima janela do sistema.
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

// Liga a sincronização (chamada depois do login, na Home). Idempotente.
export async function ativarSincronizacaoAgenda() {
  try {
    const status = await BackgroundTask.getStatusAsync();
    if (status !== BackgroundTask.BackgroundTaskStatus.Available) return false;
    if (await TaskManager.isTaskRegisteredAsync(TAREFA_SINCRONIZAR_AGENDA)) return true;
    await BackgroundTask.registerTaskAsync(TAREFA_SINCRONIZAR_AGENDA, { minimumInterval: INTERVALO_MINUTOS });
    return true;
  } catch {
    return false; // ex.: Expo Go sem suporte: o app segue funcionando sem ela
  }
}

// Desliga ao sair da conta: sem sessão não há o que sincronizar.
export async function desativarSincronizacaoAgenda() {
  try {
    if (await TaskManager.isTaskRegisteredAsync(TAREFA_SINCRONIZAR_AGENDA)) {
      await BackgroundTask.unregisterTaskAsync(TAREFA_SINCRONIZAR_AGENDA);
    }
  } catch {
    // Nada registrado ou plataforma sem suporte.
  }
}
