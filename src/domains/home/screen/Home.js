import React, { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { lerPreferencias } from '../../../api/preferencias';
import { BarraNavegacao } from '../../../components/BarraNavegacao';
import { cores } from '../../../theme/tema';
import { emBreve } from '../../../utils/emBreve';
import { UnidadesProximas } from '../../clinica/components/UnidadesProximas';
import { useAbrirConsultaDoLembrete } from '../../consultas/hooks/useAbrirConsultaDoLembrete';
import { useConsultas } from '../../consultas/hooks/useConsultas';
import { ativarSincronizacaoAgenda } from '../../consultas/services/sincronizacaoAgenda';
import { formatarDataHora } from '../../consultas/utils/formatarConsulta';
import { useUsuario } from '../../login/hooks/useUsuario';
import { useMedicos } from '../../medicos/hooks/useMedicos';
import { AcoesRapidas } from '../components/AcoesRapidas';
import { AgendarConsulta } from '../components/AgendarConsulta';
import { CalendarDays, ClipboardList } from 'lucide-react-native';
import { Atalho } from '../components/Atalho';
import { CabecalhoHome } from '../components/CabecalhoHome';
import { Especialidades } from '../components/Especialidades';
import { ProximaConsulta } from '../components/ProximaConsulta';

export function Home({ navigation }) {
  const { top } = useSafeAreaInsets();
  const usuario = useUsuario();
  const { proxima, carregando, erro, buscarConsultas } = useConsultas();
  // Os médicos vêm daqui e descem para os componentes: uma busca só por tela.
  const { medicos } = useMedicos();
  const [verUnidades, setVerUnidades] = useState(false);
  const [fotoPerfil, setFotoPerfil] = useState(null);

  // A foto fica nas preferências do aparelho (tela de Perfil). Lida a cada foco:
  // trocou a foto no Perfil e voltou, o cabeçalho já mostra a nova.
  useFocusEffect(useCallback(() => {
    lerPreferencias().then((preferencias) => setFotoPerfil(preferencias.fotoPerfil));
  }, []));

  // A Home é a primeira tela depois do login: daqui em diante a agenda passa a
  // ser sincronizada em segundo plano (desligada de novo ao sair da conta).
  useEffect(() => { ativarSincronizacaoAgenda(); }, []);
  useAbrirConsultaDoLembrete(navigation);

  // String() nos dois lados: o json-server mistura id numérico e textual.
  const medico = proxima && medicos.find((m) => String(m.id) === String(proxima.medicoId));

  const agendar = () => navigation.navigate('Agendamento');

  const abrirSinaisVitais = () => {
    // A leitura é salva junto da consulta: sem consulta, ficaria órfã no prontuário.
    if (!proxima) {
      Alert.alert('Nenhuma consulta marcada', 'Os sinais vitais são enviados para uma consulta agendada.');
      return;
    }
    navigation.navigate('SinaisVitais', { consultaId: proxima.id });
  };

  const abrirAvisos = () => {
    Alert.alert('Avisos', proxima
      ? `Próxima consulta: ${formatarDataHora(proxima.dataHora)}`
      : 'Nenhum aviso por enquanto.');
  };

  return (
    <View style={styles.tela}>
      <ScrollView
        contentContainerStyle={[styles.conteudo, { paddingTop: top + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        <CabecalhoHome
          nomeCompleto={usuario?.nome}
          fotoPerfil={fotoPerfil}
          temAviso={Boolean(proxima)}
          onAvisos={abrirAvisos}
        />
        {usuario?.perfil === 'medico' && (
          <Atalho titulo="Minha agenda" descricao="Consultas marcadas com você" Icone={CalendarDays}
            onPress={() => navigation.navigate('AgendaMedico')} />
        )}
        {usuario?.perfil === 'recepcao' && (
          <Atalho titulo="Cadastros" descricao="Pacientes, médicos, especialidades e horários" Icone={ClipboardList}
            onPress={() => navigation.navigate('Cadastros')} />
        )}
        <ProximaConsulta
          consulta={proxima}
          medico={medico}
          carregando={carregando}
          erro={erro}
          onDetalhes={() => navigation.navigate('Consulta', { consultaId: proxima.id })}
          onReagendar={() => navigation.navigate('Agendamento', { especialidade: medico?.especialidade, medicoId: medico?.id, consultaOriginalId: proxima?.id })}
          onAgendar={agendar}
          onTentarNovamente={buscarConsultas}
        />
        <AgendarConsulta onPress={agendar} />
        <AcoesRapidas
          onExames={() => emBreve('A lista de exames')}
          onComoChegar={() => setVerUnidades(true)}
          onSinaisVitais={abrirSinaisVitais}
        />
        <Especialidades medicos={medicos} />
      </ScrollView>

      <BarraNavegacao ativa="Home" />
      <UnidadesProximas visivel={verUnidades} onFechar={() => setVerUnidades(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { paddingHorizontal: 20, paddingBottom: 24, gap: 18 },
});
