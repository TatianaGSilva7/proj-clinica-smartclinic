// Identidade visual do SmartClinic: cores, fontes e sombras num lugar só.
// As telas importam daqui em vez de repetir códigos de cor.

export const cores = {
  primaria: '#3B30AE',
  secundaria: '#5778F6',
  titulo: '#322899',
  link: '#3D4FD6',
  texto: '#17193A',
  textoSuave: '#666B8C',
  placeholder: '#7B80A0',
  fundo: '#F3F5FF',
  fundoDestaque: '#E3E9FE',
  fundoDestaqueSuave: '#ECF1FE',
  fundoIcone: '#E8EEFE',
  borda: '#E4E8FA',
  branco: '#FFFFFF',
  erro: '#C62828',
  alerta: '#E5484D',
};

export const gradiente = [cores.primaria, cores.secundaria];

// No React Native cada peso é um arquivo: use fontFamily, sem fontWeight junto.
export const fontes = {
  regular: 'PlusJakartaSans_400Regular',
  media: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
};

export const arquivosDeFonte = {
  [fontes.regular]: require('../../assets/fonts/PlusJakartaSans_400Regular.ttf'),
  [fontes.media]: require('../../assets/fonts/PlusJakartaSans_500Medium.ttf'),
  [fontes.semibold]: require('../../assets/fonts/PlusJakartaSans_600SemiBold.ttf'),
  [fontes.bold]: require('../../assets/fonts/PlusJakartaSans_700Bold.ttf'),
  [fontes.extrabold]: require('../../assets/fonts/PlusJakartaSans_800ExtraBold.ttf'),
};

export const sombras = {
  forte: '0px 10px 24px rgba(59, 48, 174, 0.28)',
  suave: '0px 4px 14px rgba(59, 48, 174, 0.07)',
};
