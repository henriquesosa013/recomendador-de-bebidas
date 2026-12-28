// Desenha cada drink: o formato vem do copo da receita e a cor vem dos ingredientes.

// corpo = parte que recebe líquido; resto = haste, base ou alça; topo/fundo = altura do líquido.
const COPOS = {
  martini: { corpo: 'M34 60H166L100 140Z', resto: 'M100 140V244M66 244H134', topo: 72, fundo: 140 },
  coupe: { corpo: 'M32 74H168C166 118 132 136 100 136C68 136 34 118 32 74Z', resto: 'M100 136V244M66 244H134', topo: 86, fundo: 136 },
  nick: { corpo: 'M60 56H140C144 104 128 140 100 140C72 140 56 104 60 56Z', resto: 'M100 140V244M68 244H132', topo: 72, fundo: 140 },
  margarita: { corpo: 'M26 62H174C172 90 142 96 132 106C128 130 116 142 100 142C84 142 72 130 68 106C58 96 28 90 26 62Z', resto: 'M100 142V244M66 244H134', topo: 72, fundo: 142 },
  taca: { corpo: 'M56 40H144C160 104 142 152 100 152C58 152 40 104 56 40Z', resto: 'M100 152V244M66 244H134', topo: 76, fundo: 152 },
  flute: { corpo: 'M78 24H122C130 92 124 160 100 166C76 160 70 92 78 24Z', resto: 'M100 166V244M72 244H128', topo: 42, fundo: 166 },
  furacao: { corpo: 'M62 30H138C134 72 124 90 132 128C142 172 126 208 100 210C74 208 58 172 68 128C76 90 66 72 62 30Z', resto: 'M100 210V244M68 244H132', topo: 52, fundo: 210 },
  alto: { corpo: 'M64 34H136L131 238Q131 244 125 244H75Q69 244 69 238Z', resto: '', topo: 58, fundo: 236 },
  baixo: { corpo: 'M44 132H156L149 238Q148 244 142 244H58Q52 244 51 238Z', resto: '', topo: 164, fundo: 234 },
  shot: { corpo: 'M70 158H130L122 239Q121 244 116 244H84Q79 244 78 239Z', resto: '', topo: 172, fundo: 230 },
  caneca: { corpo: 'M50 100H132L128 238Q128 244 122 244H60Q54 244 54 238Z', resto: 'M131 126C172 122 172 200 129 204', topo: 120, fundo: 236 },
};

// A ordem importa: "Double old-fashioned" é copo baixo, e "mug or Collins" é caneca.
const TIPOS = [
  [/mug|toddy|cup/i, 'caneca'], [/martini/i, 'martini'], [/coupe/i, 'coupe'], [/nick|copita/i, 'nick'],
  [/margarita/i, 'margarita'], [/flute/i, 'flute'], [/hurricane|sling/i, 'furacao'],
  [/wine|goblet|copa/i, 'taca'], [/shot/i, 'shot'], [/old-fashioned|rocks|julep/i, 'baixo'],
];

export function tipoDoCopo(copo = '') {
  return TIPOS.find(([padrao]) => padrao.test(copo))?.[1] ?? 'alto';
}

// O ingrediente que mais tinge a bebida vem primeiro.
const CORES = [
  [/^(café|licor de café|refrigerante de cola|cerveja)$/, '#4a2517'],
  [/^tomate$/, '#c23a22'],
  [/^(vinho tinto|vinho do Porto|amora|licor de amora|mirtilo)$/, '#7a1f3d'],
  [/^(framboesa|morango|xarope de frutas vermelhas|cranberry|grenadine)$/, '#cf2f4a'],
  [/^aperitivo amargo$/, '#d8361f'],
  [/^aperitivo de laranja amarga$/, '#ee6a2a'],
  [/^(hortelã|manjericão|ervas frescas|licor de menta|xarope de menta)$/, '#a9cf86'],
  [/^(suco de laranja|suco de tangerina|laranja|fruta tropical|suco de fruta tropical)$/, '#f29a2e'],
  [/^(abacaxi|xarope de maracujá|licor de fruta tropical|rum de abacaxi)$/, '#f3c23c'],
  [/^toranja$/, '#f2a08a'],
  [/^(creme de leite|leite|leite condensado|creme de coco|sorvete|licor de creme irlandês)$/, '#ecd9b9'],
  [/^(licor amargo de ervas|vermute doce|licor de especiarias)$/, '#9c4320'],
  [/^(uísque|uísque turfado|conhaque|rum com especiarias|licor de amêndoa ou avelã|chá)$/, '#c67a2a'],
  [/^(maçã|mel|jerez seco|licor de ervas|licor de gengibre|refrigerante de gengibre)$/, '#e2b553'],
  [/^espumante$/, '#edd68f'],
  [/^(licor de flores|xarope de flores)$/, '#cdbde6'],
  [/^(limão|cordial de limão|licor de limão)$/, '#e6e29a'],
];
const SEM_COR = '#cfe0df';

export function corDaBebida({ titulo = '', ingredientes = [] }) {
  // O cadastro junta o curaçao azul com os licores de laranja; só o nome entrega o azul.
  if (/\bblue\b/i.test(titulo)) return '#2f8fc4';
  return CORES.find(([padrao]) => ingredientes.some((nome) => padrao.test(nome)))?.[1] ?? SEM_COR;
}

let proximoId = 0;

// Devolve o SVG como texto. Nada aqui vem do usuário nem da LLM.
export function desenharCopo(tipo, { cor = SEM_COR, sensacoes = [] } = {}) {
  const { corpo, resto, topo, fundo } = COPOS[tipo];
  const id = `copo-${proximoId++}`;
  const altura = fundo - topo; // o líquido passa do fundo (e é cortado) para poder inclinar sem abrir falha
  const espuma = sensacoes.includes('cremosa') || sensacoes.includes('aveludada');
  const bolhas = [[88, 0.72], [108, 0.5], [97, 0.32], [114, 0.8], [92, 0.16]]
    .map(([x, y], i) => `<circle cx="${x}" cy="${topo + 10 + (altura - 16) * y}" r="${i % 2 ? 2 : 3}"/>`).join('');
  const borda = Number(corpo.match(/^M\d+ (\d+)/)[1]);
  const quente = sensacoes.includes('quente');
  const inicio = borda - (quente ? 56 : 6); // corta o vazio acima do copo
  const vapor = `<path class="vapor" d="M78 ${borda - 14}c-9-12 9-18 0-32M100 ${borda - 18}c-9-12 9-18 0-32M122 ${borda - 14}c-9-12 9-18 0-32"/>`;
  return `<svg class="copo" viewBox="0 ${inicio} 200 ${250 - inicio}" aria-hidden="true" focusable="false">
    <clipPath id="${id}"><path d="${corpo}"/></clipPath>
    <clipPath id="${id}-fundo"><rect x="0" y="0" width="200" height="${fundo}"/></clipPath>
    <path class="vidro" d="${corpo}"/>
    <g clip-path="url(#${id})"><g clip-path="url(#${id}-fundo)"><g class="balanco" data-eixo="${topo}"><g class="liquido">
      <rect x="0" y="${topo}" width="200" height="${altura * 1.5}" fill="${cor}"/>
      <rect x="0" y="${topo}" width="200" height="${espuma ? 12 : 3}" fill="${espuma ? '#f6ead6' : '#fff'}" opacity="${espuma ? 1 : 0.4}"/>
      ${sensacoes.includes('borbulhante') ? `<g class="bolhas" fill="#fff" opacity=".65">${bolhas}</g>` : ''}
    </g></g></g></g>
    <path class="contorno" d="${corpo}${resto}"/>
    ${quente ? vapor : ''}
  </svg>`;
}
