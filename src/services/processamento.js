// Processamento pesado sem travar a interface (Aula 10).
//
// O JavaScript do app roda numa thread só: a mesma que responde aos toques e
// calcula as animações feitas em JS. Um laço pesado de uma vez monopoliza essa
// thread e a tela congela. async/await NÃO resolve: await organiza espera,
// não distribui trabalho.
//
// A técnica: dividir o trabalho em FATIAS e, entre uma fatia e outra, ceder a
// vez ao event loop, que aproveita para repintar a tela e processar toques.
// Não fica mais rápido (às vezes até um pouco mais lento); fica UTILIZÁVEL.

// Cede a vez com setTimeout, e NÃO com Promise.resolve(): a promessa resolvida
// é uma microtarefa e roda ANTES de a tela repintar, então a barra de
// progresso continuaria parada. O setTimeout vai para o fim da fila.
export function cederAVez() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

export class ProcessamentoCancelado extends Error {
  constructor() {
    super('Processamento cancelado');
    this.name = 'ProcessamentoCancelado';
  }
}

// Roda processarItem(0..total-1) em fatias de `tamanhoFatia` itens.
// - aoProgredir(feitos, total): chamado depois de cada fatia.
// - sinal: AbortSignal (de um AbortController); abortado, o laço para na
//   próxima fatia e lança ProcessamentoCancelado. Sem isso, sair da tela
//   deixaria o cálculo rodando à toa, gastando bateria.
export async function processarEmFatias(total, processarItem, { tamanhoFatia, aoProgredir, sinal } = {}) {
  const fatias = Math.ceil(total / tamanhoFatia);
  for (let f = 0; f < fatias; f++) {
    if (sinal?.aborted) {
      console.log(`[processamento] cancelado na fatia ${f + 1} de ${fatias}`);
      throw new ProcessamentoCancelado();
    }
    const fim = Math.min(total, (f + 1) * tamanhoFatia);
    for (let i = f * tamanhoFatia; i < fim; i++) processarItem(i);
    aoProgredir?.(fim, total);
    // A linha mais importante do arquivo: devolve a thread para a interface.
    await cederAVez();
  }
}
