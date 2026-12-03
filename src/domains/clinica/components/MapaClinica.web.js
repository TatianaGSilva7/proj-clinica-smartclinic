import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MapaPrevia } from './MapaPrevia';
import { urlMapaEmbutido } from '../services/clinicaService';

// Na web não existe WebView nativa: o mesmo mapa do OpenStreetMap entra num iframe.
export function MapaClinica({ localizacao, altura = 220 }) {
  if (!localizacao) return <MapaPrevia altura={altura} />;

  return (
    <View style={[styles.caixa, { height: altura }]} accessibilityLabel="Mapa com a localização da clínica">
      <iframe
        title="Mapa com a localização da clínica"
        src={urlMapaEmbutido(localizacao)}
        style={{ border: 0, width: '100%', height: '100%' }}
        loading="lazy"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  caixa: { width: '100%', borderRadius: 16, overflow: 'hidden', backgroundColor: '#EEF1FB' },
});
