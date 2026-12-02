import { useEffect, useState } from 'react';
import { obterUsuario } from '../../../api/sessao';

// Quem está logado neste aparelho, ou null (sessão antiga, sem o nome salvo).
export function useUsuario() {
  const [usuario, setUsuario] = useState(null);

  useEffect(() => {
    let ativo = true;
    obterUsuario().then((dados) => ativo && setUsuario(dados));
    return () => {
      ativo = false;
    };
  }, []);

  return usuario;
}
