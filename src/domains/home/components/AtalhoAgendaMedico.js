import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { CalendarDays, ChevronRight } from 'lucide-react-native';
import { cores, fontes, sombras } from '../../../theme/tema';

// Só aparece para quem entrou com perfil de médico (decisão da Home).
export function AtalhoAgendaMedico({ onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, pressed && styles.pressionado]}
    >
      <View style={styles.icone}>
        <CalendarDays size={22} color={cores.primaria} />
      </View>
      <View style={styles.textos}>
        <Text style={styles.titulo}>Minha agenda</Text>
        <Text style={styles.descricao}>Consultas marcadas com você</Text>
      </View>
      <ChevronRight size={20} color={cores.primaria} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 20,
    backgroundColor: cores.branco,
    boxShadow: sombras.suave,
  },
  icone: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cores.fundoIcone,
  },
  textos: { flex: 1 },
  titulo: { fontFamily: fontes.bold, fontSize: 15, color: cores.texto },
  descricao: { fontFamily: fontes.regular, fontSize: 12.5, lineHeight: 17, color: cores.textoSuave },
  pressionado: { opacity: 0.7 },
});
