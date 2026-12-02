import React, { useId } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { cores, fontes } from '../theme/tema';

// Símbolo: cruz com um calendário confirmado no centro.
export function LogoSimbolo({ tamanho = 62 }) {
  const base = useId().replace(/[^a-zA-Z0-9]/g, '');
  const escuro = `${base}escuro`;
  const direita = `${base}direita`;
  const baixo = `${base}baixo`;

  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 77 76">
      <Defs>
        <LinearGradient id={escuro} x1="0%" y1="100%" x2="100%" y2="0%">
          <Stop offset="0.35" stopColor="#3A2DA9" />
          <Stop offset="1" stopColor="#4C5FE6" />
        </LinearGradient>
        <LinearGradient id={direita} x1="60%" y1="0%" x2="75%" y2="100%">
          <Stop offset="0" stopColor="#7E9BFA" />
          <Stop offset="1" stopColor="#4E66F0" />
        </LinearGradient>
        <LinearGradient id={baixo} x1="0%" y1="30%" x2="100%" y2="80%">
          <Stop offset="0" stopColor="#87A1FB" />
          <Stop offset="1" stopColor="#5275F8" />
        </LinearGradient>
      </Defs>

      {/* Braços da cruz */}
      <Rect x="40" y="21" width="37" height="33" rx="7" fill={`url(#${direita})`} />
      <Rect x="21" y="36" width="35" height="39" rx="7" fill={`url(#${baixo})`} />
      <Rect x="0" y="21" width="40" height="33" rx="7" fill="#3A2DA9" />
      <Rect x="21" y="0" width="35" height="40" rx="7" fill={`url(#${escuro})`} />

      {/* Moldura clara do calendário */}
      <Path
        d="M21 52 V31 Q21 24 28 24 H58 Q63 24 63.500 30 L64 35 H21 Z M21 52 H27 V34 H21 Z"
        fill="#EEF2FF"
      />
      {/* Corpo do calendário, com a ponta descendo até o braço de baixo */}
      <Path
        d="M26 39 Q26 34.500 30.500 34.500 H67 L68 54 H56 V71 Q45 58 26 52.500 Z"
        fill={`url(#${escuro})`}
      />
      <Path d="M21 51 Q24 51.500 26.500 52.700 V55 H21 Z" fill="#8FA7FB" />

      {/* Argolas */}
      <Rect x="32.700" y="19" width="7.600" height="10.500" rx="3.800" fill="#3F3BBB" />
      <Rect x="50.700" y="19" width="7.600" height="10.500" rx="3.800" fill="#4650D2" />
      <Rect x="34.700" y="17" width="3.600" height="13" rx="1.800" fill="#EEF2FF" />
      <Rect x="52.700" y="17" width="3.600" height="13" rx="1.800" fill="#EEF2FF" />

      <Path
        d="M39.500 46.500 L46 53 L58 41.500"
        stroke="#E8EEFF"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

// Símbolo + nome + slogan.
export function Logo() {
  return (
    <View
      style={styles.logo}
      accessible
      accessibilityRole="image"
      accessibilityLabel="SmartClinic. Cuidado inteligente, sempre com você."
    >
      <LogoSimbolo />
      <View style={styles.textos}>
        <Text style={styles.nome} allowFontScaling={false}>
          Smart<Text style={styles.nomeClaro}>Clinic</Text>
        </Text>
        <Text style={styles.slogan} allowFontScaling={false}>
          CUIDADO INTELIGENTE, SEMPRE COM VOCÊ
        </Text>
        <Svg width={130} height={8} viewBox="0 0 130 8" style={styles.traco}>
          <Path d="M0 7 Q65 -4 130 7 Q65 0 0 7 Z" fill={cores.secundaria} />
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  logo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  textos: { alignItems: 'center' },
  nome: {
    fontFamily: fontes.bold,
    fontSize: 33,
    lineHeight: 40,
    letterSpacing: -1,
    color: cores.primaria,
  },
  nomeClaro: { fontFamily: fontes.media, color: cores.secundaria },
  slogan: {
    fontFamily: fontes.semibold,
    fontSize: 7.5,
    letterSpacing: 0.6,
    color: cores.textoSuave,
  },
  traco: { marginTop: 2 },
});
