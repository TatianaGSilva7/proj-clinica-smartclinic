import { get, post, put, remover } from '../../../api/http';

// CRUD genérico: a rota vem da definição do cadastro (recursos.js).
export const listar = (rota) => get(rota);
export const criar = (rota, dados) => post(rota, dados);
export const atualizar = (rota, id, dados) => put(`${rota}/${id}`, dados);
export const excluir = (rota, id) => remover(`${rota}/${id}`);
