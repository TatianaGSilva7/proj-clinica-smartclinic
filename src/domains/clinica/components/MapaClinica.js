import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { cores } from '../../../theme/cores';
import { MapaPrevia } from './MapaPrevia';
import { urlMapaEmbutido } from '../services/clinicaService';

// Mapa interativo da clínica DENTRO do app, com o mapa público do OpenStreetMap.
// Usamos o OSM (e não react-native-maps/Google) pelo mesmo motivo do geocoding:
// não exige chave de API e funciona no Expo Go. Sem coordenadas ou se a página
// falhar, cai na prévia ilustrativa, e o botão "Abrir rota" continua disponível.
export function MapaClinica({ localizacao, altura = 220 }) {
  const [falhou, setFalhou] = useState(false);

  if (!localizacao || falhou) return <MapaPrevia altura={altura} />;

  return (
    <View
      style={[styles.caixa, { height: altura }]}
      accessible
      accessibilityLabel="Mapa com a localização da clínica"
    >
      <WebView
        source={{ uri: urlMapaEmbutido(localizacao) }}
        startInLoadingState
        renderLoading={() => (
          <View style={styles.carregando}><ActivityIndicator color={cores.roxo} /></View>
        )}
        onError={() => setFalhou(true)}
        onHttpError={() => setFalhou(true)}
        // O mapa é só para ver/arrastar: links clicados lá dentro não navegam a WebView.
        setSupportMultipleWindows={false}
        nestedScrollEnabled
      />
    </View>
  );
}

const styles = StyleSheet.create({
  caixa: { width: '100%', borderRadius: 16, overflow: 'hidden', backgroundColor: '#EEF1FB' },
  carregando: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
});
