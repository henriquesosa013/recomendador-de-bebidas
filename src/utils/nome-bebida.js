// Acha bebidas citadas pelo nome: "quero uma caipirinha" → Caipirinha.
import { APELIDOS } from '../cadastro/apelidos.js';
import { NOMES_COMUNS } from '../cadastro/nomes-comuns.js';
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
  // Os apelidos vêm antes: em nomes iguais, "margarita" é a clássica, e não a versão sem açúcar.
  const nomes = [
    ...Object.entries(APELIDOS).map(([apelido, titulo]) => [apelido, bebidas.find((b) => b.titulo === titulo)]),
    ...bebidas
      .map((bebida) => [normalizar(tituloBase(bebida.titulo)), bebida])
      .filter(([nome]) => !NOMES_COMUNS.has(nome)),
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
