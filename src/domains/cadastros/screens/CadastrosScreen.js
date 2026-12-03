import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CalendarClock, ChevronLeft, ChevronRight, Stethoscope, Tags, Users } from 'lucide-react-native';
import { cores, sombra } from '../../../theme/cores';
import { CartaoConflitos } from '../../consultas/components/CartaoConflitos';

// Hub de cadastros da recepção. Médicos já tinham tela própria (MedicosScreen);
// os demais usam a CadastroScreen genérica.
const ITENS = [
  { rotulo: 'Médicos', descricao: 'Nome, especialidade e CRM', Icone: Stethoscope, rota: 'Medicos' },
  { rotulo: 'Pacientes', descricao: 'Dados pessoais e contato', Icone: Users, rota: 'Cadastro', params: { recurso: 'pacientes' } },
  { rotulo: 'Especialidades', descricao: 'Áreas atendidas pela clínica', Icone: Tags, rota: 'Cadastro', params: { recurso: 'especialidades' } },
  { rotulo: 'Horários disponíveis', descricao: 'Agenda semanal de cada médico', Icone: CalendarClock, rota: 'Cadastro', params: { recurso: 'horarios' } },
];

export function CadastrosScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.tela} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.cabecalho}>
        <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={navigation.goBack} hitSlop={10}>
          <ChevronLeft size={24} color={cores.roxo} />
        </Pressable>
        <Text accessibilityRole="header" style={styles.titulo}>Cadastros</Text>
      </View>
      <ScrollView contentContainerStyle={styles.conteudo}>
        {ITENS.map(({ rotulo, descricao, Icone, rota, params }) => (
          <Pressable
            key={rotulo}
            accessibilityRole="button"
            onPress={() => navigation.navigate(rota, params)}
            style={({ pressed }) => [styles.cartao, sombra, pressed && styles.pressionado]}
          >
            <View style={styles.icone}><Icone size={22} color={cores.roxo} /></View>
            <View style={styles.flex}>
              <Text style={styles.nome}>{rotulo}</Text>
              <Text style={styles.secundario}>{descricao}</Text>
            </View>
            <ChevronRight size={20} color={cores.roxo} />
          </Pressable>
        ))}
        <Text style={styles.secao}>Verificações</Text>
        <CartaoConflitos />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  flex: { flex: 1, gap: 2 },
  cabecalho: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14, width: '100%', maxWidth: 560, alignSelf: 'center',
  },
  titulo: { color: cores.roxo, fontWeight: '800', fontSize: 23 },
  conteudo: { padding: 16, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
  cartao: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: cores.branco, borderRadius: 16, padding: 16 },
  icone: { width: 44, height: 44, borderRadius: 14, backgroundColor: cores.roxoClaro, alignItems: 'center', justifyContent: 'center' },
  nome: { fontSize: 15, fontWeight: '700', color: cores.texto },
  secundario: { fontSize: 13, color: cores.textoSecundario },
  pressionado: { opacity: 0.6 },
  secao: { marginTop: 8, fontSize: 13, fontWeight: '700', color: cores.textoSecundario, textTransform: 'uppercase', letterSpacing: 0.5 },
});
