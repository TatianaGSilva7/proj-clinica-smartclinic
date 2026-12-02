import React, { useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Especialidades } from "../components/Especialidades";
import { AcoesRapias } from "../components/AcoesRapidas";
import { ProximaConsulta } from "../components/ProximaConsulta";
import { ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useConsultas } from "../../consultas/hooks/useConsultas";
import { UnidadesProximas } from "../../clinica/components/UnidadesProximas";
import { BarraNavegacao } from "../../../components/BarraNavegacao";


export function Home({ navigation }) {

    const { proxima } = useConsultas()
    const [verUnidades, setVerUnidades] = useState(false);

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }} edges={["top", "left", "right"]}>
            <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ paddingBottom: 24 }}
                showsVerticalScrollIndicator={false}
            >
                <ProximaConsulta
                    onDetalhes={() => navigation.navigate('Consulta', proxima ? { consultaId: proxima.id } : undefined)}
                    onReagendar={() => navigation.navigate('MinhasConsultas')}
                />
                <AcoesRapias onUnits={() => setVerUnidades(true)} />
                <Especialidades onSelecionar={(especialidade) => navigation.navigate('Agendamento', { especialidade })} />
            </ScrollView>
            <BarraNavegacao ativa="Home" />
            <UnidadesProximas visivel={verUnidades} onFechar={() => setVerUnidades(false)} />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 20,
        paddingVertical: 20,
        mar: 50,
        backgroundColor: "#FFFFFF"
    },
});
