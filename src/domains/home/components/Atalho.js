import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { cores, fontes, sombras } from '../../../theme/tema';

// Cartão de atalho da Home (mesmo visual do "Agendar nova consulta").
// Usado para as entradas que dependem do perfil: agenda do médico, cadastros da recepção.
export function Atalho({ titulo, descricao, Icone, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, pressed && styles.pressionado]}
    >
      <View style={styles.icone}>
        <Icone size={22} color={cores.primaria} />
      </View>
      <View style={styles.textos}>
        <Text style={styles.titulo}>{titulo}</Text>
        <Text style={styles.descricao}>{descricao}</Text>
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
