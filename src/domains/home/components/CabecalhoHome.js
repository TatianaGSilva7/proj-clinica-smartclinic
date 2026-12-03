import React, { useEffect, useState } from 'react';
import { Image, View, Text, Pressable, StyleSheet } from 'react-native';
import { Bell } from 'lucide-react-native';
import { Gradiente } from '../../../components/Gradiente';
import { cores, fontes, sombras } from '../../../theme/tema';
import { primeiroNome } from '../../../utils/nome';

export function CabecalhoHome({ nomeCompleto, fotoPerfil, temAviso, onAvisos }) {
  const nome = primeiroNome(nomeCompleto);
  // Se o arquivo da foto não existir mais, volta para a inicial em vez de um círculo vazio.
  const [fotoFalhou, setFotoFalhou] = useState(false);
  useEffect(() => setFotoFalhou(false), [fotoPerfil]);
  const mostrarFoto = Boolean(fotoPerfil) && !fotoFalhou;

  return (
    <View style={styles.cabecalho}>
      <View style={styles.avatar}>
        {mostrarFoto ? (
          <Image
            source={{ uri: fotoPerfil }}
            style={styles.foto}
            accessibilityLabel="Foto de perfil"
            onError={() => setFotoFalhou(true)}
          />
        ) : (
          <>
            <Gradiente />
            <Text style={styles.inicial}>{nome.charAt(0).toUpperCase()}</Text>
          </>
        )}
      </View>

      <View style={styles.textos}>
        <Text style={styles.ola} numberOfLines={1} accessibilityRole="header">
          {nome ? `Olá, ${nome}` : 'Olá'}
        </Text>
        <Text style={styles.subtitulo}>Como você está se sentindo hoje?</Text>
      </View>

      <Pressable
        onPress={onAvisos}
        accessibilityRole="button"
        accessibilityLabel={temAviso ? 'Avisos, há um aviso' : 'Avisos'}
        style={({ pressed }) => [styles.sino, pressed && styles.pressionado]}
      >
        <Bell size={20} color={cores.primaria} />
        {temAviso && <View style={styles.ponto} />}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  foto: { width: '100%', height: '100%' },
  inicial: { fontFamily: fontes.bold, fontSize: 17, color: cores.branco },
  textos: { flex: 1 },
  ola: {
    fontFamily: fontes.bold,
    fontSize: 20,
    letterSpacing: -0.3,
    color: cores.titulo,
  },
  subtitulo: { fontFamily: fontes.regular, fontSize: 13, color: cores.textoSuave },
  sino: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cores.branco,
    boxShadow: sombras.suave,
  },
  ponto: {
    position: 'absolute',
    top: 11,
    right: 12,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: cores.alerta,
  },
  pressionado: { opacity: 0.7 },
});
