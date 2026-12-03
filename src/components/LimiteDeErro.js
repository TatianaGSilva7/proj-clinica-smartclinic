import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { cores, fontes } from '../theme/tema';

// Error Boundary ("limite de erro"): se algum componente quebrar ao desenhar,
// em vez de tela branca (app instalado) ou tela vermelha com stack trace,
// aparece esta tela com uma saída. Funciona como um disjuntor: desarma o
// circuito com defeito em vez de deixar a casa inteira sem luz.
//
// Precisa ser componente de CLASSE: getDerivedStateFromError e componentDidCatch
// são o único jeito que o React oferece para capturar erro de renderização.
// Não captura erro de evento (onPress) nem de código assíncrono: esses já são
// tratados com try/catch nos hooks.
export class LimiteDeErro extends React.Component {
  state = { temErro: false, tentativa: 0 };

  static getDerivedStateFromError() {
    return { temErro: true };
  }

  componentDidCatch(erro) {
    // O detalhe técnico fica no console; a tela só mostra a frase amigável.
    console.log('Erro de tela capturado pelo LimiteDeErro:', erro?.name, erro?.message);
  }

  // A key nova remonta o app do zero (como reabrir). A sessão está no cofre,
  // então o usuário volta logado.
  tentarDeNovo = () => {
    this.setState((atual) => ({ temErro: false, tentativa: atual.tentativa + 1 }));
  };

  render() {
    if (!this.state.temErro) {
      return <React.Fragment key={this.state.tentativa}>{this.props.children}</React.Fragment>;
    }
    return (
      <View style={styles.tela}>
        <Text accessibilityRole="header" style={styles.titulo}>Algo deu errado</Text>
        <Text style={styles.texto}>
          Esta tela não pôde ser exibida. Toque abaixo para voltar ao app.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={this.tentarDeNovo}
          style={({ pressed }) => [styles.botao, pressed && styles.pressionado]}
        >
          <Text style={styles.botaoTexto}>Tentar de novo</Text>
        </Pressable>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  tela: {
    flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12,
    padding: 32, backgroundColor: cores.fundo,
  },
  titulo: { fontFamily: fontes.bold, fontSize: 22, color: cores.titulo, textAlign: 'center' },
  texto: { fontFamily: fontes.regular, fontSize: 15, color: cores.textoSuave, textAlign: 'center' },
  botao: {
    marginTop: 8, minHeight: 48, paddingHorizontal: 28, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center', backgroundColor: cores.primaria,
  },
  botaoTexto: { fontFamily: fontes.semibold, fontSize: 15, color: cores.branco },
  pressionado: { opacity: 0.7 },
});
