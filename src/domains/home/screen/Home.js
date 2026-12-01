import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BarraNavegacao } from '../../../components/BarraNavegacao';
import { cores } from '../../../theme/tema';
import { emBreve } from '../../../utils/emBreve';
import { UnidadesProximas } from '../../clinica/components/UnidadesProximas';
import { useConsultas } from '../../consultas/hooks/useConsultas';
import { formatarDataHora } from '../../consultas/utils/formatarConsulta';
import { useEncerrarSessao } from '../../login/hooks/useEncerrarSessao';
import { useUsuario } from '../../login/hooks/useUsuario';
import { useMedicos } from '../../medicos/hooks/useMedicos';
import { AcoesRapidas } from '../components/AcoesRapidas';
import { AgendarConsulta } from '../components/AgendarConsulta';
import { CabecalhoHome } from '../components/CabecalhoHome';
import { Especialidades } from '../components/Especialidades';
import { ProximaConsulta } from '../components/ProximaConsulta';

export function Home({ navigation }) {
  const { top } = useSafeAreaInsets();
  const usuario = useUsuario();
  const { proxima, carregando, erro, buscarConsultas } = useConsultas();
  // Os médicos vêm daqui e descem para os componentes: uma busca só por tela.
  const { medicos } = useMedicos();
  const encerrarSessao = useEncerrarSessao();
  const [verUnidades, setVerUnidades] = useState(false);

  // String() nos dois lados: o json-server mistura id numérico e textual.
  const medico = proxima && medicos.find((m) => String(m.id) === String(proxima.medicoId));

  const agendar = () => emBreve('O agendamento de consultas');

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

  // Enquanto não há tela de perfil, a aba oferece ao menos a saída da conta.
  const abrirPerfil = () => {
    Alert.alert(usuario?.nome ?? 'Perfil', 'A tela de perfil ainda não está disponível.', [
      { text: 'Fechar', style: 'cancel' },
      { text: 'Sair da conta', style: 'destructive', onPress: () => encerrarSessao() },
    ]);
  };

  const abas = {
    consultas: () => emBreve('A lista de consultas'),
    saude: abrirSinaisVitais,
    perfil: abrirPerfil,
  };

  return (
    <View style={styles.tela}>
      <ScrollView
        contentContainerStyle={[styles.conteudo, { paddingTop: top + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        <CabecalhoHome
          nomeCompleto={usuario?.nome}
          temAviso={Boolean(proxima)}
          onAvisos={abrirAvisos}
        />
        <ProximaConsulta
          consulta={proxima}
          medico={medico}
          carregando={carregando}
          erro={erro}
          onDetalhes={() => navigation.navigate('Consulta', { consultaId: proxima.id })}
          onReagendar={() => emBreve('O reagendamento')}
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

      <BarraNavegacao ativa="inicio" onSelecionar={(aba) => abas[aba]()} />
      <UnidadesProximas visivel={verUnidades} onFechar={() => setVerUnidades(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { paddingHorizontal: 20, paddingBottom: 24, gap: 18 },
});
