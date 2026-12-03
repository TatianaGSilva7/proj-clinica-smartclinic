import * as SecureStore from 'expo-secure-store';
import { geocodificar } from '../../../api/geocoding';

// Endereço da clínica. Ainda não existe na API, então fica aqui até existir.
export const CLINICA = {
    nome: 'Smart Clinic - Unidade Centro',
    unidade: 'Unidade Centro',
    logradouro: 'Rua Cândido Padim',
    numero: '25',
    bairro: 'Vila Prado',
    cidade: 'São Carlos',
    uf: 'SP',
};

export const ENDERECO_CLINICA =
    `${CLINICA.logradouro}, ${CLINICA.numero} - ${CLINICA.bairro}, ${CLINICA.cidade}/${CLINICA.uf}`;

// Link universal do Google Maps: abre o app de mapas se instalado, senão o navegador.
// Com coordenadas, o pino cai no ponto geocodificado; sem elas (geocoding falhou),
// buscamos pelo endereço em texto, e o usuário consegue chegar à clínica mesmo assim.
export function urlMapaClinica(localizacao) {
    const busca = localizacao
        ? `${localizacao.latitude},${localizacao.longitude}`
        : ENDERECO_CLINICA;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(busca)}`;
}

// Rota até a clínica: sem origin, o app de mapas usa a posição atual do aparelho.
export function urlRotaClinica(localizacao) {
    const destino = localizacao
        ? `${localizacao.latitude},${localizacao.longitude}`
        : ENDERECO_CLINICA;
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destino)}`;
}

// Mapa público do OpenStreetMap para embutir no app (WebView/iframe), centrado na
// clínica e com o marcador no ponto. "delta" é a margem em graus (~550 m).
export function urlMapaEmbutido({ latitude, longitude }, delta = 0.005) {
    const bbox = [longitude - delta, latitude - delta, longitude + delta, latitude + delta].join(',');
    return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}`
        + `&layer=mapnik&marker=${latitude},${longitude}`;
}

// Distância em linha reta (fórmula de Haversine), em km.
export function distanciaKm(origem, destino) {
    const rad = (graus) => (graus * Math.PI) / 180;
    const dLat = rad(destino.latitude - origem.latitude);
    const dLon = rad(destino.longitude - origem.longitude);
    const a = Math.sin(dLat / 2) ** 2
        + Math.cos(rad(origem.latitude)) * Math.cos(rad(destino.latitude)) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Estimativa simples de carro em área urbana: as ruas somam ~30% à linha reta
// e a velocidade média fica perto de 25 km/h. Não substitui o app de mapas.
export function estimarTrajeto(km) {
    const kmRuas = km * 1.3;
    return { km: kmRuas, minutos: Math.max(1, Math.round((kmRuas / 25) * 60)) };
}

const CHAVE_CACHE = 'clinica.localizacao';

// O endereço da clínica não muda: geocodificar uma vez e reaproveitar
// economiza cota do Nominatim e deixa a tela instantânea nas próximas aberturas.
// Guardamos o endereço junto: se ele mudar aqui no código, o cache antigo é ignorado.
async function lerCache() {
    try {
        const salvo = JSON.parse(await SecureStore.getItemAsync(CHAVE_CACHE));
        return salvo?.endereco === ENDERECO_CLINICA ? salvo : null;
    } catch (erro) {
        return null; // cache é otimização: se falhar, só buscamos de novo
    }
}

export async function obterLocalizacaoClinica() {
    const emCache = await lerCache();
    if (emCache) return emCache;

    const { latitude, longitude } = await geocodificar(CLINICA);
    const localizacao = { endereco: ENDERECO_CLINICA, latitude, longitude };

    try {
        await SecureStore.setItemAsync(CHAVE_CACHE, JSON.stringify(localizacao));
    } catch (erro) {
        // Não conseguir salvar o cache não impede de mostrar a localização.
    }
    return localizacao;
}
