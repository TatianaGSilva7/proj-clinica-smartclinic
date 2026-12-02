import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Fingerprint, Lock, LockOpen, Mail } from 'lucide-react-native';
import { AUTH_BASE_URL } from '../../../api/config';
import { Botao } from '../../../components/Botao';
import { Logo } from '../../../components/Logo';
import { cores, fontes } from '../../../theme/tema';
import { emBreve } from '../../../utils/emBreve';
import { CampoTexto } from '../components/CampoTexto';
import { useLogin } from '../hooks/useLogin';

// O selo só promete HTTPS quando o endereço configurado realmente usa HTTPS.
const CONEXAO_SEGURA = AUTH_BASE_URL.startsWith('https://');

export function LoginScreen({ navigation }) {
  const { top, bottom } = useSafeAreaInsets();
  const [senhaVisivel, setSenhaVisivel] = useState(false);

  // reset em vez de navigate: o Login sai da pilha e o gesto de voltar não retorna a ele.
  const irParaHome = () => navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
  // popTo em vez de navigate: volta à biometria já aberta em vez de empilhar outra.
  const irParaBiometria = () => navigation.popTo('LoginBiometrico');

  const { email, setEmail, senha, setSenha, entrando, erro, entrar, entrarComBiometria } =
    useLogin(irParaHome, irParaBiometria);

  const IconeConexao = CONEXAO_SEGURA ? Lock : LockOpen;

  return (
    <View style={styles.tela}>
      <View style={[styles.circulo, styles.circuloDireita]} />
      <View style={[styles.circulo, styles.circuloEsquerda]} />

      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          contentContainerStyle={[
            styles.conteudo,
            { paddingTop: top + 36, paddingBottom: bottom + 24 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Logo />

          <View style={styles.cabecalho}>
            <Text style={styles.titulo} accessibilityRole="header">Bem-vindo de volta</Text>
            <Text style={styles.subtitulo}>Entre para ver e agendar suas consultas.</Text>
          </View>

          <View style={styles.formulario}>
            <CampoTexto
              rotulo="E-mail"
              Icone={Mail}
              placeholder="seuemail@exemplo.com"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
            />
            <CampoTexto
              rotulo="Senha"
              Icone={Lock}
              placeholder="Sua senha"
              value={senha}
              onChangeText={setSenha}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="current-password"
              visivel={senhaVisivel}
              onAlternarVisivel={() => setSenhaVisivel((v) => !v)}
            />

            <Pressable
              style={styles.esqueci}
              onPress={() => emBreve('A recuperação de senha')}
              hitSlop={10}
              accessibilityRole="button"
            >
              <Text style={styles.link}>Esqueci minha senha</Text>
            </Pressable>

            {erro && <Text style={styles.erro} accessibilityRole="alert">{erro}</Text>}

            <Botao
              titulo={entrando ? 'Entrando...' : 'Entrar'}
              onPress={entrar}
              disabled={entrando}
            />
          </View>

          <View style={styles.divisor}>
            <View style={styles.divisorLinha} />
            <Text style={styles.divisorTexto}>ou</Text>
            <View style={styles.divisorLinha} />
          </View>

          <Botao
            titulo="Entrar com biometria"
            variante="contorno"
            Icone={Fingerprint}
            onPress={entrarComBiometria}
            disabled={entrando}
          />

          <View style={styles.rodape}>
            <View style={styles.linha}>
              <Text style={styles.rodapeTexto}>Ainda não tem conta?</Text>
              <Pressable
                onPress={() => emBreve('A criação de conta')}
                hitSlop={10}
                accessibilityRole="button"
              >
                <Text style={[styles.link, styles.linkRodape]}>Criar conta</Text>
              </Pressable>
            </View>
            <View style={styles.linha}>
              <IconeConexao size={14} color={cores.textoSuave} />
              <Text style={styles.conexao}>
                {CONEXAO_SEGURA ? 'Conexão protegida por HTTPS' : 'Ambiente de teste, sem HTTPS'}
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo, overflow: 'hidden' },
  flex: { flex: 1 },
  circulo: { position: 'absolute' },
  circuloDireita: {
    top: -118,
    right: -110,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: cores.fundoDestaque,
  },
  circuloEsquerda: {
    top: 140,
    left: -90,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: cores.fundoDestaqueSuave,
  },
  conteudo: { flexGrow: 1, paddingHorizontal: 24 },

  cabecalho: { marginTop: 36, gap: 6 },
  titulo: {
    fontFamily: fontes.extrabold,
    fontSize: 28,
    letterSpacing: -0.6,
    color: cores.titulo,
  },
  subtitulo: { fontFamily: fontes.regular, fontSize: 15, color: cores.textoSuave },

  formulario: { marginTop: 24, gap: 16 },
  esqueci: { alignSelf: 'flex-end' },
  link: { fontFamily: fontes.semibold, fontSize: 13, color: cores.link },
  erro: { fontFamily: fontes.semibold, fontSize: 13, color: cores.erro },

  divisor: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 20 },
  divisorLinha: { flex: 1, height: 1, backgroundColor: cores.borda },
  divisorTexto: { fontFamily: fontes.media, fontSize: 12, color: cores.textoSuave },

  rodape: { marginTop: 'auto', paddingTop: 32, gap: 12 },
  linha: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  rodapeTexto: { fontFamily: fontes.regular, fontSize: 14, color: cores.textoSuave },
  linkRodape: { fontFamily: fontes.bold, fontSize: 14 },
  conexao: { fontFamily: fontes.regular, fontSize: 12, color: cores.textoSuave },
});
