import React from 'react';
import { Platform } from 'react-native';
import { useFonts } from 'expo-font';
import { arquivosDeFonte } from './src/theme/tema';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { MedicosScreen } from './src/domains/medicos/screens/MedicosScreen';
import { LoginScreen } from './src/domains/login/screens/LoginScreen';
import { LoginBiometrico } from './src/domains/login/screens/LoginBiometrico';
import { BotaoSair } from './src/domains/login/components/BotaoSair';
import { Home } from './src/domains/home/screen/Home';
import { ConsultaScreen } from './src/domains/consultas/screen/ConsultaScreen';
import { SinaisVitaisScreen } from './src/domains/consultas/screen/SinaisVitais';
import { AgendamentoScreen } from './src/domains/consultas/screen/AgendamentoScreen';
import { MinhasConsultasScreen } from './src/domains/consultas/screen/MinhasConsultasScreen';
import { AgendaMedicoScreen } from './src/domains/consultas/screen/AgendaMedicoScreen';
import { CadastrosScreen } from './src/domains/cadastros/screens/CadastrosScreen';
import { CadastroScreen } from './src/domains/cadastros/screens/CadastroScreen';
import { PerfilScreen } from './src/domains/perfil/screens/PerfilScreen';
import { LimiteDeErro } from './src/components/LimiteDeErro';

const Stack = createStackNavigator();

export default function App() {
  // Se a fonte falhar, o app abre com a do sistema em vez de ficar em branco.
  const [fontesProntas, erroFontes] = useFonts(arquivosDeFonte);
  if (!fontesProntas && !erroFontes) return null;

  // Todas as rotas ficam sempre registradas: assim qualquer navigation.reset
  // (login, logout, sessão expirada) aponta para uma rota que existe.
  // Quem decide entre biometria e e-mail/senha é a LoginBiometrico, que
  // confere o cofre ao abrir e manda para o Login se não houver sessão.
  //
  // LimiteDeErro por fora de tudo: um componente que quebre ao desenhar mostra
  // "Algo deu errado / Tentar de novo" em vez de tela branca ou stack trace.
  return (
    <LimiteDeErro>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName={Platform.OS === 'web' ? 'Login' : 'LoginBiometrico'}
          screenOptions={{ headerShown: false }}
        >
          <Stack.Screen name="LoginBiometrico" component={LoginBiometrico} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Home" component={Home} />
          <Stack.Screen
            name="Medicos"
            component={MedicosScreen}
            options={{ headerShown: true, title: 'Médicos', headerRight: () => <BotaoSair /> }}
          />
          <Stack.Screen name="Consulta" component={ConsultaScreen} />
          <Stack.Screen name="Agendamento" component={AgendamentoScreen} />
          <Stack.Screen name="SinaisVitais" component={SinaisVitaisScreen} />
          <Stack.Screen name="AgendaMedico" component={AgendaMedicoScreen} />
          <Stack.Screen name="Cadastros" component={CadastrosScreen} />
          <Stack.Screen name="Cadastro" component={CadastroScreen} />
          {/* Abas da barra inferior: sem animação, para parecer troca de aba e não nova tela. */}
          <Stack.Screen name="MinhasConsultas" component={MinhasConsultasScreen} options={{ animation: 'none' }} />
          <Stack.Screen name="Perfil" component={PerfilScreen} options={{ animation: 'none' }} />
        </Stack.Navigator>
      </NavigationContainer>
    </LimiteDeErro>
  );
}
