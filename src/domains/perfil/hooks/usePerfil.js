import { useCallback, useEffect, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import * as LocalAuthentication from 'expo-local-authentication';
import { lerPreferencias, salvarPreferencias } from '../../../api/preferencias';
import { avisar } from '../../../components/confirmar';
import { buscarPerfil } from '../../login/services/authService';

const OPCOES_IMAGEM = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6 };

export function usePerfil() {
  const [perfil, setPerfil] = useState(null);
  const [preferencias, setPreferencias] = useState(null);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    lerPreferencias().then(setPreferencias);
    buscarPerfil().then(setPerfil).catch(() => setErro('Não foi possível carregar seus dados.'));
  }, []);

  const atualizar = useCallback(async (alteracoes) => {
    const anteriores = preferencias;
    setPreferencias((atual) => ({ ...atual, ...alteracoes })); // resposta imediata no switch
    try {
      setPreferencias(await salvarPreferencias(alteracoes));
    } catch {
      setPreferencias(anteriores);
      avisar('Não foi possível salvar', 'Tente novamente.');
    }
  }, [preferencias]);

  // Câmera: a permissão é pedida só no toque em "Tirar foto".
  const tirarFoto = useCallback(async () => {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) {
      avisar('Câmera bloqueada', 'Permita o acesso à câmera nas configurações do aparelho ou escolha uma foto da galeria.');
      return;
    }
    const resultado = await ImagePicker.launchCameraAsync({ ...OPCOES_IMAGEM, cameraType: ImagePicker.CameraType.front });
    if (!resultado.canceled) await atualizar({ fotoPerfil: resultado.assets[0].uri });
  }, [atualizar]);

  // Galeria: no Android 13+/iOS 14+ o seletor do sistema dispensa permissão.
  const escolherDaGaleria = useCallback(async () => {
    const resultado = await ImagePicker.launchImageLibraryAsync(OPCOES_IMAGEM);
    if (!resultado.canceled) await atualizar({ fotoPerfil: resultado.assets[0].uri });
  }, [atualizar]);

  // Só liga a biometria se o aparelho tiver sensor e digital/rosto cadastrado.
  const alternarBiometria = useCallback(async (ligar) => {
    if (ligar) {
      const [temSensor, temBiometria] = await Promise.all([
        LocalAuthentication.hasHardwareAsync().catch(() => false),
        LocalAuthentication.isEnrolledAsync().catch(() => false),
      ]);
      if (!temSensor || !temBiometria) {
        avisar('Biometria indisponível', 'Cadastre uma digital ou rosto nas configurações do aparelho para usar este atalho.');
        return;
      }
    }
    await atualizar({ loginBiometria: ligar });
  }, [atualizar]);

  return { perfil, preferencias, erro, atualizar, tirarFoto, escolherDaGaleria, alternarBiometria };
}
