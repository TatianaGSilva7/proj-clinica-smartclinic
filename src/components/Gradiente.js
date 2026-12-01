import React, { useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { gradiente } from '../theme/tema';

// Fundo em gradiente diagonal. Coloque como primeiro filho de uma View com
// overflow: 'hidden' (é ela que define o tamanho e os cantos arredondados).
export function Gradiente() {
  const id = `gradiente${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
      <Defs>
        <LinearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0" stopColor={gradiente[0]} />
          <Stop offset="1" stopColor={gradiente[1]} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}
