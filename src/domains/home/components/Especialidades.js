import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Brain, CirclePlus, Droplet, Heart } from 'lucide-react-native';
import { cores, fontes, sombras } from '../../../theme/tema';
import { MedicosListagem } from '../../medicos/components/MedicosListagem';

const ESPECIALIDADES = [
  { chave: 'cardio', rotulo: 'Cardiologia', valor: 'Cardiologista', Icone: Heart },
  { chave: 'neuro', rotulo: 'Neurologia', valor: 'Neurologista', Icone: Brain },
  { chave: 'gastro', rotulo: 'Gastro', valor: 'Gastroenterologista', Icone: Droplet },
  { chave: 'clinico', rotulo: 'Clínico geral', valor: 'Clínico Geral', Icone: CirclePlus },
];

const TODAS = 'todas';

const normalizar = (texto) =>
  (texto ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

export function Especialidades({ medicos }) {
  // null = lista fechada; TODAS = sem filtro; senão, o valor da especialidade.
  const [filtro, setFiltro] = useState(null);

  const medicosFiltrados = useMemo(() => {
    if (!filtro || filtro === TODAS) return medicos;
    const alvo = normalizar(filtro);
    return medicos.filter((medico) => normalizar(medico.especialidade) === alvo);
  }, [medicos, filtro]);

  return (
    <View style={styles.secao}>
      <View style={styles.cabecalho}>
        <Text style={styles.titulo} accessibilityRole="header">Especialidades</Text>
        <Pressable onPress={() => setFiltro(TODAS)} hitSlop={12} accessibilityRole="button">
          <Text style={styles.link}>Ver todas</Text>
        </Pressable>
      </View>

      <View style={styles.linha}>
        {ESPECIALIDADES.map(({ chave, rotulo, valor, Icone }) => (
          <Pressable
            key={chave}
            onPress={() => setFiltro(valor)}
            accessibilityRole="button"
            accessibilityLabel={rotulo}
            style={({ pressed }) => [styles.item, pressed && styles.pressionado]}
          >
            <View style={styles.icone}>
              <Icone size={22} color={cores.primaria} />
            </View>
            <Text style={styles.rotulo}>{rotulo}</Text>
          </Pressable>
        ))}
      </View>

      <MedicosListagem
        visivel={filtro !== null}
        onFechar={() => setFiltro(null)}
        medicos={medicosFiltrados}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  secao: { gap: 12 },
  cabecalho: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  titulo: { fontFamily: fontes.bold, fontSize: 17, color: cores.texto },
  link: { fontFamily: fontes.semibold, fontSize: 13, color: cores.link },
  linha: { flexDirection: 'row', alignItems: 'flex-start' },
  item: { flex: 1, alignItems: 'center', gap: 8 },
  icone: {
    width: 52,
    height: 52,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cores.branco,
    boxShadow: sombras.suave,
  },
  rotulo: {
    fontFamily: fontes.media,
    fontSize: 12,
    textAlign: 'center',
    color: cores.textoSuave,
  },
  pressionado: { opacity: 0.7 },
});
