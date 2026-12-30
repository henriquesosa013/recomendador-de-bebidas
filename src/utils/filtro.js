// Transforma as exigências do pedido em filtro do Qdrant: quem não cumpre nem chega na busca.
// Doçura, temperatura e sensações são gostos: contam só na nota.
// Os campos "contem" e "doses" são salvos pelo salvar-no-qdrant.js.
export function montarFiltro({ forca, leva, naoLeva }, { semForca = false, semLeva = false } = {}) {
  const algumDe = (key, valores) => ({ key, match: { any: [...new Set(valores)] } });
  const must = [];
  if (forca && !semForca) must.push(algumDe('forca', forca));
  // Quem cita dois destilados aceita qualquer um: "com gin ou vodka".
  if (leva.length > 0 && !semLeva) must.push(algumDe('doses', leva));
  // Não há opção para tirar a recusa: quem pede "sem gin" pode ter um motivo sério.
  const must_not = naoLeva.length > 0 ? [algumDe('contem', naoLeva)] : [];

  if (must.length + must_not.length === 0) return undefined;
  return { must, must_not };
}
