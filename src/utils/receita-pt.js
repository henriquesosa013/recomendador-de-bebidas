// Passa a receita original (em inglês) para português com regras, sem LLM:
// numa receita, uma quantidade inventada estraga o drink.
import { buscarNoCadastro } from '../cadastro/ingredientes.js';
import { NOMES_RECEITA } from '../cadastro/nomes-receita.js';

const numero = (texto) => texto.replace('⁄', '/').replace('.', ',');
const plural = (quantidade, um, varios) => `${numero(quantidade)} ${/^(1|\d⁄\d)$/.test(quantidade) ? um : varios}`;

// Unidade em inglês -> texto em português.
const UNIDADES = {
  cl: (n) => `${numero(String(Number((Number(n) * 10).toFixed(2))))} ml`,
  dash: (n) => plural(n, 'dash', 'dashes'),
  drop: (n) => plural(n, 'gota', 'gotas'),
  spoon: (n) => plural(n, 'colher de bar', 'colheres de bar'),
  pinch: (n) => plural(n, 'pitada', 'pitadas'),
  grind: (n) => plural(n, 'volta do moedor', 'voltas do moedor'),
  slice: (n) => plural(n, 'fatia', 'fatias'),
  wedge: (n) => plural(n, 'gomo', 'gomos'),
  scoop: (n) => plural(n, 'bola', 'bolas'),
  knob: (n) => plural(n, 'cubinho', 'cubinhos'),
  splash: (n) => plural(n, 'toque', 'toques'),
  gram: (n) => `${numero(n)} g`,
  inch: (n) => `${numero(String(Number(n) * 2.5))} cm`,
};

export function traduzirQuantidade(quantidade, nome) {
  if (/^top/i.test(quantidade)) return 'completar';
  if (/^float/i.test(quantidade)) return 'por cima';
  const [, n, unidade = ''] = quantidade.match(/^([\d.⁄]+(?: \d⁄\d)?)\s*(\w+)?/) ?? [];
  if (!n) return quantidade;
  const traduzir = UNIDADES[unidade.toLowerCase().replace(/s$/, '')] ?? UNIDADES[unidade.toLowerCase()];
  if (traduzir) return traduzir(n);
  return /lea(f|ves)/i.test(nome) ? plural(n, 'folha', 'folhas') : `${numero(n)} un.`; // fresh, whole, dried...
}

// Nestes, o nome em português é amplo demais para preparar o drink: "licor de fruta" pode ser vários.
const AMPLO = /^(licor|xarope|aperitivo|vinho|vermute|rum|bitter|cordial|suco de fruta|fruta|geleia|chá|ervas|espec|salmoura|café|refrigerante|creme|jerez|vodka de|molho)/;

export function traduzirIngrediente({ quantidade, nome }) {
  const exato = NOMES_RECEITA.find(([padrao]) => padrao.test(nome))?.[1];
  const nomePt = exato ?? buscarNoCadastro(nome)?.nome ?? nome;
  const original = nome.replace(/\s*\([^)]*\)/g, '').trim();
  return {
    quantidade: traduzirQuantidade(quantidade, nome),
    nome: nomePt,
    original: !exato && AMPLO.test(nomePt) ? original : null,
  };
}

const NUMEROS = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };

function traduzirAlvo(texto) {
  const primeiros = texto.match(/first (\w+)/i);
  if (primeiros) return `os ${NUMEROS[primeiros[1].toLowerCase()] ?? primeiros[1]} primeiros ingredientes`;
  return /other|remaining/i.test(texto) ? 'os outros ingredientes' : 'todos os ingredientes';
}

function traduzirCopo(texto) {
  if (/crushed ice/i.test(texto)) return 'copo cheio de gelo moído';
  if (/ice[- ]filled/i.test(texto)) return /block ice/i.test(texto) ? 'copo com uma pedra grande de gelo' : 'copo com gelo';
  if (/warmed/i.test(texto)) return 'copo aquecido';
  return /chilled|frozen/i.test(texto) ? 'copo gelado' : 'copo';
}

const BEBIDAS_DE_COMPLETAR = {
  champagne: 'champanhe', soda: 'água com gás', cola: 'refrigerante de cola', 'ginger beer': 'refrigerante de gengibre',
  'grapefruit soda': 'refrigerante de toranja', 'lemon-lime soda': 'refrigerante de limão', 'pineapple juice': 'suco de abacaxi',
};
const PARA_MACERAR = {
  basil: 'o manjericão', mint: 'a hortelã', ginger: 'o gengibre', raspberries: 'as framboesas', cloves: 'os cravos',
  'ginger and mint': 'o gengibre e a hortelã', 'ginger and then raspberries': 'o gengibre e depois as framboesas',
};

const ALVO = '((?:all |the |other |remaining |first \\w+ )*ingredients)';
const COPO = '((?:an? )?(?:ice-chilled|chilled|frozen|ice[- ]filled|pre-warmed|warmed)? ?(?:glass|class)(?: filled with crushed ice)?(?: ?\\(.*(?:block ice|no ice).*\\))?)';
const minusculo = (texto) => texto.toLowerCase();

// Cada frase da receita precisa casar inteira com uma regra.
const FRASES = [
  [`(shake|stir) ${ALVO} with ice (?:and|&) (fine )?strain (?:in)?to ${COPO}`, ([, verbo, alvo, dupla, copo]) => [
    `${minusculo(verbo) === 'shake' ? 'Bata' : 'Mexa'} ${traduzirAlvo(alvo)} com gelo.`,
    `Coe ${dupla ? 'com peneira fina ' : ''}para um ${traduzirCopo(copo)}.`]],
  [`shake ${ALVO} with ice and strain back into shaker`, ([, alvo]) => [`Bata ${traduzirAlvo(alvo)} com gelo e coe de volta para a coqueteleira.`]],
  [`dry shake \\(without ice\\)(?: to emulsify)? and (fine )?strain into ${COPO}`, ([, , copo]) => [`Bata de novo, sem gelo, e coe para um ${traduzirCopo(copo)}.`]],
  [`dry shake ${ALVO}(?: \\(without ice\\)| without ice)(?: to emulsify)?`, ([, alvo]) => [`Bata ${traduzirAlvo(alvo)} sem gelo.`]],
  [`(?:add ice, )?shake again with ice and (?:fine )?strain into ${COPO}`, ([, copo]) => [`Bata de novo com gelo e coe para um ${traduzirCopo(copo)}.`]],
  [`(?:lightly |gently )?muddle ([a-z ]+?)(?: \\(just to bruise\\))? in base of shaker(?: \\(just to bruise\\))?`, ([, item]) =>
    PARA_MACERAR[minusculo(item)] && [`Amasse ${/^(mint|basil)$/i.test(item) ? 'de leve ' : ''}${PARA_MACERAR[minusculo(item)]} na coqueteleira.`]],
  [`add other ingredients, shake with ice and (fine )?strain into ${COPO}`, ([, dupla, copo]) => [
    'Junte os outros ingredientes e bata com gelo.', `Coe ${dupla ? 'com peneira fina ' : ''}para um ${traduzirCopo(copo)}.`]],
  [`top with (?:a splash of )?([a-z -]+?)(?:(?:,| and) (?:briefly |lightly )?stir)?(?: and serve with straws)?`, ([frase, item]) =>
    BEBIDAS_DE_COMPLETAR[minusculo(item)] &&
    [`Complete com ${BEBIDAS_DE_COMPLETAR[minusculo(item)]}${/stir/i.test(frase) ? ' e mexa de leve' : ''}.`]],
  [`pour ${ALVO} into ${COPO}(?: and (serve|(?:briefly |lightly )?stir))?`, ([, alvo, copo, fim]) => [
    `Coloque ${traduzirAlvo(alvo)} em um ${traduzirCopo(copo)}${/stir/i.test(fim ?? '') ? ' e mexa' : ''}.`]],
  [`(?:refrigerate ingredients then )?layer(?: ingredients)?(?: in (?:chilled|ice-filled) glass)? by carefully pouring(?: ingredients)? in the (?:following order|order listed)`,
    ([frase]) => [...(/^refrig/i.test(frase) ? ['Deixe os ingredientes na geladeira antes.'] : []),
      'Despeje devagar, na ordem da lista, para formar camadas.']],
  [`blend (?:all )?ingredients with (?:a )?(?:6oz scoop of )?crushed ice(?: and serve with (?:short |paper )?straws)?`, () => ['Bata tudo no liquidificador com gelo moído.']],
  ['pour into glass and serve with (?:short |paper )?straws', () => ['Sirva no copo, com canudo.']],
  ['serve with (?:a |short )?straws?', () => ['Sirva com canudo.']],
  ['float cream(?: over drink)?', () => ['Coloque o creme de leite por cima, devagar.']],
  ['place bar ?spoon in (?:warmed )?glass', () => []],
  ['add (?:other )?ingredients and stir', () => ['Coloque os ingredientes em um copo aquecido e mexa.']],
].map(([padrao, montar]) => [new RegExp(`^${padrao}$`, 'i'), montar]);

// Devolve os passos, ou null se alguma frase não for reconhecida: meia receita é pior que nenhuma.
export function traduzirPreparo(preparo) {
  const frases = preparo.replace(/\s+/g, ' ').trim().split(/(?<=\w|\))\.(?:\s+|$)/).filter(Boolean);
  const passos = [];
  for (const frase of frases) {
    const regra = FRASES.map(([padrao, montar]) => [frase.match(padrao), montar]).find(([achou]) => achou);
    const traduzida = regra?.[1](regra[0]);
    if (!traduzida) return null;
    passos.push(...traduzida);
  }
  return passos.length > 0 ? passos : null;
}

// preparoPt é o texto escrito à mão para as receitas que fogem do padrão (data/processado/preparos.json).
export function montarReceita({ ingredientes, preparo, preparoPt }) {
  return {
    ingredientes: ingredientes.map(traduzirIngrediente),
    preparo: preparoPt ?? traduzirPreparo(preparo) ?? [],
  };
}
