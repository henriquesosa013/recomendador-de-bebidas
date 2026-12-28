// Textos que viram vetor. A busca usa os dois e tira a média.
export const VERSOES = {
  // Só campos calculados pelo código.
  perfil: ({ docura, forca, sensacoes, ingredientesPt, ocasiao }) =>
    `Bebida ${docura}, com teor alcoólico ${forca}. Sensações: ${sensacoes.join(', ')}. ` +
    `Ingredientes: ${ingredientesPt.join(', ')}.${ocasiao ? ` Ocasião: ${ocasiao}.` : ''}`,
  // Só o texto escrito pela LLM.
  descricao: ({ descricao }) => descricao,
};
