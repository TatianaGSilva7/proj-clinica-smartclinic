import { useCallback, useEffect, useState } from 'react';
import { SessaoExpirada } from '../../../api/http';
import { avisar, confirmar } from '../../../components/confirmar';
import { useEncerrarSessao } from '../../login/hooks/useEncerrarSessao';
import { formularioVazio, validarFormulario } from '../recursos';
import { atualizar, criar, excluir, listar } from '../services/cadastrosService';

// Estado de um cadastro (lista + formulário de criar/editar), igual para todos
// os recursos. Segue o mesmo fluxo do useMedicos: escreve e depois recarrega a
// lista, para a tela mostrar o que está no servidor e não só o que foi digitado.
export function useCadastro(recurso) {
  const encerrarSessao = useEncerrarSessao();
  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [formulario, setFormulario] = useState(() => formularioVazio(recurso));
  const [editandoId, setEditandoId] = useState(null); // null = cadastrando
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState(null);

  // 401: a sessão acabou, volta ao Login em vez de "erro ao carregar" para sempre.
  const sessaoExpirou = (e) => {
    if (e instanceof SessaoExpirada) {
      encerrarSessao('Sessão expirada');
      return true;
    }
    return false;
  };

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      setItens(await listar(recurso.rota));
    } catch (e) {
      if (!sessaoExpirou(e)) setErro(`Não foi possível carregar ${recurso.titulo.toLowerCase()}.`);
    } finally {
      setCarregando(false);
    }
  }, [recurso]);

  useEffect(() => { carregar(); }, [carregar]);

  const limpar = () => {
    setFormulario(formularioVazio(recurso));
    setEditandoId(null);
  };

  const salvar = async () => {
    const problema = validarFormulario(recurso, formulario);
    if (problema) {
      avisar('Confira os dados', problema);
      return;
    }
    setSalvando(true); // trava o botão: evita enviar duas vezes
    setMensagem(null);
    try {
      // Só os campos do formulário (trim): nada de lixo de edição indo para a API.
      const dados = Object.fromEntries(recurso.campos.map((c) => [c.chave, String(formulario[c.chave] ?? '').trim()]));
      if (editandoId === null) {
        await criar(recurso.rota, dados);
        setMensagem(`Cadastro de ${recurso.singular} salvo.`);
      } else {
        await atualizar(recurso.rota, editandoId, { ...dados, id: editandoId });
        setMensagem(`Dados de ${recurso.singular} atualizados.`);
      }
      limpar();
      await carregar();
    } catch (e) {
      if (!sessaoExpirou(e)) avisar('Não foi possível salvar', 'Verifique sua conexão e tente novamente.');
    } finally {
      setSalvando(false);
    }
  };

  const editar = (item) => {
    setFormulario({ ...formularioVazio(recurso), ...item });
    setEditandoId(item.id);
    setMensagem(null);
  };

  const pedirExclusao = async (item, descricao) => {
    const ok = await confirmar(`Excluir ${recurso.singular}?`, `${descricao} será removido(a) do cadastro.`, 'Excluir');
    if (!ok) return;
    try {
      await excluir(recurso.rota, item.id);
      if (editandoId === item.id) limpar();
      await carregar();
    } catch (e) {
      if (!sessaoExpirou(e)) avisar('Não foi possível excluir', 'Verifique sua conexão e tente novamente.');
    }
  };

  return {
    itens, carregando, erro, formulario, setFormulario, editandoId, salvando, mensagem,
    carregar, salvar, editar, cancelarEdicao: limpar, pedirExclusao,
  };
}
