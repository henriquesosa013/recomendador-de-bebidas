// Acha bebidas citadas pelo nome: "quero uma caipirinha" → Caipirinha.
import { APELIDOS } from '../cadastro/apelidos.js';
import { tituloBase } from './selecao.js';

// "Gin & Tonic" e "gin tonic" ficam iguais: sem acento, pontuação nem maiúsculas.
function normalizar(texto) {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}|['’]/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function encontrarPeloNome(pedido, bebidas) {
  const nomes = [
    ...bebidas.map((bebida) => [normalizar(tituloBase(bebida.titulo)), bebida]),
    ...Object.entries(APELIDOS).map(([apelido, titulo]) => [apelido, bebidas.find((b) => b.titulo === titulo)]),
  ];
  // Do maior para o menor: "royal mojito" vence "mojito".
  nomes.sort(([a], [b]) => b.length - a.length);

  let texto = normalizar(pedido);
  const citadas = new Set();
  for (const [nome, bebida] of nomes) {
    const padrao = new RegExp(`\\b${nome}s?\\b`);
    if (!bebida || !nome || !padrao.test(texto)) continue;
    citadas.add(bebida);
    texto = texto.replace(padrao, '|'); // o trecho usado não conta de novo
  }
  return [...citadas];
}
