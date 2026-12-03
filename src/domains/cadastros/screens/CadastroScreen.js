import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import { cores, sombra } from '../../../theme/cores';
import { buscarMedicos } from '../../medicos/services/medicosService';
import { useCadastro } from '../hooks/useCadastro';
import { RECURSOS } from '../recursos';

// Uma tela para todos os cadastros da recepção (pacientes, especialidades,
// horários): o formulário e a lista se montam a partir de RECURSOS[recurso].

function Opcoes({ opcoes, valor, onEscolher, desabilitado }) {
  return (
    <View style={styles.opcoes}>
      {opcoes.map(({ valor: v, rotulo }) => (
        <Pressable
          key={v}
          accessibilityRole="button"
          accessibilityState={{ selected: valor === v }}
          disabled={desabilitado}
          onPress={() => onEscolher(v)}
          style={[styles.chip, valor === v && styles.chipAtivo]}
        >
          <Text style={[styles.chipTexto, valor === v && styles.chipTextoAtivo]}>{rotulo}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function CadastroScreen({ navigation, route }) {
  const recurso = RECURSOS[route.params?.recurso] ?? RECURSOS.pacientes;
  const {
    itens, carregando, erro, formulario, setFormulario, editandoId, salvando, mensagem,
    carregar, salvar, editar, cancelarEdicao, pedirExclusao,
  } = useCadastro(recurso);

  // Campos do tipo "medico" escolhem entre os médicos cadastrados (não um id digitado).
  const precisaMedicos = recurso.campos.some((c) => c.tipo === 'medico');
  const [medicos, setMedicos] = useState([]);
  useEffect(() => {
    if (precisaMedicos) buscarMedicos().then(setMedicos).catch(() => setMedicos([]));
  }, [precisaMedicos]);
  const nomeMedico = (id) => medicos.find((m) => String(m.id) === String(id))?.nome ?? `Médico ${id}`;

  const alterar = (chave, valor) => setFormulario((atual) => ({ ...atual, [chave]: valor }));

  return (
    <SafeAreaView style={styles.tela} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.cabecalho}>
        <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={navigation.goBack} hitSlop={10}>
          <ChevronLeft size={24} color={cores.roxo} />
        </Pressable>
        <Text accessibilityRole="header" style={styles.titulo}>{recurso.titulo}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.conteudo} keyboardShouldPersistTaps="handled">
        <View style={[styles.cartao, sombra]}>
          <Text style={styles.subtitulo}>
            {editandoId === null ? `Novo cadastro de ${recurso.singular}` : `Editando ${recurso.singular}`}
          </Text>

          {recurso.campos.map((campo) => (
            <View key={campo.chave} style={styles.campo}>
              <Text style={styles.rotulo}>{campo.rotulo}{campo.obrigatorio ? ' *' : ''}</Text>
              {campo.tipo === 'opcoes' && (
                <Opcoes
                  opcoes={campo.opcoes.map((o) => ({ valor: o, rotulo: o }))}
                  valor={formulario[campo.chave]}
                  onEscolher={(v) => alterar(campo.chave, v)}
                  desabilitado={salvando}
                />
              )}
              {campo.tipo === 'medico' && (
                medicos.length
                  ? <Opcoes
                      opcoes={medicos.map((m) => ({ valor: String(m.id), rotulo: m.nome }))}
                      valor={String(formulario[campo.chave] ?? '')}
                      onEscolher={(v) => alterar(campo.chave, v)}
                      desabilitado={salvando}
                    />
                  : <Text style={styles.secundario}>Carregando médicos...</Text>
              )}
              {!campo.tipo && (
                <TextInput
                  style={styles.input}
                  accessibilityLabel={campo.rotulo}
                  placeholder={campo.placeholder}
                  placeholderTextColor={cores.textoSecundario}
                  keyboardType={campo.teclado ?? 'default'}
                  autoCapitalize={campo.teclado === 'email-address' ? 'none' : 'sentences'}
                  editable={!salvando}
                  value={String(formulario[campo.chave] ?? '')}
                  onChangeText={(t) => alterar(campo.chave, t)}
                />
              )}
            </View>
          ))}

          <View style={styles.linha}>
            <Pressable
              accessibilityRole="button"
              disabled={salvando}
              onPress={salvar}
              style={({ pressed }) => [styles.botao, styles.flex, (pressed || salvando) && styles.pressionado]}
            >
              {salvando ? <ActivityIndicator color={cores.branco} /> : <Text style={styles.botaoTexto}>Salvar</Text>}
            </Pressable>
            {editandoId !== null && (
              <Pressable
                accessibilityRole="button"
                onPress={cancelarEdicao}
                style={({ pressed }) => [styles.botao, styles.botaoSecundario, pressed && styles.pressionado]}
              >
                <Text style={styles.botaoSecundarioTexto}>Cancelar</Text>
              </Pressable>
            )}
          </View>
          {mensagem && <Text accessibilityLiveRegion="polite" style={styles.sucesso}>{mensagem}</Text>}
        </View>

        <Text style={styles.subtitulo}>Cadastrados · {itens.length}</Text>
        {carregando && <ActivityIndicator color={cores.roxo} />}
        {erro && (
          <View style={styles.aviso}>
            <Text accessibilityRole="alert" style={styles.erro}>{erro}</Text>
            <Pressable accessibilityRole="button" onPress={carregar}><Text style={styles.link}>Tentar novamente</Text></Pressable>
          </View>
        )}
        {!carregando && !erro && !itens.length && <Text style={styles.secundario}>Nenhum cadastro ainda.</Text>}
        {itens.map((item) => {
          const nome = item.nome ?? nomeMedico(item.medicoId);
          const resumo = recurso.resumo(item, { nomeMedico });
          return (
            <View key={item.id} style={[styles.cartao, sombra, editandoId === item.id && styles.cartaoAtivo]}>
              <Text style={styles.nome}>{recurso === RECURSOS.horarios ? item.diaSemana : nome}</Text>
              {!!resumo && <Text style={styles.secundario}>{resumo}</Text>}
              <View style={styles.linha}>
                <Pressable accessibilityRole="button" accessibilityLabel={`Editar ${nome}`} onPress={() => editar(item)}>
                  <Text style={styles.link}>Editar</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`Excluir ${nome}`} onPress={() => pedirExclusao(item, nome)}>
                  <Text style={[styles.link, styles.excluir]}>Excluir</Text>
                </Pressable>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  flex: { flex: 1 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cabecalho: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14, width: '100%', maxWidth: 560, alignSelf: 'center',
  },
  titulo: { color: cores.roxo, fontWeight: '800', fontSize: 23 },
  conteudo: { padding: 16, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
  cartao: { backgroundColor: cores.branco, borderRadius: 16, padding: 14, gap: 10 },
  cartaoAtivo: { borderWidth: 2, borderColor: cores.roxo },
  subtitulo: { fontSize: 15, fontWeight: '700', color: cores.texto },
  campo: { gap: 6 },
  rotulo: { fontSize: 13, fontWeight: '600', color: cores.textoSecundario },
  input: {
    minHeight: 44, borderWidth: 1, borderColor: cores.borda, borderRadius: 12,
    paddingHorizontal: 12, fontSize: 15, color: cores.texto, backgroundColor: cores.branco,
  },
  opcoes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, minHeight: 36, justifyContent: 'center', borderRadius: 18, backgroundColor: cores.roxoClaro },
  chipAtivo: { backgroundColor: cores.roxo },
  chipTexto: { fontSize: 13, color: cores.roxo, fontWeight: '600' },
  chipTextoAtivo: { color: cores.branco },
  botao: { minHeight: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: cores.roxo, paddingHorizontal: 18 },
  botaoTexto: { color: cores.branco, fontWeight: '700', fontSize: 15 },
  botaoSecundario: { backgroundColor: cores.roxoClaro },
  botaoSecundarioTexto: { color: cores.roxo, fontWeight: '700', fontSize: 15 },
  pressionado: { opacity: 0.6 },
  sucesso: { color: cores.verde, fontWeight: '600' },
  nome: { fontSize: 15, fontWeight: '700', color: cores.texto },
  secundario: { fontSize: 13, color: cores.textoSecundario },
  aviso: { gap: 6, alignItems: 'center', padding: 12 },
  erro: { color: cores.vermelho, fontSize: 14, textAlign: 'center' },
  link: { color: cores.roxo, fontWeight: '700', fontSize: 14, paddingVertical: 6 },
  excluir: { color: cores.vermelho },
});
