import { get, post, put, remover } from "../../../api/http";

export async function buscarConsultas() {
  return get('/consultas');
}

export async function buscarHorarios() {
  return get('/horarios');
}

export async function buscarConsultaPorId(id) {
  return get(`/consultas/${id}`);
}

export async function atualizarConsulta(id, dados) {
  return put(`/consultas/${id}`, dados);
}

export async function excluirConsulta(id) {
  return remover(`/consultas/${id}`);
}

export async function criarConsulta(dados) {
  return post('/consultas', dados);
}

// Cancelar não apaga a consulta: ela continua no histórico ("Anteriores").
export async function cancelarConsulta(consulta) {
  return put(`/consultas/${consulta.id}`, { ...consulta, status: 'Cancelada' });
}

