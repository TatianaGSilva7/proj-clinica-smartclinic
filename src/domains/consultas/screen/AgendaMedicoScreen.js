import React, { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import { cores, sombra } from '../../../theme/cores';
import { SeloStatus } from '../components/SeloStatus';
import { useAgendaMedico } from '../hooks/useAgendaMedico';
import { partesData } from '../utils/formatacao';

// Agrupa por dia ("seg, 7 de dez.") mantendo a ordem em que as consultas chegam.
function porDia(consultas) {
  const grupos = new Map();
  for (const consulta of consultas) {
    const dia = new Date(consulta.dataHora).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' });
    if (!grupos.has(dia)) grupos.set(dia, []);
    grupos.get(dia).push(consulta);
  }
  return [...grupos.entries()];
}

function LinhaConsulta({ consulta }) {
  const data = partesData(consulta.dataHora);
  // O nome do paciente ainda não vem da API: os cadastros de pacientes e de
  // usuários do login não estão ligados. Por enquanto mostramos a conta.
  const paciente = consulta.usuarioId != null ? `Paciente · conta #${consulta.usuarioId}` : 'Paciente não identificado';
  return (
    <View style={[styles.cartao, sombra, styles.linha]} accessible accessibilityLabel={`${data.hora}, ${paciente}, ${consulta.status}`}>
      <Text style={styles.hora}>{data.hora}</Text>
      <View style={styles.flex}>
        <Text style={styles.paciente} numberOfLines={1}>{paciente}</Text>
        <SeloStatus status={consulta.status} />
      </View>
    </View>
  );
}

export function AgendaMedicoScreen({ navigation }) {
  const [aba, setAba] = useState('proximas');
  const { proximas, anteriores, carregando, erro, carregar } = useAgendaMedico();
  const lista = aba === 'proximas' ? proximas : anteriores;

  return (
    <SafeAreaView style={styles.tela} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.cabecalho}>
        <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={navigation.goBack} hitSlop={10}>
          <ChevronLeft size={24} color={cores.roxo} />
        </Pressable>
        <Text accessibilityRole="header" style={styles.titulo}>Minha agenda</Text>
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
        {erro && (
          <View style={styles.aviso}>
            <Text accessibilityRole="alert" style={styles.erro}>{erro}</Text>
            <Pressable accessibilityRole="button" onPress={carregar}><Text style={styles.link}>Tentar novamente</Text></Pressable>
          </View>
        )}
        {!carregando && !erro && !lista.length && (
          <Text style={[styles.secundario, styles.vazio]}>
            {aba === 'proximas' ? 'Nenhuma consulta marcada com você.' : 'Nenhuma consulta anterior.'}
          </Text>
        )}
        {porDia(lista).map(([dia, consultas]) => (
          <View key={dia} style={styles.grupo}>
            <Text style={styles.dia}>{dia}</Text>
            {consultas.map((consulta) => <LinhaConsulta key={consulta.id} consulta={consulta} />)}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  flex: { flex: 1, gap: 4, alignItems: 'flex-start' },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  cabecalho: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14, width: '100%', maxWidth: 560, alignSelf: 'center',
  },
  titulo: { color: cores.roxo, fontWeight: '800', fontSize: 23 },
  abasArea: { paddingHorizontal: 16, marginBottom: 6, width: '100%', maxWidth: 560, alignSelf: 'center' },
  abas: { flexDirection: 'row', backgroundColor: cores.roxoClaro, borderRadius: 14, padding: 4 },
  aba: { flex: 1, minHeight: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  abaAtiva: { backgroundColor: cores.branco },
  abaTexto: { fontSize: 14, color: cores.textoSecundario, fontWeight: '600' },
  abaTextoAtivo: { color: cores.roxo, fontWeight: '700' },
  conteudo: { padding: 16, gap: 18, width: '100%', maxWidth: 560, alignSelf: 'center' },
  grupo: { gap: 8 },
  dia: { fontSize: 13, fontWeight: '700', color: cores.textoSecundario, textTransform: 'capitalize' },
  cartao: { backgroundColor: cores.branco, borderRadius: 16, padding: 14 },
  hora: { fontSize: 17, fontWeight: '800', color: cores.roxo, minWidth: 52 },
  paciente: { fontSize: 15, fontWeight: '700', color: cores.texto },
  secundario: { fontSize: 13, color: cores.textoSecundario },
  espaco: { marginTop: 24 },
  aviso: { gap: 6, alignItems: 'center', padding: 12 },
  erro: { color: cores.vermelho, fontSize: 14, textAlign: 'center' },
  link: { color: cores.roxo, fontWeight: '700', fontSize: 14, padding: 8 },
  vazio: { textAlign: 'center', paddingVertical: 32 },
});
