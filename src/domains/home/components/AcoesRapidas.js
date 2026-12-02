import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Activity, FileCheck, MapPin } from 'lucide-react-native';
import { cores, fontes, sombras } from '../../../theme/tema';

export function AcoesRapidas({ onExames, onComoChegar, onSinaisVitais }) {
  const acoes = [
    { chave: 'exames', rotulo: 'Meus\nexames', Icone: FileCheck, onPress: onExames },
    { chave: 'chegar', rotulo: 'Como\nchegar', Icone: MapPin, onPress: onComoChegar },
    { chave: 'sinais', rotulo: 'Sinais\nvitais', Icone: Activity, onPress: onSinaisVitais },
  ];

  return (
    <View style={styles.linha}>
      {acoes.map(({ chave, rotulo, Icone, onPress }) => (
        <Pressable
          key={chave}
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={rotulo.replace('\n', ' ')}
          style={({ pressed }) => [styles.card, pressed && styles.pressionado]}
        >
          <View style={styles.icone}>
            <Icone size={20} color={cores.primaria} />
          </View>
          <Text style={styles.rotulo}>{rotulo}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', gap: 10 },
  card: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 18,
    backgroundColor: cores.branco,
    boxShadow: sombras.suave,
  },
  icone: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cores.fundoIcone,
  },
  rotulo: {
    fontFamily: fontes.semibold,
    fontSize: 13,
    lineHeight: 17,
    textAlign: 'center',
    color: cores.texto,
  },
  pressionado: { opacity: 0.7 },
});
