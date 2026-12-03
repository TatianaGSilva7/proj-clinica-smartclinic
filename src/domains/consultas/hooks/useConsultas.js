

import { useState, useEffect, useMemo, useCallback } from "react";
import { SessaoExpirada } from "../../../api/http";
import { mensagemAmigavel } from "../../../api/erros";
import { buscarConsultas as buscarConsultasApi  } from "../services/consultasService";
import { idUsuarioLogado, proximaDoUsuario } from "../utils/consultasDoUsuario";

export function useConsultas() {
    const [consultas, setConsultas] = useState([]);
    const [usuarioId, setUsuarioId] = useState(null);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState(null);

    const buscarConsultas = useCallback(async () => {
        setCarregando(true);
        setErro(null);
        try {
            const [dados, id] = await Promise.all([buscarConsultasApi(), idUsuarioLogado()]);
            setConsultas(dados);
            setUsuarioId(id);
        } catch (e) {
            if (e instanceof SessaoExpirada) return;
            setErro(mensagemAmigavel(e, "Não foi possível carregar suas consultas."));
        } finally {
            setCarregando(false);
        }
    }, []);

    useEffect(() => {
        buscarConsultas();
    }, [buscarConsultas]);

    const { proxima, recentes } = useMemo(() => {
        const agora = new Date();
        const ordenadas = [...consultas].sort(
            (a, b) => new Date(a.dataHora) - new Date(b.dataHora)
        );

        const passadas = ordenadas.filter((c) => new Date(c.dataHora) < agora);

        return {
            // Só a do paciente logado e ativa (mesma regra do SinaisVitais e da ConsultaScreen).
            proxima: proximaDoUsuario(consultas, usuarioId),
            recentes: passadas.reverse(),
        };
    }, [consultas, usuarioId]);

    return { consultas, proxima, recentes, carregando, erro, buscarConsultas };
}