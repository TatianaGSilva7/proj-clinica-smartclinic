// gerar-consultas.js - massa de dados para a verificação de conflitos (Aula 10)
//
// Cria mockup/db-volume.json: uma cópia do mockup/db.json com ~2 mil consultas
// a mais, para a verificação rodar sobre um volume real de dados. O db.json do
// dia a dia NÃO é alterado.
//
// Rode com:  npm run mock-api:volume   (gera e já sobe o json-server na 3000)
//      ou:  node servidor/gerar-consultas.js [quantidade]
//
// As consultas geradas:
// - pertencem ao paciente fictício "carga": não aparecem para nenhum usuário real;
// - ocupam horários de 30 em 30 min, das 08:00 às 15:30, a partir de amanhã;
// - têm conflitos PLANTADOS de propósito (uma consulta extra 15 min depois de
//   outra do mesmo médico) e algumas canceladas por cima de horários ocupados,
//   que NÃO podem contar como conflito.
// A geração é determinística: o mesmo número gera sempre a mesma estrutura.

const fs = require('fs');
const path = require('path');

const QUANTIDADE = Number(process.argv[2]) || 2000;
const SLOTS_POR_DIA = 16; // 08:00 ... 15:30
const A_CADA_CONFLITO = 97; // a cada 97 consultas, planta um conflito
const A_CADA_CANCELADA = 131; // a cada 131, uma cancelada sobreposta (não conta)

const raiz = path.join(__dirname, '..', 'mockup');
const db = JSON.parse(fs.readFileSync(path.join(raiz, 'db.json'), 'utf8'));
const medicos = db.medicos.map((m) => m.id);

const doisDigitos = (n) => String(n).padStart(2, '0');
function dataHora(dia, minutosDoDia) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 1 + dia);
  return `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`
    + `T${doisDigitos(Math.floor(minutosDoDia / 60))}:${doisDigitos(minutosDoDia % 60)}:00`;
}

const geradas = [];
let plantados = 0;
let canceladasSobrepostas = 0;
const nova = (medicoId, quando, status = 'Confirmada') => {
  geradas.push({
    id: `carga-${geradas.length + 1}`,
    usuarioId: 'carga',
    medicoId,
    dataHora: quando,
    status,
    lembreteUmaHora: false,
  });
};

for (let k = 0; geradas.length < QUANTIDADE; k++) {
  const medicoId = medicos[k % medicos.length];
  const posicao = Math.floor(k / medicos.length); // posição na agenda deste médico
  const dia = Math.floor(posicao / SLOTS_POR_DIA);
  const minutos = 8 * 60 + (posicao % SLOTS_POR_DIA) * 30;
  nova(medicoId, dataHora(dia, minutos));

  if (k % A_CADA_CONFLITO === 0 && geradas.length < QUANTIDADE) {
    nova(medicoId, dataHora(dia, minutos + 15)); // conflito plantado
    plantados++;
  }
  if (k % A_CADA_CANCELADA === 0 && geradas.length < QUANTIDADE) {
    nova(medicoId, dataHora(dia, minutos), 'Cancelada'); // não pode contar
    canceladasSobrepostas++;
  }
}

const destino = path.join(raiz, 'db-volume.json');
fs.writeFileSync(destino, JSON.stringify({ ...db, consultas: [...db.consultas, ...geradas] }, null, 2));
console.log(`db-volume.json gerado: ${db.consultas.length + geradas.length} consultas `
  + `(${geradas.length} geradas, ${plantados} conflitos plantados, `
  + `${canceladasSobrepostas} canceladas sobrepostas).`);
