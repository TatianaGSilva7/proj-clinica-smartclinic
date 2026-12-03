import { useEffect } from 'react';
import { aoTocarNoLembrete } from '../../../services/lembretes';

// Tocar no lembrete abre os detalhes daquela consulta (Aula 9: o content.data
// leva o consultaId de volta).
//
// Montado na Home de propósito: ela é a primeira tela depois do login e fica na
// pilha enquanto houver sessão. Um toque com o app deslogado espera o login, em
// vez de abrir uma consulta sem sessão.
export function useAbrirConsultaDoLembrete(navigation) {
  useEffect(
    () => aoTocarNoLembrete((consultaId) => navigation.navigate('Consulta', { consultaId })),
    [navigation],
  );
}
