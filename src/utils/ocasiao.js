// Diz em que momento a bebida combina, a partir do perfil já calculado.
export function calcularOcasiao({ sensacoes, forca }) {
  const refrescante = sensacoes.includes('refrescante');
  if (sensacoes.includes('quente')) return 'noite fria';
  if (refrescante && forca === 'fraco') return 'praia, dia de calor';
  if (!refrescante && forca === 'forte') return 'beber devagar, à noite';
  return null; // nem toda bebida tem um momento claro
}
