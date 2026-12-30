// Diz quais destilados a bebida leva, e quanto: { gin: 4.5, uísque: 0.5 }, em cl.
import { CONCEITOS } from '../cadastro/expressoes.js';
import { buscarNoCadastro } from '../cadastro/ingredientes.js';
import { converterParaCl } from './perfil.js';

// Com menos que isso, o destilado é só um toque: 0,5 cl de uísque não faz um drink de uísque.
const MINIMO_DESTILADO_CL = 2;

// Os mesmos que o pedido reconhece: para incluir outro, basta o expressoes.js.
const DESTILADOS = CONCEITOS.flatMap(({ sim }) => sim?.leva ?? []);

// O cadastro tem variações, como "uísque turfado" e "vodka de baunilha". Licor de uísque não conta.
// Os nomes se repetem muito entre as receitas, então a resposta fica guardada.
const guardados = new Map();
function destiladoDe(ingrediente) {
  if (!guardados.has(ingrediente)) {
    const nome = buscarNoCadastro(ingrediente)?.nome ?? '';
    guardados.set(ingrediente, DESTILADOS.find((d) => nome === d || nome.startsWith(`${d} `)));
  }
  return guardados.get(ingrediente);
}

// Bebidas que o cadastro chama de licor, mas que têm o destilado no nome: "coconut rum", "sloe gin".
// "Brandy" fica de fora: "apricot brandy" costuma ser licor de fruta, sem conhaque.
const NOMES_ORIGINAIS = {
  uísque: /\b(whiske?y|bourbon|scotch)\b(?! barrel)/i, gin: /\bgin\b/i, rum: /\brum\b/i, vodka: /\bvodka\b/i,
  tequila: /\btequila\b/i, mezcal: /\bmezcal\b/i, cachaça: /\bcacha[çc]a\b/i, conhaque: /\bcognac\b/i,
};

// Diz se tem o destilado em qualquer quantidade, até dentro de um licor.
export function contemDestilado(ingredientes, destilado) {
  return ingredientes.some(({ nome }) => destiladoDe(nome) === destilado || NOMES_ORIGINAIS[destilado]?.test(nome));
}

// Soma só as doses do destilado em si, sem os licores.
export function calcularDestilados(ingredientes) {
  const total = {};
  for (const { quantidade, nome } of ingredientes) {
    const destilado = destiladoDe(nome);
    if (destilado) total[destilado] = (total[destilado] ?? 0) + converterParaCl(quantidade);
  }
  return total;
}

// "contem" tem todos os destilados, até um toque. "doses" tem só os que passam do mínimo.
// É a mesma regra para o filtro do Qdrant e para o aviso do que faltou.
export function resumirDestilados(ingredientes) {
  const total = calcularDestilados(ingredientes);
  return {
    contem: DESTILADOS.filter((destilado) => contemDestilado(ingredientes, destilado)),
    doses: DESTILADOS.filter((destilado) => total[destilado] >= MINIMO_DESTILADO_CL),
  };
}
