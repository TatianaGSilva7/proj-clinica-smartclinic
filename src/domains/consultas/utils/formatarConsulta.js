const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

const doisDigitos = (n) => String(n).padStart(2, '0');

// "2026-08-12T10:30:00" -> "Qua, 12 de agosto · 10:30"
export function formatarDataHora(dataHora) {
  const d = new Date(dataHora);
  return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]} · ${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`;
}

// Conta dias de calendário, não blocos de 24 h: às 22h, uma consulta às 8h é "Amanhã".
export function tempoAte(dataHora, agora = new Date()) {
  const alvo = new Date(dataHora);
  const meiaNoite = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dias = Math.round((meiaNoite(alvo) - meiaNoite(agora)) / 86400000);

  if (dias <= 0) return 'Hoje';
  if (dias === 1) return 'Amanhã';
  return `Em ${dias} dias`;
}
