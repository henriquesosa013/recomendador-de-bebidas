// Descobre no pedido o que dá para conferir por regra: doçura, força, temperatura, sensações.
import { CONCEITOS, NEGACOES } from '../cadastro/expressoes.js';

// Palavras que não mudam o sentido: "não gosto de café" e "não gosto café" viram a mesma coisa.
const IGNORADAS = new Set(
  'a o as os um uma algo alguma coisa que seja ser de do da com pra para drink bebida'.split(' '),
);
const MAX_PALAVRAS = 3;

// "Geladinhas" e "geladinho" viram a mesma raiz: sem acento, plural nem gênero.
function simplificar(palavra) {
  return palavra.replace(/s$/, '').replace(/[ao]$/, '');
}

function separarPalavras(texto) {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[,.;!?]/g, ' | ') // a pontuação separa: em "sem gás, doce" o "sem" não nega "doce"
    .split(/\s+/)
    .filter((palavra) => palavra && !IGNORADAS.has(palavra))
    .map(simplificar);
}

const chaveDe = (texto) => separarPalavras(texto).join(' ');

function montarDicionario() {
  const dicionario = new Map();
  // Primeiro as negadas, depois as normais: "pouco álcool" cadastrado à mão tem prioridade.
  for (const { termos, nao } of CONCEITOS) {
    if (!nao) continue;
    for (const termo of termos) {
      for (const negacao of NEGACOES) dicionario.set(chaveDe(`${negacao} ${termo}`), nao);
    }
  }
  for (const { termos, sim } of CONCEITOS) {
    for (const termo of termos) dicionario.set(chaveDe(termo), sim);
  }
  return dicionario;
}

const DICIONARIO = montarDicionario();

export function interpretarPedido(pedido) {
  const palavras = separarPalavras(pedido);
  const preferencias = { docura: null, forca: null, quente: null, quer: [], evita: [], semAlcool: false };
  const expressoes = [];

  let i = 0;
  while (i < palavras.length) {
    // Da maior para a menor: "nada muito doce" vence "muito doce", que vence "doce".
    let tamanho = Math.min(MAX_PALAVRAS, palavras.length - i);
    while (tamanho > 0 && !DICIONARIO.has(palavras.slice(i, i + tamanho).join(' '))) tamanho--;
    if (tamanho === 0) {
      i++;
      continue;
    }

    const expressao = palavras.slice(i, i + tamanho).join(' ');
    const { quer = [], evita = [], ...valores } = DICIONARIO.get(expressao);
    Object.assign(preferencias, valores);
    preferencias.quer.push(...quer);
    preferencias.evita.push(...evita);
    expressoes.push(expressao);
    i += tamanho; // as palavras usadas não contam de novo
  }

  return { ...preferencias, expressoes };
}
