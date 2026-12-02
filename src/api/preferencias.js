import * as SecureStore from 'expo-secure-store';

// Preferências do aparelho (foto de perfil, biometria, lembretes...).
// Ficam só neste aparelho: não são dados da clínica e não vão para a API.
const CHAVE = 'clinica.preferencias';

export const PREFERENCIAS_PADRAO = {
  fotoPerfil: null,
  loginBiometria: true,
  lembretesConsulta: true,
  sincronizarAgenda: true,
};

export async function lerPreferencias() {
  try {
    const salvo = await SecureStore.getItemAsync(CHAVE);
    return { ...PREFERENCIAS_PADRAO, ...(salvo ? JSON.parse(salvo) : {}) };
  } catch {
    return { ...PREFERENCIAS_PADRAO };
  }
}

export async function salvarPreferencias(alteracoes) {
  const atuais = await lerPreferencias();
  const novas = { ...atuais, ...alteracoes };
  await SecureStore.setItemAsync(CHAVE, JSON.stringify(novas));
  return novas;
}
