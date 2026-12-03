import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bell, Bluetooth, CalendarDays, ChevronLeft, ChevronRight, Clock, MapPin, MessageSquare, Navigation } from 'lucide-react-native';
import { SessaoExpirada } from '../../../api/http';
import { avisar, confirmar } from '../../../components/confirmar';
import { cores, sombra } from '../../../theme/cores';
import { descreverLembrete } from '../../../services/descreverLembrete';
import { cancelarLembrete, situacaoLembrete } from '../../../services/lembretes';
import { MapaClinica } from '../../clinica/components/MapaClinica';
import { useDistanciaClinica } from '../../clinica/hooks/useDistanciaClinica';
import { CLINICA, ENDERECO_CLINICA, urlRotaClinica } from '../../clinica/services/clinicaService';
import { useEncerrarSessao } from '../../login/hooks/useEncerrarSessao';
import { buscarMedicos } from '../../medicos/services/medicosService';
import { SeloStatus } from '../components/SeloStatus';
import { buscarConsultaPorId, buscarConsultas, cancelarConsulta } from '../services/consultasService';
import { descreverEnvioSms, pedirEnvioPeloServidor } from '../../../services/sms';
import { especialidadeDe, iniciaisDe, partesData, tipoStatus } from '../utils/formatacao';
import { idUsuarioLogado, proximaDoUsuario } from '../utils/consultasDoUsuario';

// Sem consultaId (ex.: atalho da Home), mostramos a próxima consulta ativa.
async function carregarConsulta(consultaId) {
  if (consultaId) return buscarConsultaPorId(consultaId);
  const [consultas, usuarioId] = await Promise.all([buscarConsultas(), idUsuarioLogado()]);
  return proximaDoUsuario(consultas, usuarioId);
}

function formatarKm(km) {
  return km.toLocaleString('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
}

export function ConsultaScreen({ navigation, route }) {
  const consultaId = route.params?.consultaId;
  const encerrarSessao = useEncerrarSessao();
  const [consulta, setConsulta] = useState(null);
  const [medico, setMedico] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [cancelando, setCancelando] = useState(false);
  // undefined = nenhum SMS pedido; null = pedindo; objeto = resposta do servidor.
  const [smsCancelamento, setSmsCancelamento] = useState(undefined);
  // Estado do lembrete conferido no sistema (null = conferindo).
  const [lembrete, setLembrete] = useState(null);
  const [canceladaAgora, setCanceladaAgora] = useState(false);
  const { clinica, trajeto, carregando: localizando, aviso } = useDistanciaClinica();

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [encontrada, medicos] = await Promise.all([carregarConsulta(consultaId), buscarMedicos()]);
      setConsulta(encontrada);
      setMedico(medicos.find((m) => String(m.id) === String(encontrada?.medicoId)) ?? null);
    } catch (e) {
      if (e instanceof SessaoExpirada) return encerrarSessao('Sessão expirada');
      setErro('Não foi possível carregar a consulta.');
    } finally {
      setCarregando(false);
    }
  }, [consultaId]);

  useEffect(() => { carregar(); }, [carregar]);

  // Confere o lembrete sempre que a consulta muda (ao abrir e depois de cancelar).
  useEffect(() => {
    if (!consulta) return;
    setLembrete(null);
    situacaoLembrete(consulta).then(setLembrete).catch(() => setLembrete({ situacao: 'falha' }));
  }, [consulta]);

  async function cancelar() {
    const data = partesData(consulta.dataHora);
    const ok = await confirmar(
      'Cancelar consulta?',
      `A consulta com ${medico?.nome ?? 'o médico'} em ${data.curta}, às ${data.hora}, será cancelada.`,
      'Cancelar consulta',
    );
    if (!ok) return;
    setCancelando(true);
    try {
      const cancelada = await cancelarConsulta(consulta);
      // Remove o lembrete ANTES de atualizar a tela: quando o cartão conferir,
      // o sistema já não tem o lembrete e ele mostra "removido".
      await cancelarLembrete(consulta.id);
      setCanceladaAgora(true);
      setConsulta(cancelada);
      // Sem await: o cancelamento já terminou; o cartão do SMS se atualiza sozinho.
      setSmsCancelamento(null);
      pedirEnvioPeloServidor(consulta.id, 'cancelamento').then(setSmsCancelamento);
    } catch (e) {
      if (e instanceof SessaoExpirada) return encerrarSessao('Sessão expirada');
      avisar('Não foi possível cancelar', 'Verifique sua conexão e tente novamente.');
    } finally {
      setCancelando(false);
    }
  }

  function abrirRota() {
    Linking.openURL(urlRotaClinica(clinica)).catch(() =>
      avisar('Não foi possível abrir o mapa', 'Nenhum aplicativo de mapas ou navegador disponível.'));
  }

  const voltar = () => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home'));
  const ativa = consulta && ['confirmada', 'aguardando'].includes(tipoStatus(consulta.status));
  const data = consulta && partesData(consulta.dataHora);

  return (
    <SafeAreaView style={styles.tela} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.cabecalho}>
        <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={voltar}
          style={({ pressed }) => [styles.voltar, sombra, pressed && styles.pressionado]}>
          <ChevronLeft size={22} color={cores.roxo} />
        </Pressable>
        <Text accessibilityRole="header" style={styles.titulo}>Detalhes da consulta</Text>
        {consulta && <SeloStatus status={consulta.status} />}
      </View>

      {carregando && <ActivityIndicator color={cores.roxo} style={styles.espaco} />}
      {!carregando && (erro || !consulta) && (
        <View style={styles.vazio}>
          <Text style={styles.negrito}>{erro ?? 'Nenhuma consulta encontrada.'}</Text>
          <Pressable accessibilityRole="button" onPress={erro ? carregar : () => navigation.navigate('Agendamento')}>
            <Text style={styles.link}>{erro ? 'Tentar novamente' : 'Agendar uma consulta'}</Text>
          </Pressable>
        </View>
      )}

      {!carregando && consulta && (
        <>
          <ScrollView contentContainerStyle={styles.conteudo}>
            <View style={[styles.cartao, sombra, styles.semPadding]}>
              <MapaClinica localizacao={clinica} altura={170} />
              <View style={styles.mapaRodape}>
                <View style={styles.distancia}>
                  <Navigation size={14} color={cores.roxo} />
                  {localizando
                    ? <Text style={styles.distanciaTexto}>Calculando distância…</Text>
                    : <Text style={styles.distanciaTexto} numberOfLines={2}>
                        {trajeto ? `${formatarKm(trajeto.km)} km · cerca de ${trajeto.minutos} min` : aviso}
                      </Text>}
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Abrir rota até a clínica no mapa"
                  onPress={abrirRota} style={({ pressed }) => [styles.botaoRota, pressed && styles.pressionado]}>
                  <Text style={styles.botaoRotaTexto}>Abrir rota</Text>
                </Pressable>
              </View>
            </View>

            <View style={[styles.cartao, sombra]}>
              <View style={styles.linha}>
                <View style={styles.avatar}><Text style={styles.avatarTexto}>{iniciaisDe(medico?.nome)}</Text></View>
                <View style={styles.flex}>
                  <Text style={styles.negrito}>{medico?.nome ?? 'Médico não encontrado'}</Text>
                  <Text style={styles.secundario}>
                    {especialidadeDe(medico?.especialidade)}{medico?.crm ? ` · CRM ${medico.crm}` : ''}
                  </Text>
                </View>
              </View>
              <View style={[styles.linha, styles.divisor]}>
                <View style={[styles.linha, styles.flex]}>
                  <CalendarDays size={17} color={cores.roxo} />
                  <Text style={styles.texto}>{data.curta}</Text>
                </View>
                <View style={[styles.linha, styles.flex]}>
                  <Clock size={17} color={cores.roxo} />
                  <Text style={styles.texto}>{data.hora}</Text>
                </View>
              </View>
              <View style={styles.linhaTopo}>
                <MapPin size={17} color={cores.roxo} style={styles.iconeTopo} />
                <View style={styles.flex}>
                  <Text style={styles.texto}>{medico?.unidade ?? CLINICA.nome}</Text>
                  <Text style={styles.secundario}>{ENDERECO_CLINICA}</Text>
                </View>
              </View>
            </View>

            {(ativa || canceladaAgora) && (
              <View style={[styles.cartao, sombra]}>
                <View style={styles.linha}>
                  <Bell size={17} color={cores.roxo} />
                  <Text style={styles.negrito}>Lembrete</Text>
                </View>
                <Text style={styles.secundario} accessibilityLiveRegion="polite">{descreverLembrete(lembrete)}</Text>
                {lembrete?.situacao === 'sem-permissao' && (
                  <Pressable accessibilityRole="button" onPress={() => Linking.openSettings()}>
                    <Text style={styles.link}>Abrir configurações</Text>
                  </Pressable>
                )}
              </View>
            )}

            {smsCancelamento !== undefined && (
              <View style={[styles.cartao, sombra]}>
                <View style={styles.linha}>
                  <MessageSquare size={17} color={cores.roxo} />
                  <Text style={styles.negrito}>SMS de cancelamento</Text>
                </View>
                {!!smsCancelamento?.texto && <Text style={styles.texto}>{smsCancelamento.texto}</Text>}
                <Text style={styles.secundario} accessibilityLiveRegion="polite">
                  {descreverEnvioSms('cancelamento', smsCancelamento)}
                </Text>
              </View>
            )}

            {ativa && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Importar sinais vitais do aparelho Bluetooth"
                onPress={() => navigation.navigate('SinaisVitais', { consultaId: consulta.id })}
                style={({ pressed }) => [styles.cartao, styles.linha, styles.importar, pressed && styles.pressionado]}
              >
                <View style={styles.iconeBt}><Bluetooth size={18} color={cores.roxo} /></View>
                <View style={styles.flex}>
                  <Text style={styles.importarTitulo}>Importar sinais vitais</Text>
                  <Text style={styles.secundario}>Conecte seu aparelho via Bluetooth antes da consulta</Text>
                </View>
                <ChevronRight size={20} color={cores.roxo} />
              </Pressable>
            )}
          </ScrollView>

          {ativa && (
            <View style={styles.rodape}>
              <Pressable
                accessibilityRole="button"
                disabled={cancelando}
                onPress={() => navigation.navigate('Agendamento', { especialidade: medico?.especialidade, medicoId: medico?.id, consultaOriginalId: consulta.id })}
                style={({ pressed }) => [styles.botao, styles.botaoSecundario, pressed && styles.pressionado]}
              >
                <Text style={styles.botaoSecundarioTexto}>Reagendar</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={cancelando}
                onPress={cancelar}
                style={({ pressed }) => [styles.botao, styles.botaoPerigo, (pressed || cancelando) && styles.pressionado]}
              >
                {cancelando
                  ? <ActivityIndicator color={cores.vermelho} />
                  : <Text style={styles.botaoPerigoTexto}>Cancelar consulta</Text>}
              </Pressable>
            </View>
          )}
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  flex: { flex: 1 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  linhaTopo: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  iconeTopo: { marginTop: 1 },
  cabecalho: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingVertical: 12, width: '100%', maxWidth: 560, alignSelf: 'center',
  },
  titulo: { flex: 1, color: cores.roxo, fontWeight: '800', fontSize: 21 },
  voltar: { backgroundColor: cores.branco, width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  conteudo: { paddingHorizontal: 16, paddingBottom: 20, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
  cartao: { backgroundColor: cores.branco, borderRadius: 18, padding: 14, gap: 12 },
  semPadding: { padding: 8, gap: 8 },
  mapaRodape: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4, paddingBottom: 2 },
  distancia: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: cores.fundo, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 7,
  },
  distanciaTexto: { flex: 1, fontSize: 12, color: cores.texto, fontWeight: '600' },
  botaoRota: { backgroundColor: cores.roxo, borderRadius: 10, paddingHorizontal: 14, minHeight: 36, justifyContent: 'center' },
  botaoRotaTexto: { color: cores.branco, fontWeight: '700', fontSize: 13 },
  avatar: { width: 44, height: 44, borderRadius: 13, backgroundColor: cores.roxo, alignItems: 'center', justifyContent: 'center' },
  avatarTexto: { color: cores.branco, fontWeight: '800', fontSize: 15 },
  negrito: { fontSize: 15, fontWeight: '700', color: cores.texto },
  secundario: { fontSize: 13, color: cores.textoSecundario },
  texto: { fontSize: 14, color: cores.texto },
  divisor: { borderTopWidth: 1, borderColor: cores.borda, paddingTop: 12 },
  importar: { backgroundColor: cores.roxoClaro, borderWidth: 1, borderColor: '#D3DAF7' },
  iconeBt: { width: 36, height: 36, borderRadius: 11, backgroundColor: cores.branco, alignItems: 'center', justifyContent: 'center' },
  importarTitulo: { fontSize: 14, fontWeight: '700', color: cores.roxo },
  rodape: {
    flexDirection: 'row', gap: 10, padding: 16, backgroundColor: cores.branco,
    borderTopWidth: 1, borderTopColor: cores.borda, width: '100%', maxWidth: 560, alignSelf: 'center',
  },
  botao: { flex: 1, minHeight: 48, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  botaoSecundario: { backgroundColor: cores.branco, borderWidth: 1, borderColor: cores.borda },
  botaoSecundarioTexto: { color: cores.roxo, fontWeight: '700', fontSize: 14 },
  botaoPerigo: { backgroundColor: cores.vermelhoClaro },
  botaoPerigoTexto: { color: cores.vermelho, fontWeight: '700', fontSize: 14 },
  pressionado: { opacity: 0.6 },
  espaco: { marginTop: 32 },
  vazio: { alignItems: 'center', gap: 6, padding: 32 },
  link: { color: cores.roxo, fontWeight: '700', fontSize: 14, padding: 8 },
});
