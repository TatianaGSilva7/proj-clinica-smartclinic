import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

// Lembretes de consulta por notificação LOCAL: o próprio aparelho dispara no
// horário agendado, sem servidor de push. Cada lembrete usa um identificador
// fixo por consulta ("consulta-<id>"), então reagendar ou cancelar não precisa
// guardar nada: basta cancelar pelo mesmo identificador.

const ANTECEDENCIA_MS = 60 * 60 * 1000; // 1 hora antes
const CANAL = 'lembretes-consulta';
const PREFIXO = 'consulta-';
const idDe = (consultaId) => `${PREFIXO}${consultaId}`;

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

// Agenda (ou reagenda) o lembrete de 1 hora antes. Devolve um motivo quando não
// agenda, para a tela explicar ao paciente em vez de falhar em silêncio.
// nomeMedico é opcional e só deixa o texto mais claro.
export async function agendarLembrete(consulta, nomeMedico) {
  await cancelarLembrete(consulta.id);
  const quando = new Date(new Date(consulta.dataHora).getTime() - ANTECEDENCIA_MS);
  if (Number.isNaN(quando.getTime()) || quando <= new Date()) return { agendado: false, motivo: 'passado' };
  if (!(await pedirPermissaoLembretes())) return { agendado: false, motivo: 'sem-permissao' };

  await prepararCanal();
  const hora = consulta.dataHora.slice(11, 16);
  await Notifications.scheduleNotificationAsync({
    identifier: idDe(consulta.id),
    content: {
      title: 'Sua consulta é em 1 hora',
      body: nomeMedico ? `Consulta com ${nomeMedico} às ${hora}.` : `Consulta às ${hora}.`,
      data: { consultaId: consulta.id },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: quando, channelId: CANAL },
  });
  return { agendado: true };
}

// Deixa os lembretes do aparelho iguais às consultas: agenda os que faltam e
// remove os de consultas canceladas, passadas ou com o lembrete desligado.
// Usada ao abrir a lista de consultas e pela sincronização em segundo plano.
// Não pede permissão: sem ela, apenas não agenda (quem pede é a tela).
export async function sincronizarLembretes(consultas, nomeDoMedico = () => undefined) {
  const permissao = await Notifications.getPermissionsAsync();
  const agendados = await Notifications.getAllScheduledNotificationsAsync();
  const nossos = agendados.map((n) => n.identifier).filter((id) => id.startsWith(PREFIXO));

  const agora = Date.now();
  const desejados = consultas.filter((c) => c.lembreteUmaHora
    && !c.status?.toLowerCase().startsWith('cancelad')
    && new Date(c.dataHora).getTime() - ANTECEDENCIA_MS > agora);
  const idsDesejados = new Set(desejados.map((c) => idDe(c.id)));

  await Promise.all(nossos.filter((id) => !idsDesejados.has(id))
    .map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => {})));

  if (!permissao.granted) return;
  // Reagenda todos os desejados: se a data mudou no servidor, o lembrete acompanha.
  for (const consulta of desejados) {
    await agendarLembrete(consulta, nomeDoMedico(consulta));
  }
}
