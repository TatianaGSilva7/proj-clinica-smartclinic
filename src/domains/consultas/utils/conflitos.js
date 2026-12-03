// Detecção de conflitos de agenda (Aula 10). Funções PURAS: mesma entrada,
// mesma saída, sem tela, rede ou disco. Por isso dá para medir e testar.
//
// Conflito = duas consultas ATIVAS do MESMO médico cujos horários se
// sobrepõem. Encostar não é sobrepor: 09:00-09:30 e 09:30-10:00 não conflitam.

import { estaCancelada } from './formatacao';

// As consultas não guardam duração: os horários do app são de 30 em 30 min.
export const DURACAO_PADRAO_MIN = 30;

// "Fazer menos trabalho" (Aula 10, Parte C): consulta cancelada não ocupa
// horário, então nem entra na comparação.
export const consultasAtivas = (consultas) => consultas.filter((c) => !estaCancelada(c));

function inicioEFim(consulta) {
  const inicio = new Date(consulta.dataHora).getTime();
  return { inicio, fim: inicio + (consulta.duracaoMinutos ?? DURACAO_PADRAO_MIN) * 60 * 1000 };
}

// A regra, sozinha. "<" e não "<=": é exatamente aqui que o bug de fronteira mora.
export function conflita(a, b) {
  if (String(a.medicoId) !== String(b.medicoId)) return false;
  const A = inicioEFim(a);
  const B = inicioEFim(b);
  return A.inicio < B.fim && B.inicio < A.fim;
}

// Identifica um par sem depender da ordem (a,b) ou (b,a): serve para conferir
// que as duas versões acharam os MESMOS conflitos.
export function chaveDoPar(a, b) {
  const [x, y] = [String(a.id), String(b.id)].sort();
  return `${x}|${y}`;
}

// ---------------------------------------------------------------------------
// VERSÃO INGÊNUA: todas contra todas. Com 2 mil consultas, ~2 milhões de
// comparações. É como qualquer um escreveria primeiro, e é o que trava.
// Dividida em "linhas" (a consulta i contra as seguintes) para poder ser
// fatiada pelo processamento.js sem mudar o resultado.
// ---------------------------------------------------------------------------
export function compararLinha(ativas, i) {
  const pares = [];
  for (let j = i + 1; j < ativas.length; j++) {
    if (conflita(ativas[i], ativas[j])) pares.push([ativas[i], ativas[j]]);
  }
  return { pares, comparacoes: ativas.length - i - 1 };
}

export function conflitosIngenuo(consultas) {
  const ativas = consultasAtivas(consultas);
  const pares = [];
  let comparacoes = 0;
  for (let i = 0; i < ativas.length; i++) {
    const linha = compararLinha(ativas, i);
    pares.push(...linha.pares);
    comparacoes += linha.comparacoes;
  }
  return { pares, comparacoes };
}

// ---------------------------------------------------------------------------
// VERSÃO OTIMIZADA: "dá para fazer o mesmo trabalho melhor?"
// Só consultas do mesmo médico podem conflitar, então agrupamos por médico.
// Ordenadas por início, cada consulta só precisa ser comparada com as
// SEGUINTES enquanto elas começarem antes de ela terminar: a primeira que
// começa depois encerra a busca. O custo despenca.
// ---------------------------------------------------------------------------
export function conflitosOtimizado(consultas) {
  const porMedico = new Map();
  for (const consulta of consultasAtivas(consultas)) {
    const chave = String(consulta.medicoId);
    if (!porMedico.has(chave)) porMedico.set(chave, []);
    porMedico.get(chave).push({ consulta, ...inicioEFim(consulta) });
  }

  const pares = [];
  let comparacoes = 0;
  for (const lista of porMedico.values()) {
    lista.sort((a, b) => a.inicio - b.inicio);
    for (let i = 0; i < lista.length; i++) {
      for (let j = i + 1; j < lista.length; j++) {
        comparacoes++;
        if (lista[j].inicio >= lista[i].fim) break; // ordenada: as próximas começam ainda mais tarde
        pares.push([lista[i].consulta, lista[j].consulta]);
      }
    }
  }
  return { pares, comparacoes };
}

// As duas versões encontraram exatamente os mesmos pares?
export function mesmosConflitos(paresA, paresB) {
  if (paresA.length !== paresB.length) return false;
  const chaves = new Set(paresA.map(([a, b]) => chaveDoPar(a, b)));
  return paresB.every(([a, b]) => chaves.has(chaveDoPar(a, b)));
}
