import { Alert } from 'react-native';

// Para botões já desenhados cuja tela ainda não existe: melhor avisar do que não reagir.
export function emBreve(recurso) {
  Alert.alert('Em breve', `${recurso} ainda não está disponível no aplicativo.`);
}
