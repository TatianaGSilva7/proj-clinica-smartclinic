import React, { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Plus } from 'lucide-react-native';
import { BarraNavegacao } from '../../../components/BarraNavegacao';
import { confirmar } from '../../../components/confirmar';
import { cores, sombra } from '../../../theme/cores';
import { SeloStatus } from '../components/SeloStatus';
import { useMinhasConsultas } from '../hooks/useMinhasConsultas';
import { especialidadeDe, partesData, tipoStatus } from '../utils/formatacao';

function CartaoConsulta({ consulta, destaque, cancelando, onDetalhes, onCancelar }) {
  const data = partesData(consulta.dataHora);
  const podeCancelar = !!onCancelar && ['confirmada', 'aguardando'].includes(tipoStatus(consulta.status));
  const nome = consulta.medico?.nome ?? 'Médico não encontrado';

  return (
    <View style={[styles.cartao, sombra]}>
      <View style={styles.linha}>
        <View style={[styles.data, destaque && styles.dataDestaque]}>
          <Text style={[styles.dataDia, destaque && styles.branco]}>{data.dia}</Text>
          <Text style={[styles.dataMes, destaque && styles.branco]}>{data.mes}</Text>
        </View>
        <View style={styles.flex}>
          <SeloStatus status={consulta.status} />
          <Text style={styles.medico} numberOfLines={1}>{nome}</Text>
          <Text style={styles.secundario} numberOfLines={1}>
            {especialidadeDe(consulta.medico?.especialidade)} · {data.semana}, {data.hora}
          </Text>
        </View>
      </View>
      {(onDetalhes || podeCancelar) && (
        <View style={styles.acoes}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Detalhes da consulta com ${nome}`}
            onPress={onDetalhes}
            style={({ pressed }) => [styles.botao, styles.botaoDetalhes, pressed && styles.pressionado]}
          >
            <Text style={styles.textoDetalhes}>Detalhes</Text>
          </Pressable>
          {podeCancelar && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Cancelar consulta com ${nome}`}
              disabled={cancelando}
              onPress={onCancelar}
              style={({ pressed }) => [styles.botao, styles.botaoCancelar, (pressed || cancelando) && styles.pressionado]}
            >
              {cancelando
                ? <ActivityIndicator size="small" color={cores.vermelho} />
                : <Text style={styles.textoCancelar}>Cancelar</Text>}
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

export function MinhasConsultasScreen({ navigation }) {
  const [aba, setAba] = useState('proximas');
  const {
    proximas, anteriores, carregando, erro, cancelando, avisoLembrete, avisoSms, carregar, cancelar,
  } = useMinhasConsultas();
  const lista = aba === 'proximas' ? proximas : anteriores;

  async function pedirCancelamento(consulta) {
    const ok = await confirmar(
      'Cancelar consulta?',
      `A consulta com ${consulta.medico?.nome ?? 'o médico'} em ${partesData(consulta.dataHora).curta}, às ${partesData(consulta.dataHora).hora}, será cancelada.`,
      'Cancelar consulta',
    );
    if (ok) cancelar(consulta);
  }

  return (
    <SafeAreaView style={styles.tela} edges={['top', 'left', 'right']}>
      <View style={styles.cabecalho}>
        <Text accessibilityRole="header" style={styles.titulo}>Minhas consultas</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Agendar nova consulta"
          onPress={() => navigation.navigate('Agendamento')}
          style={({ pressed }) => [styles.novo, pressed && styles.pressionado]}
        >
          <Plus size={20} color={cores.branco} />
        </Pressable>
      </View>

      <View style={styles.abasArea}>
      <View style={styles.abas} accessibilityRole="tablist">
        {[
          { chave: 'proximas', rotulo: `Próximas · ${proximas.length}` },
          { chave: 'anteriores', rotulo: 'Anteriores' },
        ].map(({ chave, rotulo }) => (
          <Pressable
            key={chave}
            accessibilityRole="tab"
            accessibilityState={{ selected: aba === chave }}
            onPress={() => setAba(chave)}
            style={[styles.aba, aba === chave && [styles.abaAtiva, sombra]]}
          >
            <Text style={[styles.abaTexto, aba === chave && styles.abaTextoAtivo]}>{rotulo}</Text>
          </Pressable>
        ))}
      </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.conteudo}
        refreshControl={<RefreshControl refreshing={carregando && !!lista.length} onRefresh={carregar} tintColor={cores.roxo} />}
      >
        {carregando && !lista.length && <ActivityIndicator color={cores.roxo} style={styles.espaco} />}
        {(avisoLembrete || avisoSms) && (
          <View accessibilityLiveRegion="polite" style={styles.avisoCancelamento}>
            {avisoLembrete && <Text style={styles.avisoTexto}>{avisoLembrete}</Text>}
            {avisoSms && <Text style={styles.avisoTexto}>{avisoSms}</Text>}
          </View>
        )}
        {erro && (
          <View style={styles.aviso}>
            <Text accessibilityRole="alert" style={styles.erro}>{erro}</Text>
            <Pressable accessibilityRole="button" onPress={carregar}><Text style={styles.link}>Tentar novamente</Text></Pressable>
          </View>
        )}
        {!carregando && !erro && !lista.length && (
          <View style={styles.vazio}>
            <Text style={styles.medico}>{aba === 'proximas' ? 'Nenhuma consulta agendada' : 'Nenhuma consulta anterior'}</Text>
            {aba === 'proximas' && (
              <Pressable accessibilityRole="button" onPress={() => navigation.navigate('Agendamento')}>
                <Text style={styles.link}>Agendar uma consulta</Text>
              </Pressable>
            )}
          </View>
        )}
        {lista.map((consulta, indice) => (
          <CartaoConsulta
            key={consulta.id}
            consulta={consulta}
            destaque={aba === 'proximas' && indice === 0}
            cancelando={cancelando === consulta.id}
            onDetalhes={() => navigation.navigate('Consulta', { consultaId: consulta.id })}
            onCancelar={aba === 'proximas' ? () => pedirCancelamento(consulta) : null}
          />
        ))}
      </ScrollView>

      <BarraNavegacao ativa="MinhasConsultas" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  flex: { flex: 1, gap: 3 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cabecalho: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14, width: '100%', maxWidth: 560, alignSelf: 'center',
  },
  titulo: { color: cores.roxo, fontWeight: '800', fontSize: 23 },
  novo: { width: 44, height: 44, borderRadius: 14, backgroundColor: cores.roxo, alignItems: 'center', justifyContent: 'center' },
  abasArea: { paddingHorizontal: 16, marginBottom: 6, width: '100%', maxWidth: 560, alignSelf: 'center' },
  abas: { flexDirection: 'row', backgroundColor: cores.roxoClaro, borderRadius: 14, padding: 4 },
  aba: { flex: 1, minHeight: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  abaAtiva: { backgroundColor: cores.branco },
  abaTexto: { fontSize: 14, color: cores.textoSecundario, fontWeight: '600' },
  abaTextoAtivo: { color: cores.roxo, fontWeight: '700' },
  conteudo: { padding: 16, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
  cartao: { backgroundColor: cores.branco, borderRadius: 18, padding: 14, gap: 12 },
  data: { width: 52, height: 56, borderRadius: 14, backgroundColor: cores.roxoClaro, alignItems: 'center', justifyContent: 'center' },
  dataDestaque: { backgroundColor: cores.roxo },
  dataDia: { fontSize: 20, fontWeight: '800', color: cores.roxo },
  dataMes: { fontSize: 11, fontWeight: '700', color: cores.roxo, letterSpacing: 0.5 },
  branco: { color: cores.branco },
  medico: { fontSize: 15, fontWeight: '700', color: cores.texto },
  secundario: { fontSize: 13, color: cores.textoSecundario },
  acoes: { flexDirection: 'row', gap: 10 },
  botao: { flex: 1, minHeight: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  botaoDetalhes: { backgroundColor: cores.roxoClaro },
  botaoCancelar: { backgroundColor: cores.vermelhoClaro },
  textoDetalhes: { color: cores.roxo, fontWeight: '700', fontSize: 14 },
  textoCancelar: { color: cores.vermelho, fontWeight: '700', fontSize: 14 },
  pressionado: { opacity: 0.6 },
  espaco: { marginTop: 24 },
  aviso: { gap: 6, alignItems: 'center', padding: 12 },
  avisoCancelamento: { backgroundColor: cores.roxoClaro, borderRadius: 12, padding: 10, gap: 4 },
  avisoTexto: { color: cores.roxo, fontSize: 13, fontWeight: '600' },
  erro: { color: cores.vermelho, fontSize: 14, textAlign: 'center' },
  link: { color: cores.roxo, fontWeight: '700', fontSize: 14, padding: 8 },
  vazio: { alignItems: 'center', gap: 6, paddingVertical: 32 },
});
