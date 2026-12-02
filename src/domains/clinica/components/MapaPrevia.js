import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { cores } from '../../../theme/cores';

// Prévia ilustrativa do trajeto (quarteirões, ruas e o pino da clínica).
// O mapa de verdade abre no app de mapas pelo botão "Abrir rota": assim não
// precisamos de chave de API nem de react-native-maps no Expo Go.
export function MapaPrevia({ altura = 170 }) {
  return (
    <View style={[styles.caixa, { height: altura }]} accessibilityLabel="Prévia do trajeto até a clínica" accessible>
      <Svg width="100%" height="100%" viewBox="0 0 320 170" preserveAspectRatio="xMidYMid slice">
        <Rect x="0" y="0" width="320" height="170" fill="#EEF1FB" />
        {/* quarteirões */}
        <Rect x="14" y="14" width="70" height="44" rx="6" fill="#DFE4F5" />
        <Rect x="14" y="78" width="70" height="36" rx="6" fill="#DFE4F5" />
        <Rect x="14" y="132" width="70" height="30" rx="6" fill="#DFE4F5" />
        <Rect x="104" y="14" width="84" height="44" rx="6" fill="#DFE4F5" />
        <Rect x="104" y="132" width="84" height="30" rx="6" fill="#DFE4F5" />
        <Rect x="208" y="14" width="98" height="44" rx="6" fill="#D6EEDC" />
        <Rect x="208" y="78" width="98" height="36" rx="6" fill="#DFE4F5" />
        <Rect x="208" y="132" width="98" height="30" rx="6" fill="#DFE4F5" />
        {/* trajeto */}
        <Path d="M40 150 L94 150 L94 68 L198 68 L198 46" stroke={cores.roxo} strokeWidth="4"
          fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx="40" cy="150" r="6" fill={cores.branco} stroke={cores.roxo} strokeWidth="3" />
        {/* pino da clínica */}
        <Circle cx="198" cy="30" r="13" fill={cores.roxo} />
        <Path d="M192 30 L204 30 M198 24 L198 36" stroke={cores.branco} strokeWidth="2.6" strokeLinecap="round" />
        <Path d="M193 40 L198 48 L203 40 Z" fill={cores.roxo} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  caixa: { width: '100%', borderRadius: 16, overflow: 'hidden', backgroundColor: '#EEF1FB' },
});
