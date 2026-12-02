import React from 'react';
import { Pressable, Text, StyleSheet } from 'react-native';
import { cores, fontes, sombras } from '../theme/tema';

// Botão padrão. "primario" é o azul cheio; "contorno" é o branco com borda.
export function Botao({ titulo, onPress, disabled = false, variante = 'primario', Icone }) {
  const contorno = variante === 'contorno';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.botao,
        contorno ? styles.contorno : styles.primario,
        pressed && styles.pressionado,
        disabled && styles.desabilitado,
      ]}
    >
      {Icone && <Icone size={20} color={contorno ? cores.primaria : cores.branco} />}
      <Text style={[styles.texto, contorno && styles.textoContorno]}>{titulo}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  botao: {
    minHeight: 55,
    paddingHorizontal: 16,
    borderRadius: 16,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primario: { backgroundColor: cores.primaria, boxShadow: sombras.forte },
  contorno: { backgroundColor: cores.branco, borderWidth: 1.5, borderColor: cores.borda },
  pressionado: { opacity: 0.85 },
  desabilitado: { opacity: 0.5 },
  texto: { fontFamily: fontes.bold, fontSize: 16, color: cores.branco },
  textoContorno: { fontSize: 15, color: cores.titulo },
});
