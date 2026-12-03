// Frase que a tela mostra para cada situação do lembrete (ver situacaoLembrete
// em services/lembretes.js). Funções puras: mesma entrada, mesma saída, sem
// tocar em notificação nem em tela. Por isso valem para Android, iOS e web.

const doisDigitos = (n) => String(n).padStart(2, '0');

export function formatarHorarioLembrete(quando) {
  return `${doisDigitos(quando.getDate())}/${doisDigitos(quando.getMonth() + 1)}`
    + ` às ${doisDigitos(quando.getHours())}:${doisDigitos(quando.getMinutes())}`;
}

// estado: { situacao, quando? }; null enquanto confere.
export function descreverLembrete(estado) {
  if (!estado) return 'Conferindo o lembrete...';
  switch (estado.situacao) {
    case 'agendado':
      return estado.quando
        ? `Lembrete agendado para ${formatarHorarioLembrete(estado.quando)}.`
        : 'Lembrete agendado neste aparelho.';
    case 'removido':
      return 'Lembrete removido do aparelho.';
    case 'nao-removido':
      return 'Não foi possível remover o lembrete do aparelho.';
    case 'desligado':
      return 'Lembrete desligado para esta consulta.';
    case 'desligado-perfil':
      return 'Lembretes desligados no Perfil: nenhum lembrete agendado.';
    case 'passado':
      return 'Sem lembrete: falta menos de 1 hora para a consulta.';
    case 'sem-permissao':
      return 'Notificações bloqueadas: nenhum lembrete agendado.';
    case 'nao-agendado':
      return 'Nenhum lembrete agendado neste aparelho.';
    case 'web':
      return 'Lembretes funcionam só no app do celular.';
    default:
      return 'Não foi possível conferir o lembrete.';
  }
}
