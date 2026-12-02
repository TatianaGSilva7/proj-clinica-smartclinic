import { useCallback, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { SessaoExpirada } from '../../../api/http';
import { useEncerrarSessao } from '../../login/hooks/useEncerrarSessao';
import { buscarPerfil } from '../../login/services/authService';
import { buscarMedicos } from '../../medicos/services/medicosService';
import { buscarConsultas, cancelarConsulta } from '../services/consultasService';
import { estaCancelada } from '../utils/formatacao';

// Consultas do usuário logado, já com o médico de cada uma e separadas em
// próximas (futuras e ativas) e anteriores (passadas ou canceladas).
export function useMinhasConsultas() {
  const encerrarSessao = useEncerrarSessao();
  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [cancelando, setCancelando] = useState(null);
  const emCurso = useRef(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [consultas, medicos, perfil] = await Promise.all([
        buscarConsultas(),
        buscarMedicos(),
        buscarPerfil().catch(() => null),
      ]);
      setDados({ consultas, medicos, perfil });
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
      // Consultas antigas do mock não têm usuarioId: mostramos para não sumirem.
      .filter((c) => !c.usuarioId || !dados.perfil || String(c.usuarioId) === String(dados.perfil.id))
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

  return { proximas, anteriores, carregando, erro, cancelando, carregar, cancelar };
}
