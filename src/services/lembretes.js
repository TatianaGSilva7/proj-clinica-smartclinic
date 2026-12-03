import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { lerPreferencias } from '../api/preferencias';

// Lembretes de consulta por notificação LOCAL (Aula 8): o próprio aparelho
// dispara no horário agendado, sem servidor de push. Cada lembrete usa um
// identificador fixo por consulta ("consulta-<id>"), então reagendar ou cancelar
// não precisa guardar nada: basta cancelar pelo mesmo identificador.
//
// Push (Aula 9) ficou de fora: exige development build e aparelho físico, e não
// roda no Expo Go. O que vale para os dois foi seguido aqui: o mesmo handler, o
// mesmo canal, a permissão conferida, o consultaId no content.data e o texto
// genérico.

const ANTECEDENCIA_MS = 60 * 60 * 1000; // 1 hora antes
const CANAL = 'lembretes-consulta';
const PREFIXO = 'consulta-';
const idDe = (consultaId) => `${PREFIXO}${consultaId}`;
const estaCancelada = (consulta) => String(consulta.status || '').toLowerCase().startsWith('cancel');

// Com o app aberto, a notificação também aparece (por padrão ela seria engolida).
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function prepararCanal() {
  // No Android 8+ toda notificação precisa de um canal; ele aparece nas
  // configurações do sistema com este nome.
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CANAL, {
    name: 'Lembretes de consulta',
    importance: Notifications.AndroidImportance.HIGH,
  });
}

// Quando o lembrete da consulta deve tocar (1 hora antes), ou null se a data for inválida.
function horarioDoLembrete(consulta) {
  const quando = new Date(new Date(consulta.dataHora).getTime() - ANTECEDENCIA_MS);
  return Number.isNaN(quando.getTime()) ? null : quando;
}

async function lembretesLigadosNoPerfil() {
  return (await lerPreferencias()).lembretesConsulta !== false;
}

export async function pedirPermissaoLembretes() {
  const atual = await Notifications.getPermissionsAsync();
  if (atual.granted) return true;
  if (!atual.canAskAgain) return false;
  const pedido = await Notifications.requestPermissionsAsync();
  return pedido.granted;
}

export async function cancelarLembrete(consultaId) {
  try {
    await Notifications.cancelScheduledNotificationAsync(idDe(consultaId));
  } catch {
    // Não havia lembrete agendado: nada a fazer.
  }
}

// Remove todos os lembretes de consulta do aparelho (interruptor do Perfil desligado).
export async function cancelarTodosLembretes() {
  const agendados = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(agendados
    .filter((n) => n.identifier.startsWith(PREFIXO))
    .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier).catch(() => {})));
}

// Agenda (ou reagenda) o lembrete de 1 hora antes. Devolve um motivo quando não
// agenda, para a tela explicar ao paciente em vez de falhar em silêncio.
export async function agendarLembrete(consulta) {
  await cancelarLembrete(consulta.id);
  if (!(await lembretesLigadosNoPerfil())) return { agendado: false, motivo: 'desligado-perfil' };
  const quando = horarioDoLembrete(consulta);
  if (!quando || quando <= new Date()) return { agendado: false, motivo: 'passado' };
  if (!(await pedirPermissaoLembretes())) return { agendado: false, motivo: 'sem-permissao' };

  await prepararCanal();
  const hora = consulta.dataHora.slice(11, 16);
  await Notifications.scheduleNotificationAsync({
    identifier: idDe(consulta.id),
    content: {
      // Genérico de propósito: aparece na tela bloqueada (Aula 9). Nada de
      // médico ou especialidade; os detalhes ficam dentro do app.
      title: 'Lembrete de consulta',
      body: `Sua consulta começa em 1 hora, às ${hora}.`,
      // O toque traz o consultaId de volta e abre a consulta certa.
      data: { consultaId: consulta.id },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: quando, channelId: CANAL },
  });
  return { agendado: true };
}

// Estado do lembrete de uma consulta, conferido NO SISTEMA (a lista de
// notificações agendadas do aparelho), e não no que o app acha que fez.
// situacao: agendado | removido | desligado | desligado-perfil | passado |
//           sem-permissao | nao-agendado
export async function situacaoLembrete(consulta) {
  const quando = horarioDoLembrete(consulta);
  const agendados = await Notifications.getAllScheduledNotificationsAsync();
  if (agendados.some((n) => n.identifier === idDe(consulta.id))) return { situacao: 'agendado', quando };
  if (estaCancelada(consulta)) return { situacao: 'removido' };
  // O Perfil vem antes da consulta: a preferência geral manda na de cada item.
  if (!(await lembretesLigadosNoPerfil())) return { situacao: 'desligado-perfil' };
  if (!consulta.lembreteUmaHora) return { situacao: 'desligado' };
  if (!quando || quando <= new Date()) return { situacao: 'passado' };
  if (!(await Notifications.getPermissionsAsync()).granted) return { situacao: 'sem-permissao' };
  return { situacao: 'nao-agendado' };
}

// Deixa os lembretes do aparelho iguais às consultas: agenda os que faltam e
// remove os de consultas canceladas, passadas ou com o lembrete desligado.
// Usada ao abrir a lista de consultas e pela sincronização em segundo plano.
// Não pede permissão: sem ela, apenas não agenda (quem pede é a tela).
export async function sincronizarLembretes(consultas) {
  if (!(await lembretesLigadosNoPerfil())) {
    await cancelarTodosLembretes();
    return;
  }
  const permissao = await Notifications.getPermissionsAsync();
  const agendados = await Notifications.getAllScheduledNotificationsAsync();
  const nossos = agendados.map((n) => n.identifier).filter((id) => id.startsWith(PREFIXO));

  const agora = Date.now();
  const desejados = consultas.filter((c) => c.lembreteUmaHora
    && !estaCancelada(c)
    && new Date(c.dataHora).getTime() - ANTECEDENCIA_MS > agora);
  const idsDesejados = new Set(desejados.map((c) => idDe(c.id)));

  await Promise.all(nossos.filter((id) => !idsDesejados.has(id))
    .map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => {})));

  if (!permissao.granted) return;
  // Reagenda todos os desejados: se a data mudou no servidor, o lembrete acompanha.
  for (const consulta of desejados) {
    await agendarLembrete(consulta);
  }
}

// Toque no lembrete (Aula 9, passo 16): o content.data traz o consultaId de
// volta e quem chama decide para onde navegar. Cobre os dois casos:
// - app aberto ou em segundo plano: o listener recebe o toque;
// - app FECHADO e aberto pelo toque: o toque aconteceu antes de existir o
//   listener, então lemos a "última resposta" guardada pelo sistema.
// Devolve a função que para de escutar (para o useEffect).
export function aoTocarNoLembrete(abrirConsulta) {
  const tratar = (resposta) => {
    const { identifier, content } = resposta.notification.request;
    if (resposta.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    if (!identifier.startsWith(PREFIXO) || content.data?.consultaId == null) return;
    // Limpa para o mesmo toque não abrir a consulta de novo (ex.: sair e entrar).
    Notifications.clearLastNotificationResponseAsync().catch(() => {});
    abrirConsulta(content.data.consultaId);
  };

  Notifications.getLastNotificationResponseAsync()
    .then((resposta) => { if (resposta) tratar(resposta); })
    .catch(() => {});
  const assinatura = Notifications.addNotificationResponseReceivedListener(tratar);
  return () => assinatura.remove();
}
