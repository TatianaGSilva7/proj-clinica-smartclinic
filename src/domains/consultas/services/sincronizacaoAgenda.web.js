// Na web não há tarefa em segundo plano: as funções existem para as telas
// chamarem sem checar a plataforma.

export const TAREFA_SINCRONIZAR_AGENDA = 'smartclinic-sincronizar-agenda';

export async function sincronizarAgenda() {
  return { sincronizado: false, motivo: 'web' };
}

export async function ativarSincronizacaoAgenda() {
  return false;
}

export async function desativarSincronizacaoAgenda() {}
