import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Activity, Calendar, House, User } from 'lucide-react-native';
import { cores, fontes } from '../theme/tema';

const ABAS = [
  { chave: 'inicio', rotulo: 'Início', Icone: House },
  { chave: 'consultas', rotulo: 'Consultas', Icone: Calendar },
  { chave: 'saude', rotulo: 'Saúde', Icone: Activity },
  { chave: 'perfil', rotulo: 'Perfil', Icone: User },
];

// Só desenha a barra: quem decide o destino de cada aba é a tela, em onSelecionar.
export function BarraNavegacao({ ativa, onSelecionar }) {
  const { bottom } = useSafeAreaInsets();

  return (
    <View style={[styles.barra, { paddingBottom: Math.max(bottom, 12) }]}>
      {ABAS.map(({ chave, rotulo, Icone }) => {
        const selecionada = chave === ativa;
        const cor = selecionada ? cores.primaria : cores.textoSuave;
        return (
          <Pressable
            key={chave}
            onPress={() => !selecionada && onSelecionar(chave)}
            accessibilityRole="tab"
            accessibilityState={{ selected: selecionada }}
            style={styles.aba}
          >
            <View style={[styles.pilula, selecionada && styles.pilulaAtiva]}>
              <Icone size={22} color={cor} strokeWidth={2} />
            </View>
            <Text style={[styles.rotulo, { color: cor }, selecionada && styles.rotuloAtivo]}>
              {rotulo}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  barra: { flexDirection: 'row', backgroundColor: cores.branco, paddingTop: 10 },
  aba: { flex: 1, alignItems: 'center', gap: 4 },
  pilula: {
    width: 62,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pilulaAtiva: { backgroundColor: cores.fundoIcone },
  rotulo: { fontFamily: fontes.media, fontSize: 12 },
  rotuloAtivo: { fontFamily: fontes.semibold },
});
