import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { SessaoExpirada } from '../../../api/http';
import { useEncerrarSessao } from '../../login/hooks/useEncerrarSessao';
import { buscarConsultas } from '../services/consultasService';
import { usuarioLogado } from '../utils/consultasDoUsuario';
import { estaCancelada } from '../utils/formatacao';

// Agenda do médico logado: as consultas marcadas COM ele (medicoId), separadas
// em próximas (futuras e ativas) e anteriores (passadas ou canceladas).
// O vínculo login -> médico vem do campo medicoId devolvido pela API de auth.
export function useAgendaMedico() {
  const encerrarSessao = useEncerrarSessao();
  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [consultas, usuario] = await Promise.all([buscarConsultas(), usuarioLogado()]);
      if (usuario?.perfil !== 'medico' || !usuario.medicoId) {
        setDados(null);
        setErro('Esta agenda é exclusiva para médicos. Se você é médico, saia e entre novamente.');
        return;
      }
      setDados({ consultas, medicoId: usuario.medicoId });
    } catch (e) {
      if (e instanceof SessaoExpirada) {
        encerrarSessao('Sessão expirada');
        return;
      }
      setErro('Não foi possível carregar sua agenda.');
    } finally {
      setCarregando(false);
    }
  }, []);

  // Recarrega ao voltar para a tela: pacientes podem ter marcado ou cancelado.
  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  const { proximas, anteriores } = useMemo(() => {
    if (!dados) return { proximas: [], anteriores: [] };
    const agora = new Date();
    const doMedico = dados.consultas.filter((c) => String(c.medicoId) === String(dados.medicoId));
    return {
      proximas: doMedico
        .filter((c) => new Date(c.dataHora) >= agora && !estaCancelada(c))
        .sort((a, b) => new Date(a.dataHora) - new Date(b.dataHora)),
      anteriores: doMedico
        .filter((c) => new Date(c.dataHora) < agora || estaCancelada(c))
        .sort((a, b) => new Date(b.dataHora) - new Date(a.dataHora)),
    };
  }, [dados]);

  return { proximas, anteriores, carregando, erro, carregar };
}
