import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buscarBebidas, conferirPreferencias, ordenarBebidas } from '../src/servicos/busca.js';
import { ErroQdrant } from '../src/servicos/qdrant.js';
import { resumirDestilados } from '../src/utils/destilados.js';
import { interpretarPedido } from '../src/utils/interpretar-pedido.js';

const criar = (titulo, docura, forca, sensacoes, semelhanca) => ({
  titulo, docura, forca, sensacoes, semelhanca,
});
const quentao = criar('Quentão', 'doce', 'fraco', ['quente'], 0.8);
const martini = criar('Martini', 'nada doce', 'forte', ['herbal'], 0.85);

const ordenar = (bebida, pedido) => ordenarBebidas([bebida], interpretarPedido(pedido))[0];
const titulosEmOrdem = (bebidas, pedido) =>
  ordenarBebidas(bebidas, interpretarPedido(pedido)).map(({ titulo }) => titulo);

test('a nota das regras é a fração cumprida', () => {
  assert.equal(ordenar(quentao, 'doce e forte').regras, 0.5);
  assert.equal(ordenar(quentao, 'me surpreenda').regras, 0);
});

test('guarda o que a bebida cumpre e o que falta', () => {
  const { cumpre, falta } = ordenar(quentao, 'doce e forte');
  assert.deepEqual([cumpre, falta], [['doce'], ['forte']]);
  assert.deepEqual(conferirPreferencias(martini, interpretarPedido('seco, gelado e sem café')), [
    { nome: 'seca', cumpriu: true, grave: false },
    { nome: 'gelada', cumpriu: true, grave: false },
    { nome: 'sem ser café', cumpriu: true, grave: false },
  ]);
});

test('a regra supera uma pequena diferença de semelhança', () => {
  const ordem = (pedido) => titulosEmOrdem([quentao, martini], pedido);
  assert.deepEqual(ordem('me surpreenda'), ['Martini', 'Quentão']);
  assert.deepEqual(ordem('bebida quente'), ['Quentão', 'Martini']);
});

test('quem cumpre tudo vence, e errar a força pesa mais do que errar um sabor', () => {
  const certa = criar('Certa', 'doce', 'forte', ['refrescante'], 0.62);
  const acida = criar('Ácida', 'doce', 'forte', ['refrescante', 'ácida'], 0.66);
  const fraca = criar('Fraca', 'doce', 'fraco', ['refrescante'], 0.69);
  const pedido = 'muito doce e refrescante, sem acidez e com bastante álcool';
  assert.deepEqual(titulosEmOrdem([fraca, acida, certa], pedido), ['Certa', 'Ácida', 'Fraca']);
});

test('o nome da força diz o que foi pedido', () => {
  const nomes = (forca, pedido) => {
    const { cumpre, falta } = ordenar(criar('Teste', 'doce', forca, [], 1), pedido);
    return { cumpre, falta };
  };
  const media = 'não muito forte nem muito fraco';
  assert.deepEqual(nomes('médio', media), { cumpre: ['teor médio'], falta: [] });
  assert.deepEqual(nomes('forte', media), { cumpre: [], falta: ['teor médio'] });
  for (const forca of ['médio', 'forte']) {
    assert.deepEqual(nomes(forca, 'não muito fraco'), { cumpre: ['sem ser leve'], falta: [] });
  }
  assert.deepEqual(nomes('fraco', 'não muito fraco'), { cumpre: [], falta: ['sem ser leve'] });
  assert.deepEqual(nomes('forte', 'algo leve'), { cumpre: [], falta: ['leve'] });
});

// Ollama e Qdrant falsos: "pontos" é o que o Qdrant tem, do mais parecido para o menos.
function simularServicos(t, pontos) {
  const consultas = [];
  t.mock.method(globalThis, 'fetch', async (url, { body }) => {
    if (url.endsWith('/api/embed')) return Response.json({ embeddings: [[1, 0]] });
    const consulta = JSON.parse(body);
    consultas.push(consulta);
    const { must = [], must_not = [] } = consulta.filter ?? {};
    const cumpre = ({ id, payload }) => ({ has_id, key, match }) =>
      has_id ? has_id.includes(id) : [payload[key]].flat().some((valor) => match.any.includes(valor));
    const points = pontos
      .filter((ponto) => must.every(cumpre(ponto)) && !must_not.some(cumpre(ponto)))
      .slice(0, consulta.limit);
    return Response.json({ result: { points } });
  });
  return consultas;
}
const criarPonto = (id, score, bebida, modelo = 'bge-m3') => ({
  id, score, payload: { ...bebida, ...resumirDestilados(bebida.ingredientes ?? []), id, modelo },
});
const BASE = [{ id: 1, titulo: 'Quentão' }, { id: 2, titulo: 'Martini' }];
const PONTOS = [criarPonto(1, 0.7, quentao), criarPonto(2, 0.3, martini)];

test('bebida citada pelo nome aparece mesmo fora das candidatas', async (t) => {
  const consultas = simularServicos(t, PONTOS);
  const { resultados, citouNome, maiorSemelhanca } = await buscarBebidas(BASE, 'quero um martini', 5, 1);
  assert.deepEqual(resultados.map(({ titulo }) => titulo), ['Martini', 'Quentão']);
  assert.equal(resultados[0].semelhanca, 0.3);
  assert.equal(citouNome, true);
  assert.equal(maiorSemelhanca, 0.7); // a mais parecida de todas, não a da citada
  assert.equal(consultas.length, 3); // a mais parecida, as candidatas e a citada
});

test('sem exigência nem nome, não repete a consulta das candidatas', async (t) => {
  const consultas = simularServicos(t, PONTOS);
  await buscarBebidas(BASE, 'algo doce');
  assert.deepEqual(consultas.map(({ limit }) => limit), [1, 500]);
});

test('Qdrant desligado, sem coleção ou vazio vira ErroQdrant', async (t) => {
  const respostas = {
    desligado: () => { throw new TypeError('fetch failed'); },
    'sem coleção': () => Response.json({ status: { error: 'Not found' } }, { status: 404 }),
    vazio: () => Response.json({ result: { points: [] } }),
  };
  for (const [caso, responder] of Object.entries(respostas)) {
    t.mock.method(globalThis, 'fetch', async (url) =>
      url.endsWith('/api/embed') ? Response.json({ embeddings: [[1, 0]] }) : responder());
    await assert.rejects(buscarBebidas(BASE, 'algo doce'), ErroQdrant, caso);
    t.mock.restoreAll();
  }
});

test('recusa vetores de outro modelo', async (t) => {
  simularServicos(t, [criarPonto(1, 0.7, quentao, 'outro')]);
  await assert.rejects(buscarBebidas(BASE, 'algo doce'), /modelo outro/);
});

const comReceita = (titulo, semelhanca, ...receita) => ({
  ...criar(titulo, 'pouco doce', 'forte', [], semelhanca),
  ingredientes: receita.map(([quantidade, nome]) => ({ quantidade, nome })),
});
const spritz = comReceita('Spritz', 0.7, ['3 cl', 'Rutte Dry Gin'], ['3 cl', 'Chardonnay (Chablis) white wine']);
const paisley = comReceita('Paisley', 0.65, ['6 cl', 'Rutte Dry Gin'], ['0.5 cl', "Dewar's 12 Year Old Scotch whisky"]);
const manhattan = comReceita('Manhattan', 0.55, ['6 cl', 'Bourbon whiskey']);
const ordemDe = (pedido) => titulosEmOrdem([spritz, paisley, manhattan], pedido);

test('quem pede um destilado recebe primeiro quem leva uma dose dele', () => {
  assert.equal(ordemDe('um drink de whisky')[0], 'Manhattan'); // o Paisley só tem um toque
  assert.equal(ordemDe('algo com gin')[0], 'Spritz');
  const [, segunda] = ordenarBebidas([spritz, manhattan], interpretarPedido('com uísque'));
  assert.deepEqual(segunda.falta, ['leva uísque']);
});

test('quem recusa um destilado não aceita nem um toque', () => {
  assert.deepEqual(ordemDe('sem uísque'), ['Spritz', 'Paisley', 'Manhattan']);
  assert.equal(ordemDe('não gosto de gin')[0], 'Manhattan');
  assert.deepEqual(ordenar(paisley, 'sem uísque').falta, ['não leva uísque']);
});

test('dois destilados no pedido aceitam qualquer um', () => {
  for (const bebida of [spritz, manhattan]) {
    assert.deepEqual(ordenar(bebida, 'com gin ou whisky').falta, []);
  }
});

test('destilado que faz parte do nome citado não vale para as outras opções', async (t) => {
  simularServicos(t, PONTOS);
  const base = [{ id: 1, titulo: 'Gin & Tonic' }];
  assert.deepEqual((await buscarBebidas(base, 'um gin tônica')).preferencias.leva, []);
  simularServicos(t, [criarPonto(1, 0.7, manhattan)]);
  assert.deepEqual((await buscarBebidas(base, 'um gin tônica ou algo com whisky')).preferencias.leva, ['uísque']);
});

test('quem tem só um toque do destilado não recebe o aviso de que não leva', () => {
  assert.deepEqual(ordenar(paisley, 'com uísque').falta, ['leva uma dose de uísque']);
  assert.deepEqual(ordenar(spritz, 'com uísque').falta, ['leva uísque']);
});

test('a recusa vale para o destilado dentro de um licor', () => {
  const coco = comReceita('Coco', 0.7, ['6 cl', 'Koko Kanu coconut rum']);
  assert.deepEqual(ordenar(coco, 'sem rum').falta, ['não leva rum']);
  const damasco = comReceita('Damasco', 0.7, ['3 cl', 'De Kuyper Apricot Brandy liqueur'], ['1 dash', 'Whiskey barrel aged bitters']);
  assert.deepEqual(ordenar(damasco, 'sem conhaque nem uísque').falta, []);
});

test('pisco, calvados e grappa não são conhaque', () => {
  const casos = { pisco: 'BarSol Mosto Verde Italia Pisco', calvados: 'Avallen Calvados', grappa: 'Bepi Tosolini Grappa di Moscato' };
  for (const [nome, ingrediente] of Object.entries(casos)) {
    const bebida = comReceita(nome, 0.7, ['6 cl', ingrediente]);
    assert.deepEqual(ordenar(bebida, `com ${nome}`).falta, [], nome);
    assert.deepEqual(ordenar(bebida, 'com conhaque').falta, ['leva conhaque'], nome);
    assert.deepEqual(ordenar(bebida, 'sem conhaque').falta, [], nome);
  }
});

// Busca com o Qdrant falso, que aplica o filtro de verdade.
const comForca = (bebida, forca) => ({ ...bebida, forca });
const vodkaLeve = comForca(comReceita('Vodka Leve', 0, ['5 cl', 'Ketel One vodka']), 'fraco');
const ESTANTE = [
  criarPonto(1, 0.8, spritz), criarPonto(2, 0.7, paisley), criarPonto(3, 0.6, manhattan), criarPonto(4, 0.5, vodkaLeve),
];
const buscarNaEstante = async (t, pedido, quantidade, base = []) => {
  const consultas = simularServicos(t, ESTANTE);
  const { resultados, maiorSemelhanca } = await buscarBebidas(base, pedido, quantidade);
  return { titulos: resultados.map(({ titulo }) => titulo), resultados, maiorSemelhanca, consultas };
};

test('com bebidas suficientes, só entram as que cumprem as exigências', async (t) => {
  const { titulos, maiorSemelhanca } = await buscarNaEstante(t, 'com uísque', 1);
  assert.deepEqual(titulos, ['Manhattan']);
  assert.equal(maiorSemelhanca, 0.8); // vem da busca sem filtro
});

test('com poucos resultados, tira primeiro a força e depois o destilado', async (t) => {
  const { titulos, resultados, consultas } = await buscarNaEstante(t, 'vodka forte', 3);
  assert.deepEqual(titulos, ['Vodka Leve', 'Spritz', 'Paisley']);
  assert.deepEqual(resultados.map(({ falta }) => falta), [['forte'], ['leva vodka'], ['leva vodka']]);
  assert.equal(consultas.length, 4); // a mais parecida e as três etapas
});

test('a recusa nunca sai: melhor devolver menos bebidas', async (t) => {
  const { titulos } = await buscarNaEstante(t, 'uísque leve, sem gin', 4);
  assert.deepEqual(titulos, ['Manhattan', 'Vodka Leve']);
});

test('bebida citada pelo nome vem primeiro mesmo fora do filtro, com o aviso', async (t) => {
  const { titulos, resultados } = await buscarNaEstante(t, 'um spritz sem gin', 2, [{ id: 1, titulo: 'Spritz' }]);
  assert.deepEqual(titulos, ['Spritz', 'Manhattan']);
  assert.deepEqual(resultados[0].falta, ['não leva gin']);
});

test('recusa dados antigos, sem os campos do filtro', async (t) => {
  simularServicos(t, [{ id: 1, score: 0.7, payload: { ...quentao, id: 1, modelo: 'bge-m3' } }]);
  await assert.rejects(buscarBebidas(BASE, 'sem gin'), /dados:qdrant/);
});
