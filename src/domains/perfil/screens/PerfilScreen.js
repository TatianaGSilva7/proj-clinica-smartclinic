import React, { useState } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bell, Camera, ChevronDown, ChevronRight, Fingerprint, LogOut, RefreshCw, UserRound } from 'lucide-react-native';
import { BarraNavegacao } from '../../../components/BarraNavegacao';
import { confirmar } from '../../../components/confirmar';
import { cores, sombra } from '../../../theme/cores';
import { useEncerrarSessao } from '../../login/hooks/useEncerrarSessao';
import { iniciaisDe } from '../../consultas/utils/formatacao';
import { usePerfil } from '../hooks/usePerfil';

const PERFIS = { paciente: 'Paciente', medico: 'Médico', recepcao: 'Recepção' };

function Opcao({ Icone, titulo, descricao, valor, onAlternar, onPress, aberto }) {
  const conteudo = (
    <>
      <View style={styles.opcaoIcone}><Icone size={18} color={cores.roxo} /></View>
      <View style={styles.flex}>
        <Text style={styles.opcaoTitulo}>{titulo}</Text>
        {!!descricao && <Text style={styles.secundario}>{descricao}</Text>}
      </View>
      {onAlternar ? (
        <Switch accessibilityLabel={titulo} value={valor} onValueChange={onAlternar}
          trackColor={{ true: cores.roxo, false: '#CBD1EA' }} thumbColor={cores.branco} activeThumbColor={cores.branco} />
      ) : (aberto ? <ChevronDown size={18} color={cores.textoSecundario} /> : <ChevronRight size={18} color={cores.textoSecundario} />)}
    </>
  );
  if (onPress) {
    return (
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: aberto }} onPress={onPress}
        style={({ pressed }) => [styles.opcao, pressed && styles.pressionado]}>
        {conteudo}
      </Pressable>
    );
  }
  return <View style={styles.opcao}>{conteudo}</View>;
}

export function PerfilScreen() {
  const encerrarSessao = useEncerrarSessao();
  const {
    perfil, preferencias, erro, atualizar, tirarFoto, escolherDaGaleria, alternarBiometria, alternarLembretes,
  } = usePerfil();
  const [dadosAbertos, setDadosAbertos] = useState(false);

  async function sair() {
    const ok = await confirmar('Sair da conta?', 'Você precisará entrar com e-mail e senha novamente.', 'Sair');
    if (ok) encerrarSessao();
  }

  const nome = perfil?.nome ?? '';
  const papel = PERFIS[perfil?.perfil] ?? 'Paciente';
  const naWeb = Platform.OS === 'web';

  return (
    <SafeAreaView style={styles.tela} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <Text accessibilityRole="header" style={styles.titulo}>Perfil</Text>

        <View style={styles.identidade}>
          <View>
            {preferencias?.fotoPerfil ? (
              <Image source={{ uri: preferencias.fotoPerfil }} style={styles.foto} accessibilityLabel="Foto de perfil" />
            ) : (
              <View style={[styles.foto, styles.fotoVazia]}>
                {perfil ? <Text style={styles.iniciais}>{iniciaisDe(nome)}</Text> : <ActivityIndicator color={cores.branco} />}
              </View>
            )}
            <Pressable accessibilityRole="button" accessibilityLabel="Trocar foto de perfil"
              onPress={naWeb ? escolherDaGaleria : tirarFoto}
              style={({ pressed }) => [styles.selo, pressed && styles.pressionado]}>
              <Camera size={14} color={cores.roxo} />
            </Pressable>
          </View>
          <Text style={styles.nome}>{nome || ' '}</Text>
          <Text style={styles.secundario}>{perfil?.email ? `${perfil.email} · ` : ''}{papel}</Text>
          {erro && <Text accessibilityRole="alert" style={styles.erro}>{erro}</Text>}
        </View>

        <View style={styles.botoesFoto}>
          {!naWeb && (
            <Pressable accessibilityRole="button" onPress={tirarFoto}
              style={({ pressed }) => [styles.botaoFoto, styles.botaoFotoPrimario, pressed && styles.pressionado]}>
              <Camera size={16} color={cores.branco} />
              <Text style={styles.botaoFotoPrimarioTexto}>Tirar foto</Text>
            </Pressable>
          )}
          <Pressable accessibilityRole="button" onPress={escolherDaGaleria}
            style={({ pressed }) => [styles.botaoFoto, styles.botaoFotoSecundario, pressed && styles.pressionado]}>
            <Text style={styles.botaoFotoSecundarioTexto}>Escolher da galeria</Text>
          </Pressable>
        </View>

        <View style={[styles.cartao, sombra]}>
          <Opcao Icone={UserRound} titulo="Dados pessoais" aberto={dadosAbertos} onPress={() => setDadosAbertos((v) => !v)} />
          {dadosAbertos && (
            <View style={styles.dados}>
              <Text style={styles.secundario}>Nome</Text>
              <Text style={styles.opcaoTitulo}>{nome || '—'}</Text>
              <Text style={styles.secundario}>Tipo de conta</Text>
              <Text style={styles.opcaoTitulo}>{papel}</Text>
            </View>
          )}
          <View style={styles.divisor} />
          {!naWeb && (
            <>
              <Opcao Icone={Fingerprint} titulo="Login por biometria" descricao="Digital ou rosto neste aparelho"
                valor={!!preferencias?.loginBiometria} onAlternar={alternarBiometria} />
              <View style={styles.divisor} />
            </>
          )}
          <Opcao Icone={Bell} titulo="Lembretes de consulta" descricao="Notificação 1 hora antes da consulta"
            valor={!!preferencias?.lembretesConsulta} onAlternar={alternarLembretes} />
          <View style={styles.divisor} />
          <Opcao Icone={RefreshCw} titulo="Sincronizar agenda" descricao="Em segundo plano · a cada 6h"
            valor={!!preferencias?.sincronizarAgenda} onAlternar={(v) => atualizar({ sincronizarAgenda: v })} />
        </View>

        <Pressable accessibilityRole="button" onPress={sair}
          style={({ pressed }) => [styles.sair, pressed && styles.pressionado]}>
          <LogOut size={16} color={cores.vermelho} />
          <Text style={styles.sairTexto}>Sair da conta</Text>
        </Pressable>
      </ScrollView>
      <BarraNavegacao ativa="Perfil" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  flex: { flex: 1 },
  conteudo: { padding: 16, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' },
  titulo: { color: cores.roxo, fontWeight: '800', fontSize: 23 },
  identidade: { alignItems: 'center', gap: 4 },
  foto: { width: 92, height: 92, borderRadius: 46, borderWidth: 4, borderColor: cores.branco },
  fotoVazia: { backgroundColor: cores.roxo, alignItems: 'center', justifyContent: 'center' },
  iniciais: { color: cores.branco, fontSize: 32, fontWeight: '800' },
  selo: {
    position: 'absolute', right: -2, bottom: 2, width: 32, height: 32, borderRadius: 16,
    backgroundColor: cores.branco, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: cores.roxoClaro,
  },
  nome: { fontSize: 19, fontWeight: '800', color: cores.texto, marginTop: 6 },
  secundario: { fontSize: 13, color: cores.textoSecundario },
  erro: { color: cores.vermelho, fontSize: 13 },
  botoesFoto: { flexDirection: 'row', gap: 10 },
  botaoFoto: { flex: 1, flexDirection: 'row', gap: 8, minHeight: 46, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  botaoFotoPrimario: { backgroundColor: cores.roxo },
  botaoFotoPrimarioTexto: { color: cores.branco, fontWeight: '700', fontSize: 14 },
  botaoFotoSecundario: { backgroundColor: cores.branco, borderWidth: 1, borderColor: cores.borda },
  botaoFotoSecundarioTexto: { color: cores.roxo, fontWeight: '700', fontSize: 14 },
  cartao: { backgroundColor: cores.branco, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 4 },
  opcao: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58 },
  opcaoIcone: { width: 34, height: 34, borderRadius: 10, backgroundColor: cores.roxoClaro, alignItems: 'center', justifyContent: 'center' },
  opcaoTitulo: { fontSize: 14, fontWeight: '700', color: cores.texto },
  dados: { paddingLeft: 46, paddingBottom: 10, gap: 2 },
  divisor: { height: 1, backgroundColor: cores.borda },
  sair: {
    flexDirection: 'row', gap: 8, minHeight: 48, borderRadius: 13, alignItems: 'center', justifyContent: 'center',
    backgroundColor: cores.vermelhoClaro, borderWidth: 1, borderColor: '#F7C9D2',
  },
  sairTexto: { color: cores.vermelho, fontWeight: '700', fontSize: 14 },
  pressionado: { opacity: 0.6 },
});
