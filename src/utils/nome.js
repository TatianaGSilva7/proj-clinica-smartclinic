const partes = (nome) =>
  (nome ?? '')
    .trim()
    .split(/\s+/)
    .filter((parte) => parte && !/^dra?\.?$/i.test(parte)); // ignora "Dr." e "Dra."

// "Dr. João de Oliveira" -> "João"
export function primeiroNome(nome) {
  return partes(nome)[0] ?? '';
}

// "Dr. Rafael A. Costa" -> "RC"
export function iniciais(nome) {
  const lista = partes(nome);
  if (lista.length === 0) return '';
  const ultima = lista.length > 1 ? lista[lista.length - 1][0] : '';
  return (lista[0][0] + ultima).toUpperCase();
}
