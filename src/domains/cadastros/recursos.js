// Definição de cada cadastro (CRUD) da recepção: rota na API, campos do
// formulário, validação e o resumo mostrado na lista. A tela é uma só
// (CadastroScreen) e se monta a partir daqui: um cadastro novo = uma entrada nova.

export const DIAS_SEMANA = [
  'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo',
];

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const minutos = (hora) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5));

export const RECURSOS = {
  pacientes: {
    titulo: 'Pacientes',
    singular: 'paciente',
    rota: '/pacientes',
    campos: [
      { chave: 'nome', rotulo: 'Nome completo', obrigatorio: true },
      { chave: 'cpf', rotulo: 'CPF', placeholder: '000.000.000-00', teclado: 'number-pad', obrigatorio: true },
      { chave: 'dataNascimento', rotulo: 'Data de nascimento', placeholder: 'AAAA-MM-DD' },
      { chave: 'telefone', rotulo: 'Telefone', placeholder: '(31) 90000-0000', teclado: 'phone-pad' },
      { chave: 'email', rotulo: 'E-mail', teclado: 'email-address' },
    ],
    validar: (f) => {
      if (f.cpf && f.cpf.replace(/\D/g, '').length !== 11) return 'O CPF precisa ter 11 dígitos.';
      if (f.dataNascimento && !DATA.test(f.dataNascimento)) return 'Use a data no formato AAAA-MM-DD.';
      if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) return 'E-mail inválido.';
      return null;
    },
    resumo: (item) => [item.cpf, item.telefone].filter(Boolean).join(' · '),
  },

  especialidades: {
    titulo: 'Especialidades',
    singular: 'especialidade',
    rota: '/especialidades',
    campos: [{ chave: 'nome', rotulo: 'Nome', placeholder: 'Ex.: Cardiologia', obrigatorio: true }],
    validar: () => null,
    resumo: () => '',
  },

  horarios: {
    titulo: 'Horários disponíveis',
    singular: 'horário',
    rota: '/horarios',
    campos: [
      { chave: 'medicoId', rotulo: 'Médico', tipo: 'medico', obrigatorio: true },
      { chave: 'diaSemana', rotulo: 'Dia da semana', tipo: 'opcoes', opcoes: DIAS_SEMANA, obrigatorio: true },
      { chave: 'horaInicio', rotulo: 'Início', placeholder: '08:00', teclado: 'numbers-and-punctuation', obrigatorio: true },
      { chave: 'horaFim', rotulo: 'Fim', placeholder: '12:00', teclado: 'numbers-and-punctuation', obrigatorio: true },
    ],
    validar: (f) => {
      if (!HORA.test(f.horaInicio) || !HORA.test(f.horaFim)) return 'Use os horários no formato HH:MM (ex.: 08:00).';
      // O agendamento oferece horários de 30 em 30 minutos dentro da faixa.
      if (minutos(f.horaFim) - minutos(f.horaInicio) < 30) return 'O fim precisa ser pelo menos 30 minutos depois do início.';
      return null;
    },
    resumo: (item, { nomeMedico }) => `${nomeMedico(item.medicoId)} · ${item.diaSemana} · ${item.horaInicio}–${item.horaFim}`,
  },
};

export function formularioVazio(recurso) {
  return Object.fromEntries(recurso.campos.map((c) => [c.chave, '']));
}

// Validação comum (obrigatórios) + a específica do cadastro. null = ok.
export function validarFormulario(recurso, formulario) {
  const faltando = recurso.campos.find((c) => c.obrigatorio && !String(formulario[c.chave] ?? '').trim());
  if (faltando) return `Preencha o campo "${faltando.rotulo}".`;
  return recurso.validar(formulario);
}
