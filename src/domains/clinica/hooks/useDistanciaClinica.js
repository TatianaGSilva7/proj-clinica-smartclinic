import { useCallback, useEffect, useState } from 'react';
import * as Location from 'expo-location';
import { distanciaKm, estimarTrajeto, obterLocalizacaoClinica } from '../services/clinicaService';

// GPS do paciente + coordenadas da clínica -> distância e tempo estimado.
// A permissão é pedida só quando a tela de detalhes abre (uso em primeiro plano).
// Negar não bloqueia nada: o endereço e o botão "Abrir rota" continuam funcionando.
export function useDistanciaClinica() {
  const [clinica, setClinica] = useState(null);
  const [trajeto, setTrajeto] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [aviso, setAviso] = useState(null);

  const calcular = useCallback(async () => {
    setCarregando(true);
    setAviso(null);
    try {
      const destino = await obterLocalizacaoClinica().catch(() => null);
      setClinica(destino);

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setAviso('Permita a localização para ver a distância até a clínica.');
        return;
      }
      if (!destino) {
        setAviso('Não foi possível localizar a clínica no mapa.');
        return;
      }
      // Balanced: precisão de quarteirão basta e responde mais rápido que High.
      const posicao = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setTrajeto(estimarTrajeto(distanciaKm(posicao.coords, destino)));
    } catch {
      setAviso('Não foi possível obter sua localização agora.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => { calcular(); }, [calcular]);

  return { clinica, trajeto, carregando, aviso, calcular };
}
