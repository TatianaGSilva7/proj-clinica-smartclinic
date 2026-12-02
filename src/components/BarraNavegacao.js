import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Activity, CalendarDays, House, User } from 'lucide-react-native';
import { cores } from '../theme/cores';

const ABAS = [
  { rota: 'Home', rotulo: 'Início', Icone: House },
  { rota: 'MinhasConsultas', rotulo: 'Consultas', Icone: CalendarDays },
  { rota: 'SinaisVitais', rotulo: 'Saúde', Icone: Activity },
  { rota: 'Perfil', rotulo: 'Perfil', Icone: User },
];

// Barra inferior compartilhada pelas telas principais. Feita à mão para não
// adicionar @react-navigation/bottom-tabs: cada aba é só uma rota do Stack.
export function BarraNavegacao({ ativa }) {
  const navigation = useNavigation();
  const { bottom } = useSafeAreaInsets();

  return (
    <View style={[styles.barra, { paddingBottom: Math.max(bottom, 8) }]} accessibilityRole="tablist">
      {ABAS.map(({ rota, rotulo, Icone }) => {
        const selecionada = rota === ativa;
        return (
          <Pressable
            key={rota}
            accessibilityRole="tab"
            accessibilityLabel={rotulo}
            accessibilityState={{ selected: selecionada }}
            onPress={() => !selecionada && navigation.navigate(rota)}
            style={({ pressed }) => [styles.aba, pressed && styles.pressionado]}
          >
            <View style={[styles.icone, selecionada && styles.iconeAtivo]}>
              <Icone size={20} color={selecionada ? cores.roxo : cores.textoSecundario} strokeWidth={selecionada ? 2.2 : 1.8} />
            </View>
            <Text style={[styles.rotulo, selecionada && styles.rotuloAtivo]}>{rotulo}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  barra: {
    flexDirection: 'row',
    backgroundColor: cores.branco,
    borderTopWidth: 1,
    borderTopColor: cores.borda,
    paddingTop: 6,
  },
  aba: { flex: 1, alignItems: 'center', gap: 2, minHeight: 48, justifyContent: 'center' },
  pressionado: { opacity: 0.6 },
  icone: { width: 44, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  iconeAtivo: { backgroundColor: cores.roxoClaro },
  rotulo: { fontSize: 11, color: cores.textoSecundario },
  rotuloAtivo: { color: cores.roxo, fontWeight: '700' },
});
