import React, { useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Especialidades } from "../components/Especialidades";
import { AcoesRapias } from "../components/AcoesRapidas";
import { ProximaConsulta } from "../components/ProximaConsulta";
import { ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useConsultas } from "../../consultas/hooks/useConsultas";
import { UnidadesProximas } from "../../clinica/components/UnidadesProximas";
import { BarraNavegacao } from "../../../components/BarraNavegacao";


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

    const { proxima } = useConsultas()
    const [verUnidades, setVerUnidades] = useState(false);

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }} edges={["top", "left", "right"]}>
            <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ paddingBottom: 24 }}
                showsVerticalScrollIndicator={false}
            >
                <ProximaConsulta
                    onDetalhes={() => navigation.navigate('Consulta', proxima ? { consultaId: proxima.id } : undefined)}
                    onReagendar={() => navigation.navigate('MinhasConsultas')}
                />
                <AcoesRapias onUnits={() => setVerUnidades(true)} />
                <Especialidades onSelecionar={(especialidade) => navigation.navigate('Agendamento', { especialidade })} />
            </ScrollView>
            <BarraNavegacao ativa="Home" />
            <UnidadesProximas visivel={verUnidades} onFechar={() => setVerUnidades(false)} />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { paddingHorizontal: 20, paddingBottom: 24, gap: 18 },
});
