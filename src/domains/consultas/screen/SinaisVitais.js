import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { Bluetooth, ChevronLeft, RefreshCw } from 'lucide-react-native';
import { criarServicoBle, pedirPermissoes, MODO_SIMULADO } from '../../../services/bluetooth';
import { post, SessaoExpirada } from '../../../api/http';
import { BarraNavegacao } from '../../../components/BarraNavegacao';
import { avisar } from '../../../components/confirmar';
import { cores, sombra } from '../../../theme/cores';
import { useEncerrarSessao } from '../../login/hooks/useEncerrarSessao';
import { buscarConsultas } from '../services/consultasService';
import { idUsuarioLogado, proximaDoUsuario } from '../utils/consultasDoUsuario';

const BPM_MAXIMO = 180;

function classificarBpm(bpm) {
  if (!bpm) return null;
  if (bpm < 50) return { rotulo: 'Abaixo do normal', fundo: cores.ambarClaro, texto: cores.ambar };
  if (bpm > 100) return { rotulo: 'Acima do normal', fundo: cores.vermelhoClaro, texto: cores.vermelho };
  return { rotulo: 'Normal · em repouso', fundo: cores.verdeClaro, texto: cores.verde };
}

// Anel com a frequência atual: o arco cresce até BPM_MAXIMO.
function Medidor({ bpm, desatualizado }) {
  const raio = 44;
  const circunferencia = 2 * Math.PI * raio;
  const progresso = bpm ? Math.min(bpm / BPM_MAXIMO, 1) : 0;
  return (
    <View style={styles.medidor}>
      <Svg width={108} height={108} viewBox="0 0 108 108">
        <Circle cx="54" cy="54" r={raio} stroke={cores.roxoClaro} strokeWidth="9" fill="none" />
        <Circle cx="54" cy="54" r={raio} stroke={desatualizado ? '#A9B1D6' : cores.roxo} strokeWidth="9" fill="none"
          strokeLinecap="round" strokeDasharray={`${circunferencia} ${circunferencia}`}
          strokeDashoffset={circunferencia * (1 - progresso)} transform="rotate(-90 54 54)" />
      </Svg>
      <View style={styles.medidorCentro}>
        <Text style={[styles.bpm, desatualizado && styles.desatualizado]}>{bpm ?? '--'}</Text>
        <Text style={styles.bpmUnidade}>bpm</Text>
      </View>
    </View>
  );
}

// Mini gráfico das últimas leituras.
function Tendencia({ leituras }) {
  const ultimas = leituras.slice(-20);
  if (ultimas.length < 2) return <View style={styles.tendenciaVazia} />;
  const min = Math.min(...ultimas) - 5;
  const max = Math.max(...ultimas) + 5;
  const pontos = ultimas.map((valor, i) => {
    const x = (i / (ultimas.length - 1)) * 140;
    const y = 36 - ((valor - min) / (max - min)) * 32;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  return (
    <Svg width="100%" height={40} viewBox="0 0 140 40" preserveAspectRatio="none">
      <Polyline points={pontos} fill="none" stroke={cores.roxo} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}

function Indicador({ rotulo, valor, unidade }) {
  return (
    <View style={[styles.indicador, sombra]}>
      <Text style={styles.indicadorRotulo}>{rotulo}</Text>
      <Text style={styles.indicadorValor}>
        {valor ?? '--'}{valor != null && unidade ? <Text style={styles.indicadorUnidade}> {unidade}</Text> : null}
      </Text>
    </View>
  );
}

function Campo({ rotulo, ...props }) {
  return (
    <View style={styles.campo}>
      <Text style={styles.campoRotulo}>{rotulo}</Text>
      <TextInput style={styles.input} placeholderTextColor="#9AA3C7" keyboardType="numeric" accessibilityLabel={rotulo} {...props} />
    </View>
  );
}

// Consulta à qual os sinais serão anexados: a da rota ou, vindo da aba Saúde, a próxima ativa.
async function resolverConsultaId(consultaId) {
  if (consultaId) return consultaId;
  const [consultas, usuarioId] = await Promise.all([buscarConsultas(), idUsuarioLogado()]);
  return proximaDoUsuario(consultas, usuarioId)?.id ?? null;
}

export function SinaisVitaisScreen({ navigation, route }) {
  const { consultaId } = route.params || {};
  const encerrarSessao = useEncerrarSessao();

  const [estado, setEstado] = useState('PROCURANDO');
  const [aparelhos, setAparelhos] = useState([]);
  const [aparelhoSelecionado, setAparelhoSelecionado] = useState(null);
  const [leituras, setLeituras] = useState([]);
  const [bpmAtual, setBpmAtual] = useState(null);
  const [bateria, setBateria] = useState(null);
  const [outrosSinais, setOutrosSinais] = useState(null);
  const [ultimaLeitura, setUltimaLeitura] = useState(null);
  const [agora, setAgora] = useState(Date.now());
  const [desatualizado, setDesatualizado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [modoManual, setModoManual] = useState(false);
  const [manual, setManual] = useState({ frequencia: '', oxigenacao: '', temperatura: '', pressao: '' });

  const servicoRef = useRef(null);
  const timeoutBuscaRef = useRef(null);
  const timeoutConexaoPerdidaRef = useRef(null);
  const aparelhoSelecionadoRef = useRef(null);
  const tentativasReconexaoRef = useRef(0);

  useEffect(() => {
    servicoRef.current = criarServicoBle();
    iniciarBusca();

    return () => {
      limparTimeouts();
      if (servicoRef.current) {
        servicoRef.current.pararBusca();
        servicoRef.current.desconectar();
      }
    };
  }, []);

  // Relógio para o "atualizado há X s" do cartão do aparelho.
  useEffect(() => {
    if (estado !== 'CONECTADO') return undefined;
    const intervalo = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(intervalo);
  }, [estado]);

  const limparTimeouts = () => {
    if (timeoutBuscaRef.current) clearTimeout(timeoutBuscaRef.current);
    if (timeoutConexaoPerdidaRef.current) clearTimeout(timeoutConexaoPerdidaRef.current);
  };

  const iniciarBusca = async () => {
    limparTimeouts();
    setEstado('PROCURANDO');
    setAparelhos([]);
    setDesatualizado(false);

    if (!MODO_SIMULADO) {
      const permitido = await pedirPermissoes();
      if (!permitido) {
        avisar('Permissão negada', 'Autorize o uso do Bluetooth nas configurações do seu celular para continuar.');
        setEstado('ERRO');
        return;
      }
    }

    servicoRef.current.procurar((erro, dispositivo) => {
      if (erro || !dispositivo) return;
      setAparelhos((prev) => (prev.find((d) => d.id === dispositivo.id) ? prev : [...prev, dispositivo]));
    });

    timeoutBuscaRef.current = setTimeout(() => {
      if (servicoRef.current) servicoRef.current.pararBusca();
      setEstado((prev) => (prev === 'PROCURANDO' ? 'BUSCA_FINALIZADA' : prev));
    }, 8000);
  };

  // Usado na conexão e em cada reconexão: lê bateria/sinais e escuta a frequência.
  const iniciarMonitoramento = async () => {
    const [nivelBateria, sinais] = await Promise.all([
      servicoRef.current.lerBateria(),
      servicoRef.current.lerOutrosSinais?.() ?? null,
    ]);
    if (nivelBateria !== null) setBateria(nivelBateria);
    if (sinais) setOutrosSinais(sinais);

    servicoRef.current.monitorarFrequencia((bpm) => {
      setBpmAtual(bpm);
      setDesatualizado(false);
      setUltimaLeitura(Date.now());
      setLeituras((prev) => [...prev, bpm]);

      if (timeoutConexaoPerdidaRef.current) clearTimeout(timeoutConexaoPerdidaRef.current);
      timeoutConexaoPerdidaRef.current = setTimeout(() => {
        setDesatualizado(true);
        tentarReconexao();
      }, 5000);
    });
  };

  const conectar = async (aparelho) => {
    if (servicoRef.current) servicoRef.current.pararBusca();
    limparTimeouts();
    setAparelhoSelecionado(aparelho);
    aparelhoSelecionadoRef.current = aparelho;
    setEstado('CONECTANDO');

    try {
      await servicoRef.current.conectar(aparelho.id);
      setEstado('CONECTADO');
      await iniciarMonitoramento();
      tentativasReconexaoRef.current = 0;
    } catch (erro) {
      avisar('Erro de conexão', 'Não foi possível conectar. Aproxime o aparelho, confirme que está ligado e tente de novo.');
      setEstado('BUSCA_FINALIZADA');
      setAparelhoSelecionado(null);
    }
  };

  const tentarReconexao = async () => {
    if (tentativasReconexaoRef.current >= 3 || !aparelhoSelecionadoRef.current) return;
    tentativasReconexaoRef.current += 1;
    try {
      await servicoRef.current.conectar(aparelhoSelecionadoRef.current.id);
      setDesatualizado(false);
      await iniciarMonitoramento();
    } catch {
      // Falhou: o próximo timeout de "sem leituras" tenta de novo (até 3 vezes).
    }
  };

  const media = leituras.length ? Math.round(leituras.reduce((acc, v) => acc + v, 0) / leituras.length) : null;

  const enviarDados = async (sinais, origem) => {
    setEnviando(true);
    try {
      const idConsulta = await resolverConsultaId(consultaId);
      // Sem consulta do próprio paciente, o registro ficaria sem dono: não enviamos.
      if (!idConsulta) {
        avisar('Nenhuma consulta agendada', 'Os sinais vitais são anexados a uma consulta. Agende uma para poder enviá-los.');
        return;
      }
      await post('/sinais-vitais', {
        consultaId: idConsulta,
        ...sinais,
        origem,
        registradoEm: new Date().toISOString(),
      });
      if (servicoRef.current) servicoRef.current.desconectar();
      avisar('Sinais importados', 'Os dados foram anexados ao seu prontuário.');
      navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home');
    } catch (erro) {
      if (erro instanceof SessaoExpirada) return encerrarSessao('Sessão expirada');
      avisar('Erro ao enviar', 'Houve um problema ao salvar os dados. Tente novamente.');
    } finally {
      setEnviando(false);
    }
  };

  const importarProntuario = () => {
    if (!leituras.length) return;
    enviarDados({
      frequenciaCardiaca: media,
      oxigenacao: outrosSinais?.oxigenacao ?? null,
      temperatura: outrosSinais?.temperatura ?? null,
      pressao: outrosSinais?.pressao ?? null,
    }, 'bluetooth');
  };

  const enviarManual = () => {
    const frequencia = parseInt(manual.frequencia, 10);
    if (Number.isNaN(frequencia) || frequencia < 20 || frequencia > 250) {
      avisar('Valor inválido', 'Informe uma frequência cardíaca entre 20 e 250 bpm.');
      return;
    }
    const oxigenacao = manual.oxigenacao ? parseInt(manual.oxigenacao, 10) : null;
    const temperatura = manual.temperatura ? parseFloat(manual.temperatura.replace(',', '.')) : null;
    const [sistolica, diastolica] = manual.pressao.split('/').map((v) => parseInt(v, 10));
    const pressao = sistolica && diastolica ? { sistolica, diastolica } : null;
    if (manual.pressao && !pressao) {
      avisar('Valor inválido', 'Informe a pressão no formato 120/80.');
      return;
    }
    enviarDados({ frequenciaCardiaca: frequencia, oxigenacao, temperatura, pressao }, 'manual');
  };

  const voltar = () => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home'));
  const vindoDaConsulta = !!consultaId;
  const status = classificarBpm(bpmAtual);
  const segundos = ultimaLeitura ? Math.max(0, Math.round((agora - ultimaLeitura) / 1000)) : null;

  const cabecalho = (
    <View style={styles.cabecalho}>
      {vindoDaConsulta && (
        <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={voltar}
          style={({ pressed }) => [styles.voltar, sombra, pressed && styles.pressionado]}>
          <ChevronLeft size={22} color={cores.roxo} />
        </Pressable>
      )}
      <View style={styles.flex}>
        <Text accessibilityRole="header" style={styles.titulo}>{modoManual ? 'Inserir manualmente' : 'Sinais vitais'}</Text>
        <Text style={styles.secundario}>
          {modoManual ? 'Digite os valores medidos em casa' : 'Importe os dados do seu aparelho antes da consulta'}
        </Text>
      </View>
    </View>
  );

  if (modoManual) {
    return (
      <SafeAreaView style={styles.tela} edges={['top', 'left', 'right', ...(vindoDaConsulta ? ['bottom'] : [])]}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {cabecalho}
          <ScrollView contentContainerStyle={styles.conteudo} keyboardShouldPersistTaps="handled">
            <View style={[styles.cartao, sombra]}>
              <Campo rotulo="Frequência cardíaca (bpm) *" placeholder="Ex.: 72" value={manual.frequencia}
                onChangeText={(v) => setManual((m) => ({ ...m, frequencia: v }))} />
              <Campo rotulo="Oxigênio (%)" placeholder="Ex.: 98" value={manual.oxigenacao}
                onChangeText={(v) => setManual((m) => ({ ...m, oxigenacao: v }))} />
              <Campo rotulo="Temperatura (°C)" placeholder="Ex.: 36,5" keyboardType="decimal-pad" value={manual.temperatura}
                onChangeText={(v) => setManual((m) => ({ ...m, temperatura: v }))} />
              <Campo rotulo="Pressão (mmHg)" placeholder="Ex.: 120/80" keyboardType="numbers-and-punctuation" value={manual.pressao}
                onChangeText={(v) => setManual((m) => ({ ...m, pressao: v }))} />
            </View>
          </ScrollView>
          <View style={styles.rodape}>
            <Pressable accessibilityRole="button" disabled={!manual.frequencia || enviando} onPress={enviarManual}
              style={({ pressed }) => [styles.botao, (!manual.frequencia || enviando) && styles.desabilitado, pressed && styles.pressionado]}>
              {enviando ? <ActivityIndicator color={cores.branco} /> : <Text style={styles.botaoTexto}>Salvar no prontuário</Text>}
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => setModoManual(false)} style={styles.linkArea}>
              <Text style={styles.linkTexto}>Voltar para o Bluetooth</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
        {!vindoDaConsulta && <BarraNavegacao ativa="SinaisVitais" />}
      </SafeAreaView>
    );
  }

  const listaAparelhos = aparelhos.map((item) => (
    <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`Conectar a ${item.name}`}
      onPress={() => conectar(item)} style={({ pressed }) => [styles.aparelhoItem, pressed && styles.pressionado]}>
      <View style={styles.iconeBt}><Bluetooth size={18} color={cores.roxo} /></View>
      <Text style={[styles.negrito, styles.flex]}>{item.name}</Text>
      <Text style={styles.linkTexto}>Conectar</Text>
    </Pressable>
  ));

  return (
    <SafeAreaView style={styles.tela} edges={['top', 'left', 'right', ...(vindoDaConsulta ? ['bottom'] : [])]}>
      {cabecalho}
      <ScrollView contentContainerStyle={styles.conteudo}>
        {estado === 'CONECTADO' ? (
          <>
            <View style={[styles.cartao, styles.linha, sombra]}>
              <View style={styles.iconeBtAtivo}><Bluetooth size={18} color={cores.branco} /></View>
              <View style={styles.flex}>
                <Text style={styles.negrito} numberOfLines={1}>{aparelhoSelecionado?.name}</Text>
                <Text style={styles.secundario}>
                  {bateria !== null ? `Bateria ${bateria}% · ` : ''}
                  {segundos === null ? 'aguardando leitura' : `atualizado há ${segundos} s`}
                </Text>
              </View>
              <View style={[styles.pill, desatualizado ? styles.pillAmbar : styles.pillVerde]}>
                <Text style={[styles.pillTexto, { color: desatualizado ? cores.ambar : cores.verde }]}>
                  {desatualizado ? 'Reconectando' : 'Conectado'}
                </Text>
              </View>
            </View>

            <View style={[styles.cartao, styles.cartaoBpm, sombra]}>
              <Medidor bpm={bpmAtual} desatualizado={desatualizado} />
              <View style={[styles.flex, styles.bpmInfo]}>
                <Text style={styles.negrito}>Frequência cardíaca</Text>
                {status && (
                  <View style={[styles.pill, { backgroundColor: status.fundo }]}>
                    <Text style={[styles.pillTexto, { color: status.texto }]}>{status.rotulo}</Text>
                  </View>
                )}
                <Tendencia leituras={leituras} />
                <Text style={styles.secundario}>
                  {leituras.length} leituras{media ? ` · média ${media} bpm` : ''}
                </Text>
              </View>
            </View>
            {desatualizado && (
              <Text accessibilityRole="alert" style={styles.aviso}>Sem leituras recentes: a conexão pode ter caído.</Text>
            )}

            <View style={styles.indicadores}>
              <Indicador rotulo="Oxigênio" valor={outrosSinais?.oxigenacao} unidade="%" />
              <Indicador rotulo="Temperatura"
                valor={outrosSinais?.temperatura?.toLocaleString('pt-BR', { minimumFractionDigits: 1 })} unidade="°C" />
              <Indicador rotulo="Pressão"
                valor={outrosSinais?.pressao ? `${outrosSinais.pressao.sistolica}/${outrosSinais.pressao.diastolica}` : null} />
            </View>
          </>
        ) : (
          <View style={[styles.cartao, sombra]}>
            {(estado === 'PROCURANDO' || estado === 'CONECTANDO') && (
              <View style={styles.status}>
                <ActivityIndicator color={cores.roxo} />
                <Text style={styles.negrito}>
                  {estado === 'PROCURANDO' ? 'Procurando aparelhos…' : `Conectando a ${aparelhoSelecionado?.name}…`}
                </Text>
                <Text style={[styles.secundario, styles.centro]}>
                  {estado === 'PROCURANDO' ? 'Deixe o aparelho ligado e perto do celular.' : 'Isso leva alguns segundos.'}
                </Text>
              </View>
            )}
            {estado === 'BUSCA_FINALIZADA' && !aparelhos.length && (
              <Text style={[styles.secundario, styles.centro]}>
                Nenhum aparelho encontrado. Ligue o aparelho, deixe-o perto do celular e procure novamente, ou insira os valores manualmente.
              </Text>
            )}
            {estado === 'ERRO' && (
              <Text style={[styles.aviso, styles.centro]}>Permissão de Bluetooth necessária para buscar aparelhos.</Text>
            )}
            {estado !== 'CONECTANDO' && listaAparelhos}
            {(estado === 'BUSCA_FINALIZADA' || estado === 'ERRO') && (
              <Pressable accessibilityRole="button" onPress={iniciarBusca}
                style={({ pressed }) => [styles.botaoContorno, pressed && styles.pressionado]}>
                <RefreshCw size={16} color={cores.roxo} />
                <Text style={styles.linkTexto}>Procurar novamente</Text>
              </Pressable>
            )}
          </View>
        )}
      </ScrollView>

      <View style={styles.rodape}>
        <Pressable accessibilityRole="button" disabled={!leituras.length || enviando || estado !== 'CONECTADO'}
          onPress={importarProntuario}
          style={({ pressed }) => [styles.botao, (!leituras.length || enviando || estado !== 'CONECTADO') && styles.desabilitado,
            pressed && styles.pressionado]}>
          {enviando ? <ActivityIndicator color={cores.branco} /> : <Text style={styles.botaoTexto}>Importar para o prontuário</Text>}
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => setModoManual(true)} style={styles.linkArea}>
          <Text style={styles.secundario}>Sem aparelho? <Text style={styles.linkTexto}>Inserir manualmente</Text></Text>
        </Pressable>
      </View>
      {!vindoDaConsulta && <BarraNavegacao ativa="SinaisVitais" />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  flex: { flex: 1 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  centro: { textAlign: 'center' },
  cabecalho: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8, width: '100%', maxWidth: 560, alignSelf: 'center',
  },
  voltar: { backgroundColor: cores.branco, width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  titulo: { color: cores.roxo, fontWeight: '800', fontSize: 23 },
  conteudo: { padding: 16, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
  cartao: { backgroundColor: cores.branco, borderRadius: 18, padding: 14, gap: 12 },
  negrito: { fontSize: 15, fontWeight: '700', color: cores.texto },
  secundario: { fontSize: 13, color: cores.textoSecundario },
  iconeBt: { width: 36, height: 36, borderRadius: 11, backgroundColor: cores.roxoClaro, alignItems: 'center', justifyContent: 'center' },
  iconeBtAtivo: { width: 40, height: 40, borderRadius: 12, backgroundColor: cores.roxo, alignItems: 'center', justifyContent: 'center' },
  pill: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  pillVerde: { backgroundColor: cores.verdeClaro },
  pillAmbar: { backgroundColor: cores.ambarClaro },
  pillTexto: { fontSize: 11, fontWeight: '700' },
  cartaoBpm: { flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 2, borderColor: cores.roxoClaro },
  medidor: { width: 108, height: 108, alignItems: 'center', justifyContent: 'center' },
  medidorCentro: { position: 'absolute', alignItems: 'center' },
  bpm: { fontSize: 30, fontWeight: '800', color: cores.texto },
  bpmUnidade: { fontSize: 12, color: cores.textoSecundario, marginTop: -2 },
  desatualizado: { color: '#A9B1D6' },
  bpmInfo: { gap: 6 },
  tendenciaVazia: { height: 40 },
  aviso: { color: cores.vermelho, fontSize: 13 },
  indicadores: { flexDirection: 'row', gap: 10 },
  indicador: { flex: 1, backgroundColor: cores.branco, borderRadius: 16, padding: 12, gap: 4 },
  indicadorRotulo: { fontSize: 12, color: cores.textoSecundario },
  indicadorValor: { fontSize: 20, fontWeight: '800', color: cores.texto },
  indicadorUnidade: { fontSize: 12, fontWeight: '600', color: cores.textoSecundario },
  status: { alignItems: 'center', gap: 6, paddingVertical: 12 },
  aparelhoItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52,
    paddingHorizontal: 10, borderRadius: 14, backgroundColor: cores.fundo,
  },
  botaoContorno: {
    flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
    minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: cores.borda,
  },
  rodape: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4, gap: 2, width: '100%', maxWidth: 560, alignSelf: 'center' },
  botao: { minHeight: 52, borderRadius: 14, backgroundColor: cores.roxo, alignItems: 'center', justifyContent: 'center' },
  botaoTexto: { color: cores.branco, fontWeight: '700', fontSize: 15 },
  desabilitado: { opacity: 0.45 },
  pressionado: { opacity: 0.6 },
  linkArea: { minHeight: 40, alignItems: 'center', justifyContent: 'center' },
  linkTexto: { color: cores.roxo, fontWeight: '700', fontSize: 13 },
  campo: { gap: 6 },
  campoRotulo: { fontSize: 13, fontWeight: '600', color: cores.texto },
  input: {
    borderWidth: 1, borderColor: cores.borda, borderRadius: 12, paddingHorizontal: 12,
    minHeight: 46, fontSize: 15, color: cores.texto, backgroundColor: cores.fundo,
  },
});
