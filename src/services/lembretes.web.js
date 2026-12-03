// Na web não há notificação local agendada: as funções existem para as telas
// chamarem sem checar a plataforma, e apenas informam que nada foi agendado.

export async function pedirPermissaoLembretes() {
  return false;
}

export async function cancelarLembrete() {}

export async function agendarLembrete() {
  return { agendado: false, motivo: 'web' };
}

export async function sincronizarLembretes() {}
