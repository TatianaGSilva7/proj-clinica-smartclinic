import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { cores } from '../../../theme/cores';
import { rotuloStatus, tipoStatus } from '../utils/formatacao';

const CORES = {
  confirmada: { fundo: cores.verdeClaro, texto: cores.verde },
  aguardando: { fundo: cores.ambarClaro, texto: cores.ambar },
  cancelada: { fundo: cores.vermelhoClaro, texto: cores.vermelho },
  concluida: { fundo: cores.cinzaClaro, texto: cores.textoSecundario },
};

export function SeloStatus({ status }) {
  const cor = CORES[tipoStatus(status)];
  return (
    <View style={[styles.selo, { backgroundColor: cor.fundo }]}>
      <Text style={[styles.texto, { color: cor.texto }]}>{rotuloStatus(status)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  selo: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  texto: { fontSize: 11, fontWeight: '700' },
});
