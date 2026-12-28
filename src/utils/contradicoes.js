// Confere se o texto da LLM contradiz o que o código já sabe: o que a bebida cumpre do pedido.
// Até 3 palavras entre a negação e a sensação, sem passar por "e" nem por vírgula.
const NEGACAO = String.raw`\b(?:não(?! só| apenas)|nem|pouco|nada|sem|falta)\s+(?:(?!e\s)[^\s,.;]+\s+){0,3}?`;

// "Cremosa" e "cremoso" têm a mesma raiz. Sem o "teor", "teor alcoólico médio" também é achado.
const raizDe = (nome) => nome.replace(/^teor /, '').replace(/[ao]$/, '');

export function conferirContradicoes(motivo, { cumpre, falta, ingredientesPt }) {
  // Tira os ingredientes: "vermute doce" não diz que a bebida é doce.
  let texto = motivo.toLowerCase();
  for (const ingrediente of ingredientesPt) texto = texto.replaceAll(ingrediente, '');

  for (const nome of cumpre) {
    if (new RegExp(NEGACAO + raizDe(nome)).test(texto)) throw new Error(`negou "${nome}", que a bebida cumpre`);
  }
  if (falta.length === 0 && /\bnão (?:combina|cumpre|atende|é ideal)/.test(texto)) {
    throw new Error('disse que não combina uma bebida que cumpre tudo');
  }
  for (const nome of falta) {
    // Sem as partes negadas, a sensação que falta não pode aparecer.
    const afirmado = texto.replace(new RegExp(NEGACAO + raizDe(nome), 'g'), '');
    if (new RegExp(`\\b${raizDe(nome)}`).test(afirmado)) throw new Error(`afirmou "${nome}", que a bebida não cumpre`);
  }
}
