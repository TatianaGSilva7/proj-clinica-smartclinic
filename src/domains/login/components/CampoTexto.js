import React from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { cores, fontes } from '../../../theme/tema';

// Campo com rótulo e ícone. Passe onAlternarVisivel para mostrar o botão de olho.
export function CampoTexto({ rotulo, Icone, visivel, onAlternarVisivel, ...props }) {
  const IconeOlho = visivel ? EyeOff : Eye;

  return (
    <View style={styles.grupo}>
      <Text style={styles.rotulo}>{rotulo}</Text>
      <View style={styles.campo}>
        <Icone size={19} color={cores.textoSuave} />
        <TextInput
          style={styles.input}
          placeholderTextColor={cores.placeholder}
          accessibilityLabel={rotulo}
          secureTextEntry={onAlternarVisivel ? !visivel : false}
          {...props}
        />
        {onAlternarVisivel && (
          <Pressable
            onPress={onAlternarVisivel}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={visivel ? 'Ocultar senha' : 'Mostrar senha'}
          >
            <IconeOlho size={20} color={cores.textoSuave} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: 8 },
  rotulo: { fontFamily: fontes.semibold, fontSize: 13, color: cores.texto },
  campo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 53,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: cores.borda,
    backgroundColor: cores.branco,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    fontFamily: fontes.regular,
    fontSize: 15,
    color: cores.texto,
  },
});
