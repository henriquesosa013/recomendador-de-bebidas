// Similaridade de cosseno: compara a direção de dois vetores.
// Perto de 1 = significados parecidos; perto de 0 = sem relação.
export function similaridadeCosseno(a, b) {
  if (a.length !== b.length) throw new Error(`Vetores de tamanhos diferentes: ${a.length} e ${b.length}`);
  let produto = 0;
  let normaA = 0;
  let normaB = 0;
  for (let i = 0; i < a.length; i++) {
    produto += a[i] * b[i];
    normaA += a[i] ** 2;
    normaB += b[i] ** 2;
  }
  if (normaA === 0 || normaB === 0) return 0;
  return produto / Math.sqrt(normaA * normaB);
}
