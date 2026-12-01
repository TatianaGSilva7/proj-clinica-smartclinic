import React from 'react';
import { View, Text, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { Gradiente } from '../../../components/Gradiente';
import { cores, fontes, sombras } from '../../../theme/tema';
import { iniciais } from '../../../utils/nome';
import { CLINICA } from '../../clinica/services/clinicaService';
import { formatarDataHora, tempoAte } from '../../consultas/utils/formatarConsulta';

// Card azul da Home. Sempre mostra dado real: sem consulta marcada ou com erro,
// diz isso, em vez de exibir uma consulta de exemplo.
export function ProximaConsulta({
  consulta,
  medico,
  carregando,
  erro,
  onDetalhes,
  onReagendar,
  onAgendar,
  onTentarNovamente,
}) {
  return (
    <View style={styles.sombra}>
      <View style={styles.card}>
        <Gradiente />
        {carregando && (
          <View style={styles.centro}>
            <ActivityIndicator color={cores.branco} />
          </View>
        )}
        {!carregando && erro && (
          <Mensagem
            titulo="Não foi possível carregar"
            texto="Confira sua conexão e tente de novo."
            acao="Tentar novamente"
            onAcao={onTentarNovamente}
          />
        )}
        {!carregando && !erro && !consulta && (
          <Mensagem
            titulo="Nenhuma consulta marcada"
            texto="Quando você agendar, ela aparece aqui."
            acao="Agendar consulta"
            onAcao={onAgendar}
          />
        )}
        {!carregando && !erro && consulta && (
          <Detalhes
            consulta={consulta}
            medico={medico}
            onDetalhes={onDetalhes}
            onReagendar={onReagendar}
          />
        )}
      </View>
    </View>
  );
}

function Detalhes({ consulta, medico, onDetalhes, onReagendar }) {
  const local = [medico?.especialidade, CLINICA.unidade].filter(Boolean).join(' · ');

  return (
    <>
      <View style={styles.topo}>
        <Etiqueta />
        <Text style={styles.quando}>{tempoAte(consulta.dataHora)}</Text>
      </View>

      <Text style={styles.data} adjustsFontSizeToFit numberOfLines={1}>
        {formatarDataHora(consulta.dataHora)}
      </Text>

      <View style={styles.medico}>
        <View style={styles.iniciais}>
          <Text style={styles.iniciaisTexto}>{iniciais(medico?.nome)}</Text>
        </View>
        <View style={styles.flex}>
          <Text style={styles.nome} numberOfLines={1}>
            {medico?.nome ?? 'Médico a confirmar'}
          </Text>
          <Text style={styles.local} numberOfLines={1}>{local}</Text>
        </View>
      </View>

      <View style={styles.botoes}>
        <BotaoCard titulo="Ver detalhes" onPress={onDetalhes} cheio />
        <BotaoCard titulo="Reagendar" onPress={onReagendar} />
      </View>
    </>
  );
}

function Mensagem({ titulo, texto, acao, onAcao }) {
  return (
    <>
      <View style={styles.topo}>
        <Etiqueta />
      </View>
      <View>
        <Text style={styles.data}>{titulo}</Text>
        <Text style={styles.local}>{texto}</Text>
      </View>
      <View style={styles.botoes}>
        <BotaoCard titulo={acao} onPress={onAcao} cheio />
      </View>
    </>
  );
}

function Etiqueta() {
  return (
    <View style={styles.etiqueta}>
      <Text style={styles.etiquetaTexto}>Próxima consulta</Text>
    </View>
  );
}

function BotaoCard({ titulo, onPress, cheio = false }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.botao,
        cheio ? styles.botaoCheio : styles.botaoContorno,
        pressed && styles.pressionado,
      ]}
    >
      <Text style={[styles.botaoTexto, cheio && styles.botaoTextoCheio]}>{titulo}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  // Sombra e recorte em Views separadas, para o overflow não cortar a sombra.
  sombra: { borderRadius: 24, boxShadow: sombras.forte },
  card: {
    minHeight: 220,
    padding: 20,
    gap: 14,
    borderRadius: 24,
    overflow: 'hidden',
    justifyContent: 'space-between',
  },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  etiqueta: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  etiquetaTexto: { fontFamily: fontes.semibold, fontSize: 12, color: cores.branco },
  quando: { fontFamily: fontes.semibold, fontSize: 12, color: cores.branco },

  data: {
    fontFamily: fontes.extrabold,
    fontSize: 23,
    letterSpacing: -0.4,
    color: cores.branco,
  },

  medico: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iniciais: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  iniciaisTexto: { fontFamily: fontes.bold, fontSize: 15, color: cores.branco },
  nome: { fontFamily: fontes.bold, fontSize: 15, color: cores.branco },
  local: { fontFamily: fontes.media, fontSize: 13, color: '#E3E7FF' },

  botoes: { flexDirection: 'row', gap: 10 },
  botao: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoCheio: { backgroundColor: cores.branco },
  botaoContorno: { borderWidth: 1.5, borderColor: 'rgba(255, 255, 255, 0.35)' },
  botaoTexto: { fontFamily: fontes.bold, fontSize: 14, color: cores.branco },
  botaoTextoCheio: { color: cores.titulo },
  pressionado: { opacity: 0.8 },
});
