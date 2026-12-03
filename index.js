import { registerRootComponent } from 'expo';

import App from './App';
// Registra a tarefa de segundo plano antes de tudo: o sistema pode acordar o app
// só para rodá-la, sem abrir nenhuma tela.
import './src/domains/consultas/services/sincronizacaoAgenda';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
