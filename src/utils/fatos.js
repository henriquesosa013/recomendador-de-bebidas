// Fatos que dá para tirar da receita com regras simples. A LLM erra nisso com
// frequência, então o código decide e ela cuida só do que é subjetivo.
const COM_GAS =
  /\b(soda|tonic|champagne|prosecco|cava|sparkling|ginger (beer|ale)|cola|lemonade|lager|beer|ale|cider)\b/i;
const QUENTE = /\b(hot|boiling|warm|steaming)\b/i;
const NOME_ENGANOSO = /hot pepper|hot sauce|hot glass/gi; // pimenta ou aviso de cuidado, não temperatura
// Algumas receitas da base têm o preparo em português.
const GELADA = /\b(ice|iced|chilled|frozen|freezer|gelo|gelad[oa])\b/i;

export function ingredienteTemGas(nome) {
  return COM_GAS.test(nome);
}

export function temGas(bebida) {
  return bebida.ingredientes.some((ingrediente) => ingredienteTemGas(ingrediente.nome));
}

export function serveQuente(bebida) {
  // Café quente batido com gelo (Espresso Martini) é servido gelado.
  if (GELADA.test(bebida.preparo)) return false;
  const nomes = bebida.ingredientes.map((i) => i.nome).join(' | ');
  return QUENTE.test(`${nomes} | ${bebida.preparo}`.replace(NOME_ENGANOSO, ''));
}
