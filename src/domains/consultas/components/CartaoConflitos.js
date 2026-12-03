import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { CalendarSearch } from 'lucide-react-native';
import { Botao } from '../../../components/Botao';
import { cores, sombra } from '../../../theme/cores';
import { partesData } from '../utils/formatacao';
import { useVerificacaoConflitos } from '../hooks/useVerificacaoConflitos';

const MAX_LISTADOS = 5;

const formatarMs = (ms) => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);
const formatarNumero = (n) => n.toLocaleString('pt-BR');

// Cartão da recepção: procura consultas do mesmo médico com horários
// sobrepostos (Aula 10: processamento pesado sem travar a interface).
export function CartaoConflitos() {
  const { estado, progresso, resultado, erro, verificar, cancelar } = useVerificacaoConflitos();
  const rodando = estado === 'buscando' || estado === 'verificando';

  return (
    <View style={[styles.cartao, sombra]}>
      <View style={styles.topo}>
        <View style={styles.icone}><CalendarSearch size={22} color={cores.roxo} /></View>
        <View style={styles.flex}>
          <Text style={styles.nome}>Verificar conflitos da agenda</Text>
          <Text style={styles.secundario}>Consultas do mesmo médico com horários sobrepostos</Text>
        </View>
      </View>

      {rodando && (
        <View style={styles.bloco} accessibilityLiveRegion="polite">
          {estado === 'buscando' ? (
            <View style={styles.linha}>
              <ActivityIndicator color={cores.roxo} />
              <Text style={styles.secundario}>Buscando consultas…</Text>
            </View>
          ) : (
            <>
              <View
                style={styles.trilho}
                accessibilityRole="progressbar"
                accessibilityValue={{ min: 0, max: 100, now: Math.round(progresso * 100) }}
              >
                <View style={[styles.barra, { width: `${progresso * 100}%` }]} />
              </View>
              <Text style={styles.secundario}>
                Verificando… {Math.round(progresso * 100)}% · a tela continua respondendo
              </Text>
            </>
          )}
          <Botao titulo="Cancelar" variante="contorno" onPress={cancelar} />
        </View>
      )}

      {!rodando && estado === 'cancelado' && (
        <Text style={styles.aviso}>Verificação cancelada. Nenhum resultado parcial foi usado.</Text>
      )}

      {!rodando && estado === 'erro' && <Text style={styles.erro}>{erro}</Text>}

      {!rodando && estado === 'pronto' && resultado && <Resultado resultado={resultado} />}

      {!rodando && (
        <Botao titulo={estado === 'parado' ? 'Verificar' : 'Verificar novamente'} onPress={verificar} />
      )}
    </View>
  );
}

function Resultado({ resultado }) {
  const { conflitos, totalConsultas, consultasAtivas, ingenuo, otimizado, conferem } = resultado;
  const listados = conflitos.slice(0, MAX_LISTADOS);

  return (
    <View style={styles.bloco}>
      <Text style={[styles.resumo, conflitos.length ? styles.textoVermelho : styles.textoVerde]}>
        {conflitos.length === 0
          ? 'Nenhum conflito encontrado'
          : `${formatarNumero(conflitos.length)} ${conflitos.length === 1 ? 'conflito encontrado' : 'conflitos encontrados'}`}
      </Text>
      <Text style={styles.secundario}>
        {formatarNumero(consultasAtivas)} consultas ativas de {formatarNumero(totalConsultas)} (canceladas não contam)
      </Text>

      {listados.map(({ chave, medico, horarios }) => {
        const [a, b] = horarios.map(partesData);
        return (
          <Text key={chave} style={styles.item}>
            • {medico}: {a.curta}, {a.hora} × {b.hora}
          </Text>
        );
      })}
      {conflitos.length > MAX_LISTADOS && (
        <Text style={styles.secundario}>e mais {formatarNumero(conflitos.length - MAX_LISTADOS)}…</Text>
      )}

      <View style={styles.medicao}>
        <Text style={styles.medicaoTitulo}>Desempenho</Text>
        <Text style={styles.secundario}>
          Todas contra todas (em fatias): {formatarMs(ingenuo.ms)} · {formatarNumero(ingenuo.comparacoes)} comparações
        </Text>
        <Text style={styles.secundario}>
          Agrupada por médico e ordenada: {formatarMs(otimizado.ms)} · {formatarNumero(otimizado.comparacoes)} comparações
        </Text>
        <Text style={conferem ? styles.textoVerde : styles.textoVermelho}>
          {conferem ? '✓ As duas versões acharam os mesmos conflitos' : '✗ As versões divergiram'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cartao: { backgroundColor: cores.branco, borderRadius: 16, padding: 16, gap: 14 },
  topo: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  icone: { width: 44, height: 44, borderRadius: 14, backgroundColor: cores.roxoClaro, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, gap: 2 },
  nome: { fontSize: 15, fontWeight: '700', color: cores.texto },
  secundario: { fontSize: 13, color: cores.textoSecundario },
  bloco: { gap: 8 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  trilho: { height: 10, borderRadius: 5, backgroundColor: cores.cinzaClaro, overflow: 'hidden' },
  barra: { height: '100%', backgroundColor: cores.roxo },
  resumo: { fontSize: 15, fontWeight: '700' },
  item: { fontSize: 13, color: cores.texto },
  medicao: { gap: 4, padding: 12, borderRadius: 12, backgroundColor: cores.fundo },
  medicaoTitulo: { fontSize: 13, fontWeight: '700', color: cores.texto },
  aviso: { fontSize: 13, color: cores.ambar, backgroundColor: cores.ambarClaro, padding: 10, borderRadius: 10 },
  erro: { fontSize: 13, color: cores.vermelho, backgroundColor: cores.vermelhoClaro, padding: 10, borderRadius: 10 },
  textoVerde: { color: cores.verde, fontWeight: '700', fontSize: 13 },
  textoVermelho: { color: cores.vermelho, fontWeight: '700', fontSize: 13 },
});
