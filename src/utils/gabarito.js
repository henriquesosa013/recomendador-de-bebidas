// Compara o resultado da busca com a lista de bebidas certas de um pedido.

// Título errado contaria como erro da busca, então é melhor parar e avisar.
export function encontrarTitulosErrados(gabarito, bebidas) {
  const titulos = new Set(bebidas.map(({ titulo }) => titulo));
  return gabarito.flatMap(({ certas }) => certas).filter((titulo) => !titulos.has(titulo));
}

// Se só 2 bebidas são certas, o máximo é 2.
export function contarAcertos(encontradas, certas, topo) {
  return {
    acertos: encontradas.slice(0, topo).filter((titulo) => certas.includes(titulo)).length,
    maximo: Math.min(topo, certas.length),
  };
}
