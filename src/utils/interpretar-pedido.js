// Descobre no pedido o que dá para conferir por regra: doçura, força, temperatura, sensações e destilado.
import { CONCEITOS, NEGACOES, NEGACOES_DE_QUANTIDADE, NEGACOES_TOTAIS } from '../cadastro/expressoes.js';

// Palavras que não mudam o sentido: "não gosto de café" e "não gosto café" viram a mesma coisa.
// "Pingo" e "rumo" estão aqui porque, sem o "o", ficariam iguais a "pinga" e "rum".
const IGNORADAS = new Set(
  'a o as os ao aos um uma algo alguma coisa que seja ser de do da com pra para drink bebida pingo rumo'.split(' '),
);

// Ligam os itens de uma lista: "sem gin, vodka ou rum".
const LIGACOES = new Set([',', 'e', 'ou']);
// Depois de uma ligação, estas começam outro pedido: em "sem gin e com vodka", a vodka não é recusada.
const RECOMECOS = new Set(['com', 'algo', 'um', 'uma', 'drink', 'bebida']);

// "Geladinhas" e "geladinho" viram a mesma raiz: sem acento, plural nem gênero.
function simplificar(palavra) {
  return palavra.replace(/s$/, '').replace(/[ao]$/, '');
}

function separarPalavras(texto) {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/,/g, ' , ') // a pontuação separa: em "sem gás, doce" o "sem" não nega "doce"
    .replace(/[.;!?]/g, ' | ')
    .split(/\s+/)
    .filter((palavra, i, todas) =>
      palavra && (!IGNORADAS.has(palavra) || (RECOMECOS.has(palavra) && LIGACOES.has(todas[i - 1]))))
    .map(simplificar);
}

const chaveDe = (texto) => separarPalavras(texto).join(' ');

function montarDicionario() {
  const dicionario = new Map();
  // Primeiro as negadas, depois as normais: "pouco álcool" cadastrado à mão tem prioridade.
  for (const { termos, nao, zero = nao, menos = nao } of CONCEITOS) {
    if (!nao) continue;
    for (const termo of termos) {
      for (const negacao of NEGACOES) dicionario.set(chaveDe(`${negacao} ${termo}`), nao);
      for (const negacao of NEGACOES_DE_QUANTIDADE) dicionario.set(chaveDe(`${negacao} ${termo}`), menos);
      for (const negacao of NEGACOES_TOTAIS) dicionario.set(chaveDe(`${negacao} ${termo}`), zero);
    }
  }
  for (const { termos, sim } of CONCEITOS) {
    for (const termo of termos) dicionario.set(chaveDe(termo), sim);
  }
  return dicionario;
}

const DICIONARIO = montarDicionario();
const MAX_PALAVRAS = Math.max(...[...DICIONARIO.keys()].map((chave) => chave.split(' ').length));

// A recusa vale para a lista toda: em "sem gin, vodka ou rum", devolve o tamanho de ", vodka ou rum"
// e os destilados dela.
function continuarRecusa(palavras, inicio) {
  const recusados = [];
  let fim = inicio;
  let i = inicio;
  while (LIGACOES.has(palavras[i])) {
    while (LIGACOES.has(palavras[i])) i++;
    const { leva } = DICIONARIO.get(palavras[i]) ?? {};
    if (!leva) break;
    recusados.push(...leva);
    i++;
    fim = i;
  }
  return { recusados, tamanho: fim - inicio };
}

// "Não muito forte nem muito fraco" pede o que serve para os dois. Se nada serve, vale a última.
function juntarForcas(anterior, nova) {
  const emComum = nova.filter((forca) => anterior?.includes(forca));
  return emComum.length > 0 ? emComum : nova;
}

export function interpretarPedido(pedido) {
  const palavras = separarPalavras(pedido);
  const preferencias = { docura: null, forca: null, quente: null, quer: [], evita: [], leva: [], naoLeva: [], semAlcool: false };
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
    const { quer = [], evita = [], leva = [], naoLeva = [], ...valores } = DICIONARIO.get(expressao);
    if (valores.forca) valores.forca = juntarForcas(preferencias.forca, valores.forca);
    Object.assign(preferencias, valores);
    preferencias.quer.push(...quer);
    preferencias.evita.push(...evita);
    preferencias.leva.push(...leva);
    preferencias.naoLeva.push(...naoLeva);
    expressoes.push(expressao);
    i += tamanho; // as palavras usadas não contam de novo
    if (naoLeva.length > 0) {
      const lista = continuarRecusa(palavras, i);
      preferencias.naoLeva.push(...lista.recusados);
      i += lista.tamanho;
    }
  }

  return { ...preferencias, expressoes };
}
