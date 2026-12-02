// Formatação compartilhada pelas telas de consulta.

const ESPECIALIDADES = {
  Cardiologista: 'Cardiologia',
  Neurologista: 'Neurologia',
  Gastroenterologista: 'Gastroenterologia',
  'Clínico Geral': 'Clínica Geral',
  Ginecologista: 'Ginecologia',
  Ortopedista: 'Ortopedia',
  Dermatologista: 'Dermatologia',
  Pediatra: 'Pediatria',
};

const MESES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export const especialidadeDe = (valor) => ESPECIALIDADES[valor] ?? valor ?? '';

export function iniciaisDe(nome = '') {
  const partes = nome.trim().split(/\s+/).filter((parte) => parte && !parte.endsWith('.'));
  const sigla = (partes[0]?.[0] ?? '') + (partes.length > 1 ? partes.at(-1)[0] : '');
  return sigla.toUpperCase() || '?';
}

// "2026-08-12T10:30:00" -> partes prontas para o cartão.
export function partesData(dataHora) {
  const data = new Date(dataHora);
  return {
    dia: String(data.getDate()).padStart(2, '0'),
    mes: MESES[data.getMonth()],
    semana: DIAS[data.getDay()],
    hora: String(dataHora).slice(11, 16),
    curta: `${DIAS[data.getDay()]}, ${data.getDate()} ${MESES[data.getMonth()].toLowerCase()}`,
  };
}

export const estaCancelada = (consulta) => !!consulta?.status?.toLowerCase().startsWith('cancelad');

// Status vindo da API -> rótulo e cor do selo.
export function tipoStatus(status = '') {
  const valor = status.toLowerCase();
  if (valor.startsWith('confirm')) return 'confirmada';
  if (valor.startsWith('aguard') || valor.startsWith('pendent')) return 'aguardando';
  if (valor.startsWith('cancel')) return 'cancelada';
  if (valor.startsWith('conclu')) return 'concluida';
  return 'aguardando';
}

export function rotuloStatus(status) {
  return {
    confirmada: 'Confirmada',
    aguardando: 'Aguardando confirmação',
    cancelada: 'Cancelada',
    concluida: 'Concluída',
  }[tipoStatus(status)];
}
