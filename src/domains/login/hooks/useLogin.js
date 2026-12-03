import { useState } from 'react';
import { Alert } from 'react-native';
import { login } from '../services/authService';
import { estaLogado } from '../../../api/sessao';
import { mensagemAmigavel } from '../../../api/erros';

export function useLogin(onLoginSuccess, onUsarBiometria) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [entrando, setEntrando] = useState(false);
  const [erro, setErro] = useState(null);

  const entrar = async () => {
    if (!email.trim() || !senha.trim()) {
      Alert.alert('Campos obrigatórios', 'Preencha e-mail e senha.');
      return;
    }

    setEntrando(true);
    setErro(null);
    try {
      await login(email.trim(), senha);
      setSenha('');
      onLoginSuccess?.();
    } catch (e) {
      if (e.status === 401) {
        setErro('E-mail ou senha inválidos');
      } else {
        setErro(mensagemAmigavel(e, 'Não foi possível entrar agora. Tente novamente.'));
      }
    } finally {
      setEntrando(false);
    }
  };

  // A biometria só destranca uma sessão já salva. Sem token não há o que
  // destrancar: avisamos aqui em vez de ir à outra tela e voltar sem explicação.
  const entrarComBiometria = async () => {
    if (await estaLogado()) {
      onUsarBiometria?.();
      return;
    }
    Alert.alert(
      'Nenhuma sessão salva',
      'Entre com e-mail e senha neste aparelho. Depois disso, a biometria libera o acesso.'
    );
  };

  return { email, setEmail, senha, setSenha, entrando, erro, entrar, entrarComBiometria };
}