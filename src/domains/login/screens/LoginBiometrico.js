import React from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Fingerprint, Info } from 'lucide-react-native';
import { Botao } from '../../../components/Botao';
import { Gradiente } from '../../../components/Gradiente';
import { LogoSimbolo } from '../../../components/Logo';
import { cores, fontes, sombras } from '../../../theme/tema';
import { useLoginBiometrico } from '../hooks/useLoginBiometrico';

export function LoginBiometrico({ navigation }) {
  const { top, bottom } = useSafeAreaInsets();
  const {
    verificando,
    nome,
    podeUsarBiometria,
    motivoIndisponivel,
    autenticando,
    erro,
    autenticar,
    irParaLoginComSenha,
  } = useLoginBiometrico(navigation);

  // Sem este spinner o app "pisca" a tela de biometria para quem não tem sessão.
  if (verificando) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" color={cores.primaria} />
      </View>
    );
  }

  const bloqueado = !podeUsarBiometria || autenticando;

  let instrucao = 'Toque no sensor para continuar';
  if (!podeUsarBiometria) instrucao = 'Biometria indisponível';
  else if (autenticando) instrucao = 'Aguardando...';

  return (
    <View style={styles.tela}>
      <View style={styles.circuloFundo} />

      <ScrollView
        contentContainerStyle={[
          styles.conteudo,
          { paddingTop: top + 44, paddingBottom: bottom + 28 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.cabecalho}>
          <LogoSimbolo />
          <Text style={styles.titulo} accessibilityRole="header">
            {nome ? `Olá, ${nome}` : 'Olá'}
          </Text>
          <Text style={styles.subtitulo}>
            Confirme sua digital para liberar{'\n'}a sessão salva neste aparelho.
          </Text>
        </View>

        <View style={styles.areaSensor}>
          <View style={styles.anelExterno}>
            <View style={styles.anelInterno}>
              <Pressable
                onPress={autenticar}
                disabled={bloqueado}
                accessibilityRole="button"
                accessibilityLabel="Usar biometria"
                accessibilityState={{ disabled: bloqueado }}
                style={({ pressed }) => [
                  styles.sensor,
                  pressed && styles.pressionado,
                  !podeUsarBiometria && styles.desabilitado,
                ]}
              >
                <View style={styles.sensorFundo}>
                  <Gradiente />
                  {/* Dentro de uma View para ficar por cima do gradiente absoluto. */}
                  <View>
                    <Fingerprint size={44} color={cores.branco} strokeWidth={2} />
                  </View>
                </View>
              </Pressable>
            </View>
          </View>
          <Text style={styles.instrucao}>{instrucao}</Text>
        </View>

        <View style={styles.acoes}>
          {erro && <Text style={styles.erro} accessibilityRole="alert">{erro}</Text>}

          <View style={styles.aviso}>
            <View style={styles.avisoIcone}>
              <Info size={20} color={cores.primaria} />
            </View>
            <Text style={styles.avisoTexto}>
              {podeUsarBiometria ? (
                <>
                  <Text style={styles.avisoDestaque}>Sem biometria cadastrada? </Text>
                  Entre com e-mail e senha e cadastre-a depois, nas configurações do aparelho.
                </>
              ) : (
                motivoIndisponivel
              )}
            </Text>
          </View>

          <Botao
            titulo={autenticando ? 'Aguardando...' : 'Usar biometria'}
            onPress={autenticar}
            disabled={bloqueado}
          />

          {/* Sempre visível: biometria é atalho, nunca requisito. */}
          <Pressable onPress={irParaLoginComSenha} hitSlop={10} accessibilityRole="button">
            <Text style={styles.link}>Entrar com e-mail e senha</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo, overflow: 'hidden' },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cores.fundo,
  },
  circuloFundo: {
    position: 'absolute',
    top: -140,
    left: -100,
    width: 340,
    height: 340,
    borderRadius: 170,
    backgroundColor: cores.fundoDestaque,
  },
  conteudo: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 28,
    gap: 24,
  },

  cabecalho: { alignItems: 'center' },
  titulo: {
    marginTop: 28,
    fontFamily: fontes.extrabold,
    fontSize: 28,
    letterSpacing: -0.6,
    textAlign: 'center',
    color: cores.titulo,
  },
  subtitulo: {
    marginTop: 8,
    fontFamily: fontes.regular,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    color: cores.textoSuave,
  },

  areaSensor: { alignItems: 'center', gap: 18 },
  anelExterno: {
    width: 234,
    height: 234,
    borderRadius: 117,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cores.fundoIcone,
  },
  anelInterno: {
    width: 182,
    height: 182,
    borderRadius: 91,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#D8E1FD',
  },
  // A sombra fica no Pressable e o recorte na View de dentro: juntos na mesma
  // View, o overflow poderia cortar a sombra.
  sensor: { borderRadius: 66, boxShadow: sombras.forte },
  sensorFundo: {
    width: 132,
    height: 132,
    borderRadius: 66,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressionado: { opacity: 0.85 },
  desabilitado: { opacity: 0.4 },
  instrucao: { fontFamily: fontes.media, fontSize: 14, color: cores.textoSuave },

  acoes: { gap: 18 },
  erro: {
    fontFamily: fontes.semibold,
    fontSize: 13,
    textAlign: 'center',
    color: cores.erro,
  },
  aviso: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: cores.borda,
    backgroundColor: cores.branco,
  },
  avisoIcone: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cores.fundoIcone,
  },
  avisoTexto: {
    flex: 1,
    fontFamily: fontes.regular,
    fontSize: 13,
    lineHeight: 18,
    color: cores.textoSuave,
  },
  avisoDestaque: { fontFamily: fontes.bold, color: cores.texto },
  link: {
    fontFamily: fontes.semibold,
    fontSize: 15,
    textAlign: 'center',
    color: cores.link,
  },
});
