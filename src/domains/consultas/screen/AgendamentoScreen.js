import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Bell, CalendarDays, Check, ChevronLeft, Clock, MapPin, MessageSquare } from 'lucide-react-native';
import { buscarMedicos } from '../../medicos/services/medicosService';
import { atualizarConsulta, buscarConsultas, buscarHorarios, cancelarConsulta, criarConsulta } from '../services/consultasService';
import { estaCancelada } from '../utils/formatacao';
import { idUsuarioLogado } from '../utils/consultasDoUsuario';
import { descreverLembrete } from '../../../services/descreverLembrete';
import { agendarLembrete, cancelarLembrete, situacaoLembrete } from '../../../services/lembretes';
import { descreverEnvioSms, pedirEnvioPeloServidor } from '../../../services/sms';

const roxo = '#3430AD';
const especialidades = {
  Cardiologista: 'Cardiologia',
  Neurologista: 'Neurologia',
  Gastroenterologista: 'Gastro',
  'Clínico Geral': 'Clínica Geral',
  Ginecologista: 'Ginecologia',
};
const especialidadeDe = (valor) => especialidades[valor] ?? valor;
const diasSemana = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const diasApi = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

function dataLocal(data) {
  return [data.getFullYear(), data.getMonth() + 1, data.getDate()]
    .map((valor) => String(valor).padStart(2, '0')).join('-');
}

function formatarData(dataHora) {
  return new Date(dataHora).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' });
}

function horariosDoDia(horarios, medico, dia) {
  const minutos = (hora) => {
    const [h, m] = hora.split(':').map(Number);
    return h * 60 + m;
  };
  const opcoes = new Set();
  for (const faixa of horarios) {
    if (String(faixa.medicoId) !== String(medico?.id) || faixa.diaSemana !== diasApi[dia.getDay()]) continue;
    const fim = minutos(faixa.horaFim);
    for (let inicio = minutos(faixa.horaInicio); inicio + 30 <= fim; inicio += 30) {
      opcoes.add([Math.floor(inicio / 60), inicio % 60].map((valor) => String(valor).padStart(2, '0')).join(':'));
    }
  }
  return [...opcoes].sort();
}

function ocupado(consultas, medicoId, dataHora) {
  return consultas.some((consulta) => String(consulta.medicoId) === String(medicoId)
    && !consulta.status?.toLowerCase().startsWith('cancelad')
    && new Date(consulta.dataHora).getTime() === new Date(dataHora).getTime());
}

function Identificacao({ medico, ativo = true }) {
  const iniciais = medico.nome.trim().split(/\s+/).filter((parte) => !parte.endsWith('.'));
  const sigla = (iniciais[0]?.[0] ?? '') + (iniciais.length > 1 ? iniciais.at(-1)[0] : '');
  return (
    <>
      <View style={[styles.avatar, ativo && styles.ativo]}>
        <Text style={[styles.negrito, ativo && styles.branco]}>{sigla.toUpperCase()}</Text>
      </View>
      <View style={styles.flex}>
        <Text style={styles.negrito}>{medico.nome}</Text>
        <Text style={styles.secundario}>{especialidadeDe(medico.especialidade)}{medico.crm ? ' · CRM ' + medico.crm : ''}</Text>
      </View>
    </>
  );
}

function Botao({ children, onPress, desabilitado }) {
  return (
    <Pressable accessibilityRole="button" disabled={desabilitado} onPress={onPress}
      style={[styles.botao, desabilitado && styles.desabilitado]}>
      <Text style={[styles.negrito, styles.branco]}>{children}</Text>
    </Pressable>
  );
}

export function AgendamentoScreen({ navigation, route }) {
  const { width } = useWindowDimensions();
  const [especialidade, setEspecialidade] = useState(especialidadeDe(route.params?.especialidade));
  const [dados, setDados] = useState(null);
  // Reagendar chega com o médico da consulta atual já selecionado.
  const [medicoId, setMedicoId] = useState(route.params?.medicoId ?? null);
  // Ao reagendar: a consulta que deve ser cancelada depois que a nova for criada.
  const consultaOriginalId = route.params?.consultaOriginalId;
  const [diaIndice, setDiaIndice] = useState(0);
  const [hora, setHora] = useState(null);
  const [erro, setErro] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [confirmada, setConfirmada] = useState(null);
  const [lembrete, setLembrete] = useState(null); // estado do lembrete conferido no sistema
  // Consulta confirmada mais recente, para o efeito de foco abaixo não depender dela.
  const confirmadaRef = useRef(null);
  useEffect(() => { confirmadaRef.current = confirmada; }, [confirmada]);
  // Voltando de outra tela (ex.: religou os lembretes no Perfil), reaplica e
  // confere o lembrete. É idempotente: reagendar só substitui o mesmo lembrete.
  useFocusEffect(useCallback(() => {
    if (confirmadaRef.current) aplicarLembrete(confirmadaRef.current);
  }, []));
  const [sms, setSms] = useState(null); // { tipo, resultado } do SMS de confirmação/reagendamento

  const [dias] = useState(() => Array.from({ length: 7 }, (_, indice) => {
    const data = new Date();
    data.setDate(data.getDate() + indice);
    return data;
  }));
  const requisicaoEmCurso = useRef(false);

  const carregar = useCallback(async () => {
    setErro(null);
    try {
      const [medicos, horarios, consultas] = await Promise.all([buscarMedicos(), buscarHorarios(), buscarConsultas()]);
      setDados({ medicos, horarios, consultas });
    } catch {
      setErro('Não foi possível carregar a agenda.');
    }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  const medicos = dados?.medicos ?? [];
  const filtros = [...new Set([...Object.values(especialidades), ...medicos.map((item) => especialidadeDe(item.especialidade))])];
  const filtro = especialidade ?? filtros[0];
  const filtrados = medicos.filter((item) => especialidadeDe(item.especialidade) === filtro);
  const medico = filtrados.find((item) => item.id === medicoId) ?? filtrados[0];
  const dia = dias[diaIndice];
  const horarios = horariosDoDia(dados?.horarios ?? [], medico, dia);
  const dataHora = hora && dataLocal(dia) + 'T' + hora + ':00';
  const indisponivel = (opcao) => {
    const inicio = dataLocal(dia) + 'T' + opcao + ':00';
    return new Date(inicio) <= new Date() || ocupado(dados.consultas, medico.id, inicio);
  };

  async function confirmar() {
    if (requisicaoEmCurso.current || !dataHora || !medico || indisponivel(hora)) return;
    requisicaoEmCurso.current = true;
    setSalvando(true);
    setErro(null);
    try {
      // Usuário salvo no aparelho (com a API de auth como reserva): o agendamento não
      // pode depender de um /perfil que falha quando o auth-api é reiniciado.
      const [consultas, usuarioId] = await Promise.all([buscarConsultas(), idUsuarioLogado()]);
      if (usuarioId == null) {
        setErro('Não foi possível identificar sua conta. Saia e entre novamente para agendar.');
        return;
      }
      if (ocupado(consultas, medico.id, dataHora) || new Date(dataHora) <= new Date()) {
        setDados((atual) => ({ ...atual, consultas }));
        setHora(null);
        setErro('Esse horário ficou indisponível. Escolha outro.');
        return;
      }
      const consulta = await criarConsulta({
        usuarioId, medicoId: medico.id, dataHora, status: 'Confirmada', lembreteUmaHora: true,
      });
      let atualizadas = [...consultas, consulta];
      let reagendada = false;

      // Reagendamento: cancela a antiga só DEPOIS de a nova existir. Se algo falhar,
      // o pior caso é o paciente ficar com duas (e ser avisado), nunca com nenhuma.
      // Só cancela se ainda estiver ativa e for do mesmo usuário: o id veio pela rota.
      const original = consultaOriginalId && consultas.find((c) => String(c.id) === String(consultaOriginalId));
      if (original && !estaCancelada(original) && String(original.usuarioId) === String(usuarioId)) {
        try {
          const cancelada = await cancelarConsulta(original);
          atualizadas = atualizadas.map((c) => (c.id === cancelada.id ? cancelada : c));
          reagendada = true;
          await cancelarLembrete(original.id);
        } catch {
          setErro('Nova consulta confirmada, mas não foi possível cancelar a anterior. Cancele-a em Minhas consultas.');
        }
      }

      setDados((atual) => ({ ...atual, consultas: atualizadas }));
      setConfirmada(consulta);
      await aplicarLembrete(consulta);
      // SMS por último e sem travar: falhar no envio não desfaz o agendamento.
      // O app só pede; o texto e o número quem decide é o servidor.
      const tipoSms = reagendada ? 'reagendamento' : 'confirmacao';
      setSms({ tipo: tipoSms, resultado: null });
      setSms({ tipo: tipoSms, resultado: await pedirEnvioPeloServidor(consulta.id, tipoSms) });
    } catch {
      setErro('Não foi possível confirmar a consulta. Tente novamente.');
    } finally {
      requisicaoEmCurso.current = false;
      setSalvando(false);
    }
  }

  // Liga ou desliga a notificação no aparelho conforme a preferência salva na consulta
  // e depois confere no sistema o que ficou de fato agendado, para o cartão mostrar.
  // Falhar aqui não desfaz o agendamento: o cartão só explica o que aconteceu.
  async function aplicarLembrete(consulta) {
    setLembrete(null);
    try {
      if (consulta.lembreteUmaHora) await agendarLembrete(consulta);
      else await cancelarLembrete(consulta.id);
      setLembrete(await situacaoLembrete(consulta));
    } catch {
      setLembrete({ situacao: 'falha' });
    }
  }

  async function salvarLembrete(valor) {
    if (requisicaoEmCurso.current) return;
    requisicaoEmCurso.current = true;
    setSalvando(true);
    setErro(null);
    try {
      const atualizada = await atualizarConsulta(confirmada.id, { ...confirmada, lembreteUmaHora: valor });
      setConfirmada(atualizada);
      await aplicarLembrete(atualizada);
    } catch {
      setErro('Não foi possível salvar a preferência de lembrete.');
    } finally {
      requisicaoEmCurso.current = false;
      setSalvando(false);
    }
  }

  if (confirmada) {
    const dataExibida = formatarData(confirmada.dataHora);
    const horaExibida = confirmada.dataHora.slice(11, 16);
    const desligadoNoPerfil = lembrete?.situacao === 'desligado-perfil';
    return (
      <SafeAreaView style={styles.tela}>
        <ScrollView contentContainerStyle={styles.confirmacao}>
          <View style={styles.heroi}>
            <View style={styles.selo}><Check color="#FFFFFF" size={28} /></View>
            <Text accessibilityRole="header" style={styles.titulo}>Consulta agendada!</Text>
            <Text style={[styles.secundario, styles.centralizado]}>Seu horário foi reservado. Confira os detalhes da consulta.</Text>
          </View>
          <View style={styles.cartao}>
            <View style={styles.linha}><Identificacao medico={medico} /></View>
            <View style={[styles.linha, styles.detalhes]}>
              <CalendarDays size={17} color={roxo} /><Text style={styles.texto}>{dataExibida}</Text>
              <Clock size={17} color={roxo} /><Text style={styles.texto}>{horaExibida}</Text>
            </View>
            {!!(medico.unidade || medico.endereco) && (
              <View style={styles.linha}><MapPin size={17} color={roxo} /><Text style={styles.texto}>{medico.unidade || medico.endereco}</Text></View>
            )}
          </View>
          <View style={styles.cartao}>
            <View style={styles.linha}><MessageSquare size={17} color="#087A62" />
              <Text style={styles.smsTitulo}>SMS de {sms?.tipo === 'reagendamento' ? 'reagendamento' : 'confirmação'}</Text>
            </View>
            {/* O texto exibido é o que o servidor montou e mandou ao gateway. */}
            {!!sms?.resultado?.texto && <Text style={styles.sms}>{sms.resultado.texto}</Text>}
            <Text style={styles.secundario} accessibilityLiveRegion="polite">
              {descreverEnvioSms(sms?.tipo ?? 'confirmacao', sms?.resultado)}
              {sms?.resultado && !sms.resultado.enfileirado ? ' Sua consulta continua confirmada.' : ''}
            </Text>
          </View>
          <View style={styles.cartao}>
            <View style={styles.linha}>
              <Bell size={19} color={roxo} />
              <View style={styles.flex}>
                <Text style={styles.negrito}>Lembrar 1 hora antes</Text>
                {/* Estado conferido no sistema, e não só a preferência salva. */}
                <Text style={styles.secundario} accessibilityLiveRegion="polite">{descreverLembrete(lembrete)}</Text>
              </View>
              {/* Desligado no Perfil: o interruptor da consulta fica cinza e desligado,
                  porque a preferência geral manda na de cada consulta. */}
              <Switch accessibilityLabel="Lembrar 1 hora antes"
                value={confirmada.lembreteUmaHora && !desligadoNoPerfil}
                disabled={salvando || desligadoNoPerfil} onValueChange={salvarLembrete} trackColor={{ true: roxo }} />
            </View>
            {lembrete?.situacao === 'sem-permissao' && (
              <Pressable accessibilityRole="button" style={styles.link} onPress={() => Linking.openSettings()}>
                <Text style={styles.linkTexto}>Abrir configurações</Text>
              </Pressable>
            )}
            {desligadoNoPerfil && (
              <Pressable accessibilityRole="button" style={styles.link} onPress={() => navigation.navigate('Perfil')}>
                <Text style={styles.linkTexto}>Ir para o Perfil</Text>
              </Pressable>
            )}
          </View>
          {erro && <Text accessibilityRole="alert" style={styles.erro}>{erro}</Text>}
          <View style={styles.acoes}>
            {/* popTo: volta para a lista se ela já está na pilha (veio pelo "+");
                senão, abre a lista no lugar desta tela. Assim o "voltar" do
                celular não reabre a confirmação. */}
            <Botao onPress={() => navigation.popTo('MinhasConsultas')}>Ver minhas consultas</Botao>
            <Pressable accessibilityRole="button" style={styles.link} onPress={() => navigation.popTo('Home')}>
              <Text style={styles.linkTexto}>Voltar ao início</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.tela}>
      <View style={styles.cabecalho}>
        <View style={styles.linha}>
          <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={navigation.goBack} style={styles.voltar}>
            <ChevronLeft size={22} color={roxo} />
          </Pressable>
          <View>
            <Text accessibilityRole="header" style={styles.titulo}>Agendar consulta</Text>
            <Text style={styles.secundario}>Passo 2 de 3 · Médico e horário</Text>
          </View>
        </View>
        <View style={styles.progresso}>
          <View style={[styles.segmento, styles.ativo]} />
          <View style={[styles.segmento, styles.ativo]} />
          <View style={styles.segmento} />
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.opcoes}>
          {filtros.map((item) => (
            <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: filtro === item }}
              disabled={salvando} style={[styles.chip, filtro === item && styles.ativo]}
              onPress={() => { setEspecialidade(item); setMedicoId(null); setHora(null); setErro(null); }}>
              <Text style={[styles.texto, filtro === item && styles.branco]}>{item}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <Text style={styles.negrito}>Médicos disponíveis</Text>
        {!dados && !erro && <ActivityIndicator color={roxo} />}
        {erro && <Text accessibilityRole="alert" style={styles.erro}>{erro}</Text>}
        {!dados && erro && <Botao onPress={carregar}>Tentar novamente</Botao>}
        {dados && !filtrados.length && <Text style={styles.secundario}>Nenhum médico disponível nesta especialidade.</Text>}
        {filtrados.map((item) => {
          const selecionado = item.id === medico?.id;
          return (
            <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: selecionado }}
              disabled={salvando} style={[styles.cartao, styles.linha, selecionado && styles.cartaoAtivo]}
              onPress={() => { setMedicoId(item.id); setHora(null); setErro(null); }}>
              <Identificacao medico={item} ativo={selecionado} />
              <View style={[styles.radio, selecionado && styles.ativo]}>
                {selecionado && <Check size={13} color="#FFFFFF" />}
              </View>
            </Pressable>
          );
        })}
        {medico && (
          <>
            <Text style={styles.negrito}>Data</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.opcoes}>
              {dias.map((data, indice) => (
                <Pressable key={dataLocal(data)} accessibilityRole="button"
                  accessibilityLabel={formatarData(dataLocal(data) + 'T12:00:00')}
                  accessibilityState={{ selected: indice === diaIndice }} disabled={salvando}
                  style={[styles.dia, indice === diaIndice && styles.ativo]}
                  onPress={() => { setDiaIndice(indice); setHora(null); setErro(null); }}>
                  <Text style={[styles.secundario, indice === diaIndice && styles.branco]}>{diasSemana[data.getDay()]}</Text>
                  <Text style={[styles.negrito, indice === diaIndice && styles.branco]}>{data.getDate()}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <Text style={styles.negrito}>Horários livres</Text>
            {(!horarios.length || horarios.every(indisponivel)) && <Text style={styles.secundario}>Nenhum horário livre nesta data.</Text>}
            <View style={styles.horarios}>
              {horarios.map((opcao) => {
                const bloqueado = indisponivel(opcao);
                return (
                  <Pressable key={opcao} accessibilityRole="button"
                    accessibilityState={{ selected: hora === opcao, disabled: bloqueado || salvando }}
                    disabled={bloqueado || salvando}
                    style={[styles.chip, styles.hora, { width: (Math.min(width, 560) - 56) / 4 },
                      hora === opcao && styles.ativo, bloqueado && styles.desabilitado]}
                    onPress={() => { setHora(opcao); setErro(null); }}>
                    <Text style={[styles.texto, hora === opcao && styles.branco, bloqueado && styles.riscado]}>{opcao}</Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>
      <View style={[styles.rodape, styles.linha]}>
        <View style={styles.flex}>
          <Text style={styles.secundario}>Resumo</Text>
          <Text style={styles.negrito}>{dataHora ? formatarData(dataHora) + ' · ' + hora : 'Escolha um horário'}</Text>
          {medico && <Text style={styles.secundario}>{medico.nome}</Text>}
        </View>
        <Botao desabilitado={!hora || salvando || indisponivel(hora)} onPress={confirmar}>
          {salvando ? 'Confirmando…' : 'Confirmar'}
        </Botao>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#F2F4FF' },
  flex: { flex: 1 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cabecalho: { paddingHorizontal: 16, paddingVertical: 12, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
  titulo: { color: roxo, fontWeight: '800', fontSize: 23 },
  voltar: { backgroundColor: '#FFFFFF', width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  progresso: { flexDirection: 'row', gap: 5 },
  segmento: { flex: 1, height: 4, borderRadius: 4, backgroundColor: '#D3DAF7' },
  conteudo: { paddingHorizontal: 16, paddingBottom: 20, gap: 10, width: '100%', maxWidth: 560, alignSelf: 'center' },
  opcoes: { gap: 8, paddingVertical: 2 },
  chip: { borderRadius: 22, backgroundColor: '#FFFFFF', paddingHorizontal: 13, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  ativo: { backgroundColor: roxo, borderColor: roxo },
  branco: { color: '#FFFFFF' },
  texto: { fontSize: 14, color: '#222650' },
  negrito: { fontSize: 15, fontWeight: '700', color: '#1A2048' },
  secundario: { fontSize: 13, color: '#555E81' },
  cartao: { padding: 12, gap: 10, backgroundColor: '#FFFFFF', borderRadius: 16, borderWidth: 1, borderColor: '#E2E7FC' },
  cartaoAtivo: { backgroundColor: '#E9EEFF', borderColor: '#5367FE' },
  avatar: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E0E7FF' },
  radio: { width: 21, height: 21, borderRadius: 11, borderWidth: 1, borderColor: '#A9B8EB', alignItems: 'center', justifyContent: 'center' },
  dia: { minWidth: 44, minHeight: 50, borderRadius: 13, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  horarios: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hora: { borderRadius: 12, paddingHorizontal: 0 },
  rodape: { backgroundColor: '#FFFFFF', padding: 16, width: '100%', maxWidth: 560, alignSelf: 'center' },
  botao: { alignItems: 'center', justifyContent: 'center', minHeight: 48, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 13, backgroundColor: roxo },
  desabilitado: { opacity: 0.45 },
  riscado: { textDecorationLine: 'line-through' },
  erro: { color: '#A52139', fontSize: 14 },
  confirmacao: { flexGrow: 1, width: '100%', maxWidth: 560, alignSelf: 'center', padding: 16, gap: 12 },
  heroi: { alignItems: 'center', padding: 22, gap: 10, backgroundColor: '#E3EAFF', borderBottomLeftRadius: 66, borderBottomRightRadius: 66 },
  selo: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#10876F', borderWidth: 6, borderColor: '#BCEEDF', alignItems: 'center', justifyContent: 'center' },
  centralizado: { textAlign: 'center' },
  detalhes: { borderTopWidth: 1, borderColor: '#E2E7FC', paddingTop: 10 },
  smsTitulo: { color: '#087A62', fontWeight: '700', fontSize: 14 },
  sms: { backgroundColor: '#EEF2FF', color: '#424C72', padding: 10, borderRadius: 10, fontSize: 14 },
  acoes: { marginTop: 'auto', paddingTop: 10, gap: 5 },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  linkTexto: { color: roxo, fontSize: 14, fontWeight: '600' },
});
