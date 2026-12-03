import { useCallback, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { SessaoExpirada } from '../../../api/http';
import { descreverLembrete } from '../../../services/descreverLembrete';
import { cancelarLembrete, sincronizarLembretes, situacaoLembrete } from '../../../services/lembretes';
import { useEncerrarSessao } from '../../login/hooks/useEncerrarSessao';
import { buscarMedicos } from '../../medicos/services/medicosService';
import { buscarConsultas, cancelarConsulta } from '../services/consultasService';
import { descreverEnvioSms, pedirEnvioPeloServidor } from '../../../services/sms';
import { idUsuarioLogado } from '../utils/consultasDoUsuario';
import { estaCancelada } from '../utils/formatacao';

// Consultas do usuário logado, já com o médico de cada uma e separadas em
// próximas (futuras e ativas) e anteriores (passadas ou canceladas).
export function useMinhasConsultas() {
  const encerrarSessao = useEncerrarSessao();
  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [cancelando, setCancelando] = useState(null);
  // Frase sobre o SMS do último cancelamento, mostrada acima da lista.
  const [avisoSms, setAvisoSms] = useState(null);
  // Frase sobre o lembrete do último cancelamento, conferida no sistema.
  const [avisoLembrete, setAvisoLembrete] = useState(null);
  const emCurso = useRef(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [consultas, medicos, usuarioId] = await Promise.all([
        buscarConsultas(),
        buscarMedicos(),
        idUsuarioLogado(),
      ]);
      setDados({ consultas, medicos, usuarioId });
      // Mantém os lembretes do aparelho em dia com o servidor (ex.: consulta
      // cancelada pela recepção). Falhar aqui não impede de mostrar a lista.
      const minhas = consultas.filter((c) => usuarioId != null && String(c.usuarioId) === String(usuarioId));
      sincronizarLembretes(minhas).catch(() => {});
    } catch (e) {
      if (e instanceof SessaoExpirada) {
        encerrarSessao('Sessão expirada');
        return;
      }
      setErro('Não foi possível carregar suas consultas.');
    } finally {
      setCarregando(false);
    }
  }, []);

  // Recarrega ao voltar para a tela (ex.: depois de agendar ou cancelar nos detalhes).
  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  const { proximas, anteriores } = useMemo(() => {
    if (!dados) return { proximas: [], anteriores: [] };
    const agora = new Date();
    const doUsuario = dados.consultas
      // Só as do usuário logado. Sem saber quem é, ou sem usuarioId na consulta,
      // não mostramos: a lista não pode exibir consulta de outro paciente.
      .filter((c) => dados.usuarioId != null && c.usuarioId != null && String(c.usuarioId) === String(dados.usuarioId))
      .map((c) => ({ ...c, medico: dados.medicos.find((m) => String(m.id) === String(c.medicoId)) ?? null }));

    const futuras = doUsuario
      .filter((c) => new Date(c.dataHora) >= agora && !estaCancelada(c))
      .sort((a, b) => new Date(a.dataHora) - new Date(b.dataHora));
    const passadas = doUsuario
      .filter((c) => new Date(c.dataHora) < agora || estaCancelada(c))
      .sort((a, b) => new Date(b.dataHora) - new Date(a.dataHora));
    return { proximas: futuras, anteriores: passadas };
  }, [dados]);

  const cancelar = useCallback(async (consulta) => {
    if (emCurso.current) return false;
    emCurso.current = true;
    setCancelando(consulta.id);
    try {
      const { medico, ...semMedico } = consulta;
      const atualizada = await cancelarConsulta(semMedico);
      await cancelarLembrete(consulta.id);
      // Prova para o paciente: pergunta ao sistema se o lembrete saiu mesmo.
      const lembrete = await situacaoLembrete(atualizada).catch(() => ({ situacao: 'falha' }));
      setAvisoLembrete(descreverLembrete(lembrete.situacao === 'agendado' ? { situacao: 'nao-removido' } : lembrete));
      // Sem await: a lista não espera o SMS; o aviso se atualiza quando o servidor responder.
      setAvisoSms(descreverEnvioSms('cancelamento', null));
      pedirEnvioPeloServidor(consulta.id, 'cancelamento')
        .then((resultado) => setAvisoSms(descreverEnvioSms('cancelamento', resultado)));
      setDados((atual) => ({
        ...atual,
        consultas: atual.consultas.map((c) => (c.id === atualizada.id ? atualizada : c)),
      }));
      return true;
    } catch (e) {
      if (e instanceof SessaoExpirada) {
        encerrarSessao('Sessão expirada');
        return false;
      }
      setErro('Não foi possível cancelar a consulta. Tente novamente.');
      return false;
    } finally {
      emCurso.current = false;
      setCancelando(null);
    }
  }, []);

  return { proximas, anteriores, carregando, erro, cancelando, avisoLembrete, avisoSms, carregar, cancelar };
}
