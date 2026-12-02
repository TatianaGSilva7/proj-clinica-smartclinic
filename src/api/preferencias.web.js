// Na web não há cofre: as preferências ficam em memória, como a sessão.
export const PREFERENCIAS_PADRAO = {
  fotoPerfil: null,
  loginBiometria: true,
  lembretesConsulta: true,
  sincronizarAgenda: true,
};

let atuais = { ...PREFERENCIAS_PADRAO };

export async function lerPreferencias() {
  return { ...atuais };
}

export async function salvarPreferencias(alteracoes) {
  atuais = { ...atuais, ...alteracoes };
  return { ...atuais };
}
