// Bebidas da base que têm nome de ingrediente, lugar ou palavra comum. No pedido, "sabor de maçã"
// fala do sabor, e não da bebida "Maçã Cocktail", então estes nomes não contam como citação.
// Escreva como o nome-bebida.js compara: minúsculas e sem acento.
export const NOMES_COMUNS = new Set([
  // Ingredientes
  'almond', 'brandy', 'calvados', 'pisco', 'grappa', 'gin', 'ginger', 'lemony', 'maca', 'mango', 'tonka',
  // Lugares e nacionalidades
  'alaska', 'bermuda', 'boston', 'brasil', 'french', 'irish', 'mexican', 'russian', 'toronto',
  // Clima, estilo e outras palavras
  'amado', 'black', 'bolero', 'bouquet', 'club', 'detox', 'eclipse', 'eden', 'fiesta', 'fix', 'gold', 'ideal',
  'mambo', 'opera', 'rumba', 'susto', 'tango', 'tropic', 'winter', 'yellow',
]);
