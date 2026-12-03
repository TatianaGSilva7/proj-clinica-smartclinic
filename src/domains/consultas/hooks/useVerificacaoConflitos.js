import { useEffect, useRef, useState } from 'react';
import { buscarConsultas } from '../services/consultasService';
import { buscarMedicos } from '../../medicos/services/medicosService';
import { compararLinha, consultasAtivas, conflitosOtimizado, mesmosConflitos } from '../utils/conflitos';
import { processarEmFatias, ProcessamentoCancelado } from '../../../services/processamento';
import { mensagemAmigavel } from '../../../api/erros';

// Linhas da versão ingênua por fatia. Menor = tela mais fluida e mais
// trocas de vez (fica um pouco mais lento no total); maior = o contrário.
// Os números medidos estão na descrição do PR.
export const TAMANHO_FATIA = 20;

// Verificação de conflitos da agenda (Aula 10).
// estado: 'parado' | 'buscando' | 'verificando' | 'pronto' | 'cancelado' | 'erro'
export function useVerificacaoConflitos() {
  const [estado, setEstado] = useState('parado');
  const [progresso, setProgresso] = useState(0);
  const [resultado, setResultado] = useState(null);
  const [erro, setErro] = useState(null);
  const controleRef = useRef(null);
  const montadoRef = useRef(true);

  // Saiu da tela: cancela o cálculo e não mexe mais em estado.
  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
      controleRef.current?.abort();
    };
  }, []);

  const verificar = async () => {
    controleRef.current?.abort();
    const controle = new AbortController();
    controleRef.current = controle;
    // Só a execução mais recente, com a tela ainda aberta, mexe no estado.
    const atual = () => montadoRef.current && controleRef.current === controle;

    setErro(null);
    setResultado(null);
    setProgresso(0);
    setEstado('buscando');

    try {
      // Esperar a rede não trava a interface: não precisa fatiar.
      const [consultas, medicos] = await Promise.all([
        buscarConsultas(),
        buscarMedicos().catch(() => []), // sem nomes, mostramos o id
      ]);
      if (!atual()) return;
      if (controle.signal.aborted) throw new ProcessamentoCancelado(); // cancelou durante a busca
      setEstado('verificando');

      // 1) Versão ingênua (todas contra todas), FATIADA para não travar.
      const ativas = consultasAtivas(consultas);
      const totalComparacoes = (ativas.length * (ativas.length - 1)) / 2;
      const paresIngenuo = [];
      let comparacoesIngenuo = 0;
      const inicioIngenuo = Date.now();
      await processarEmFatias(
        ativas.length,
        (i) => {
          const linha = compararLinha(ativas, i);
          paresIngenuo.push(...linha.pares);
          comparacoesIngenuo += linha.comparacoes;
        },
        {
          tamanhoFatia: TAMANHO_FATIA,
          sinal: controle.signal,
          // Progresso por comparações, não por linhas: as primeiras linhas
          // comparam muito mais que as últimas.
          aoProgredir: () => {
            if (atual()) setProgresso(totalComparacoes ? comparacoesIngenuo / totalComparacoes : 1);
          },
        }
      );
      const msIngenuo = Date.now() - inicioIngenuo;

      // 2) Versão otimizada: rápida o bastante para rodar de uma vez.
      const inicioOtimizado = Date.now();
      const otimizado = conflitosOtimizado(consultas);
      const msOtimizado = Date.now() - inicioOtimizado;

      if (!atual()) return;
      const nomes = new Map(medicos.map((m) => [String(m.id), m.nome]));
      setResultado({
        totalConsultas: consultas.length,
        consultasAtivas: ativas.length,
        conflitos: otimizado.pares.map(([a, b]) => ({
          chave: `${a.id}|${b.id}`,
          medico: nomes.get(String(a.medicoId)) ?? `Médico ${a.medicoId}`,
          horarios: [a.dataHora, b.dataHora],
        })),
        ingenuo: { ms: msIngenuo, comparacoes: comparacoesIngenuo },
        otimizado: { ms: msOtimizado, comparacoes: otimizado.comparacoes },
        conferem: mesmosConflitos(paresIngenuo, otimizado.pares),
      });
      setEstado('pronto');
    } catch (e) {
      if (!atual()) return;
      if (e instanceof ProcessamentoCancelado) {
        setEstado('cancelado');
        return;
      }
      console.warn('[conflitos] falha na verificação:', e);
      setErro(mensagemAmigavel(e, 'Não foi possível verificar a agenda agora. Tente novamente.'));
      setEstado('erro');
    }
  };

  const cancelar = () => controleRef.current?.abort();

  return { estado, progresso, resultado, erro, verificar, cancelar };
}
