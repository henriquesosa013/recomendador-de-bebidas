// Calcula o perfil de uma bebida (doçura e sensações) a partir do cadastro.
import { buscarNoCadastro } from '../cadastro/ingredientes.js';
import { ingredienteTemGas, serveQuente, temGas } from './fatos.js';

const FRACOES = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };

// Quanto vale cada unidade em cl (aproximado). Outras unidades valem 0.5.
const CL_POR_UNIDADE = [
  [/cl\b/, 1], [/dash/, 0.08], [/drop/, 0.01], [/spoon/, 0.5], [/pinch|grind/, 0.02],
  [/splash|float/, 1], [/top ?up|fill glass/, 6], [/gram/, 0.1], [/cupful/, 20], [/pint/, 47],
  [/scoop/, 4], [/wedge|slice/, 0.4],
];

export function converterParaCl(quantidade, clPorUnidade = 0.5) {
  const texto = (quantidade ?? '').toLowerCase();
  // "1 1⁄2" tem uma parte inteira e uma fração.
  const fracao = texto.match(/^(?:(\d+)\s+)?(\d+)[⁄/](\d+)/);
  let numero = fracao
    ? Number(fracao[1] ?? 0) + Number(fracao[2]) / Number(fracao[3])
    : Number.parseFloat(texto);
  if (Number.isNaN(numero)) numero = FRACOES[texto[0]] ?? 1;
  const unidade = CL_POR_UNIDADE.find(([padrao]) => padrao.test(texto));
  return numero * (unidade ? unidade[1] : clPorUnidade);
}

function classificarDocura(docePorCl) {
  if (docePorCl < 0.15) return 'nada doce';
  if (docePorCl < 0.6) return 'pouco doce';
  if (docePorCl < 1.6) return 'doce';
  return 'muito doce';
}

// Teor antes de misturar com o gelo, então serve para comparar bebidas entre si.
const TEOR_FORTE = 0.24;
const TEOR_FRACO = 0.12;

function classificarForca(teor) {
  if (teor >= TEOR_FORTE) return 'forte';
  return teor <= TEOR_FRACO ? 'fraco' : 'médio';
}

// Ordem de importância: as mais características da bebida primeiro.
const ORDEM = [
  'quente', 'borbulhante', 'cremosa', 'defumada', 'picante', 'café', 'chocolate', 'mentolada',
  'tropical', 'amarga', 'salgada', 'especiada', 'refrescante', 'forte', 'frutada', 'herbal',
  'ácida', 'cítrica', 'floral', 'amendoada', 'abaunilhada', 'aveludada', 'leve',
];
const MAX_SENSACOES = 6;

// Diz de quais ingredientes vem a doçura e cada sensação: { ácida: ['limão'], ... }.
// "quente", "leve" e "refrescante" são da bebida toda, então não têm origem.
function calcularOrigens(itens, sensacoes) {
  const nomesDe = (filtro) => [...new Set(itens.filter(filtro).map(({ tipo }) => tipo.nome))];
  const regrasEspeciais = {
    ácida: ({ tipo, cl }) => tipo.acidez >= 0.2 && cl >= 0.5,
    forte: ({ tipo, cl }) => tipo.alcool >= 0.35 && cl >= 1,
    borbulhante: ({ gas }) => gas,
  };

  const origens = { doçura: nomesDe(({ tipo, cl }) => tipo.acucar * cl >= 2 && tipo.acucar >= 0.8) };
  for (const sensacao of sensacoes) {
    const traz = regrasEspeciais[sensacao] ?? (({ tipo }) => tipo.sensacoes.includes(sensacao));
    origens[sensacao] = nomesDe(traz);
  }
  return origens;
}

export function calcularPerfil(bebida) {
  const desconhecidos = [];
  const itens = [];
  for (const { quantidade, nome } of bebida.ingredientes) {
    const tipo = buscarNoCadastro(nome);
    // Folhas e pedaços de fruta dão sabor, mas quase não ocupam volume.
    const clPorUnidade = tipo?.clPorUnidade ?? (tipo?.intenso ? 0.05 : 0.5);
    if (!tipo) {
      desconhecidos.push(nome);
      continue;
    }
    let cl = converterParaCl(quantidade, clPorUnidade);
    // Uma xícara de hortelã ou de sal para a borda não vira 20 cl de líquido.
    if (tipo.intenso && !tipo.clPorUnidade) cl = Math.min(cl, 1);
    itens.push({ tipo, gas: ingredienteTemGas(nome), cl });
  }

  const somar = (campo) => itens.reduce((total, { tipo, cl }) => total + tipo[campo] * cl, 0);
  const volume = itens.reduce((total, { cl }) => total + cl, 0) || 1;
  // Acidez e amargor escondem o açúcar; os pesos são aproximações ajustadas à mão.
  const doce = (somar('acucar') - 4.5 * somar('acidez') - 0.6 * somar('amargor')) / volume;
  const teorAlcoolico = somar('alcool') / volume;

  const sensacoes = new Set();
  for (const { tipo, cl } of itens) {
    // Um dash de licor não muda a sensação da bebida; pimenta e hortelã mudam.
    if (tipo.intenso || cl >= 0.75) tipo.sensacoes.forEach((s) => sensacoes.add(s));
  }

  const quente = serveQuente(bebida);
  const gas = temGas(bebida);
  const acida = somar('acidez') / volume >= 0.06;
  const pesada = ['cremosa', 'salgada', 'chocolate', 'café'].some((s) => sensacoes.has(s));
  if (quente) sensacoes.add('quente');
  if (gas) sensacoes.add('borbulhante');
  if (acida) sensacoes.add('ácida');
  if (teorAlcoolico >= TEOR_FORTE) sensacoes.add('forte');
  if (teorAlcoolico <= TEOR_FRACO && !sensacoes.has('cremosa')) sensacoes.add('leve');
  if (!quente && !pesada && (gas || acida) && teorAlcoolico < 0.26) sensacoes.add('refrescante');

  const principais = ORDEM.filter((s) => sensacoes.has(s)).slice(0, MAX_SENSACOES);
  return {
    docura: classificarDocura(doce),
    forca: classificarForca(teorAlcoolico),
    sensacoes: principais,
    origens: calcularOrigens(itens, principais),
    ingredientesPt: [...new Set(itens.map(({ tipo }) => tipo.nome))].filter((nome) => nome !== 'água'),
    desconhecidos,
  };
}
