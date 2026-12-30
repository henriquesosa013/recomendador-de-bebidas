// Etapa 2: escolhe as bebidas da base e salva em data/processado/amostra.json.
// Entram as listas abaixo, e o código completa com receitas variadas.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { calcularPerfil } from '../src/utils/perfil.js';
import { traduzirPreparo } from '../src/utils/receita-pt.js';
import { lerLinhasDoCsv, prepararReceitas } from '../src/utils/receitas.js';
import { completarSelecao, motivoDeExclusao } from '../src/utils/selecao.js';

const QUANTIDADE = 1450;
const PASTA = new URL('../data/processado/', import.meta.url);

// As 20 primeiras bebidas do projeto: o comparar-buscas.js depende delas.
const PRIMEIRAS = [
  'Royal Mojito', 'Tom Collins', 'Paloma', 'Gin Basil Smash', 'Berry Caipirinha', 'Clover Club',
  'Bramble', 'Caribbean Piña Colada', 'Grasshopper', 'White Russian Cocktail', 'Espresso Martini',
  'Boulevardier Cocktail', 'Aperol Spritz / Aperitivo Spritz', 'Gibson Dry Martini', 'The JP Sazerac',
  'Penicillin cocktail', 'Bloody Mary (Modern Recipe)', "Dark 'N' Stormy (Difford's recipe)",
  'Mulled Wine', 'Irish Coffee',
];

// Bebidas conhecidas, que não podem depender do sorteio.
const CLASSICOS = [
  "Margarita on-the-rocks (Difford's recipe)", 'Negroni Cocktail', 'Daiquiri (straight-up)',
  'Old Fashioned', 'Manhattan (Sweet)', "Cosmopolitan Cocktail (Difford's recipe)",
  "Mai Tai (Difford's recipe)", 'Dry Martini (3:1 ratio)', 'Whiskey Sour', "Pisco Sour (Difford's recipe)",
  'Moscow Mule', 'Caipirinha', 'Caipiroska', 'Mojito Cocktail', 'Sidecar', 'Sex On The Beach',
  'Gin & Tonic', 'Cuba Libre', "French 75 (Difford's recipe)", "Bellini (Difford's recipe)", 'Mimosa',
  'Long Island Iced Tea Cocktail', 'Tequila Sunrise', 'Singapore Sling (Raffles Formula)', 'Hurricane',
  'Zombie', 'Americano', 'Mint Julep Cocktail', "Aviation Cocktail (Difford's recipe)", 'White Lady Cocktail',
  'Kir Royale Cocktail', "Screwdriver (Difford's recipe)", 'Black Russian', 'Amaretto Sour',
  'Brandy Alexander', 'Hot Toddy (Hot Scotch & Lemon)', 'Vesper Dry Martini', 'Rusty Nail cocktail',
  'Godfather Cocktail', 'Eggnog (cold)', 'Blue Lagoon', 'Lemon Drop', 'Sangria Cocktail',
  'Hot Buttered Rum Cocktail', "Bee's Knees", 'Southside', 'El Diablo Cocktail', 'Porn Star Martini',
  'Paper Plane', 'Gin Fizz', 'Michelada', 'Garibaldi', 'Hugo', 'Jungle Bird', 'Painkiller', 'Mudslide',
  'Naked & Famous', 'B-52 Shot', 'Rob Roy Cocktail', "Tommy's Margarita", 'Gold Rush', 'Stinger',
  'Harvey Wallbanger', 'Batida', 'Passion Fruit Caipirinha',
];

const candidatas = [];
const excluidas = {};
for (const receita of prepararReceitas(await lerLinhasDoCsv())) {
  const perfil = calcularPerfil(receita);
  const motivo = motivoDeExclusao(receita, perfil);
  if (motivo) excluidas[motivo] = (excluidas[motivo] ?? 0) + 1;
  else candidatas.push({ receita, perfil });
}

const fixas = [...PRIMEIRAS, ...CLASSICOS].map((titulo) => {
  // Há títulos repetidos com receitas diferentes: fica a primeira.
  const encontrada = candidatas.find(({ receita }) => receita.titulo === titulo);
  if (!encontrada) throw new Error(`"${titulo}" não existe no banco ou foi excluída`);
  return encontrada;
});

// Só completa com bebidas que têm o preparo em português, pelas regras ou escrito à mão.
const preparos = JSON.parse(
  await readFile(new URL('preparos.json', PASTA), 'utf8').catch((erro) => {
    if (erro.code === 'ENOENT') return '{}';
    throw erro;
  }),
);
const comPreparo = candidatas.filter(({ receita }) => preparos[receita.id] ?? traduzirPreparo(receita.preparo));

const escolhidas = completarSelecao(fixas, comPreparo, QUANTIDADE);
await mkdir(PASTA, { recursive: true });
await writeFile(new URL('amostra.json', PASTA), JSON.stringify(escolhidas.map(({ receita }) => receita), null, 2));

function mostrarContagem(nome, valoresDe) {
  const contagem = {};
  for (const { perfil } of escolhidas) {
    for (const valor of [valoresDe(perfil)].flat()) contagem[valor] = (contagem[valor] ?? 0) + 1;
  }
  const ordenada = Object.entries(contagem).sort((a, b) => b[1] - a[1]);
  console.log(`${nome}: ${ordenada.map(([valor, total]) => `${valor} ${total}`).join(', ')}`);
}

console.log(`${candidatas.length} receitas servem, ${comPreparo.length} com preparo em português. Ficaram de fora:`, excluidas);
console.log(`${escolhidas.length} salvas em data/processado/amostra.json (${fixas.length} fixas)\n`);
mostrarContagem('Doçura', (perfil) => perfil.docura);
mostrarContagem('Força', (perfil) => perfil.forca);
mostrarContagem('Sensações', (perfil) => perfil.sensacoes);
