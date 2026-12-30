import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buscarBebidas, conferirPreferencias, ordenarBebidas } from '../src/servicos/busca.js';
import { ErroQdrant } from '../src/servicos/qdrant.js';
import { interpretarPedido } from '../src/utils/interpretar-pedido.js';

const criar = (titulo, docura, forca, sensacoes, semelhanca) => ({
  titulo, docura, forca, sensacoes, semelhanca,
});
const quentao = criar('Quentão', 'doce', 'fraco', ['quente'], 0.8);
const martini = criar('Martini', 'nada doce', 'forte', ['herbal'], 0.85);

const ordenar = (bebida, pedido) => ordenarBebidas([bebida], interpretarPedido(pedido))[0];

test('a nota das regras é a fração cumprida', () => {
  assert.equal(ordenar(quentao, 'doce e forte').regras, 0.5);
  assert.equal(ordenar(quentao, 'me surpreenda').regras, 0);
});

test('guarda o que a bebida cumpre e o que falta', () => {
  const { cumpre, falta } = ordenar(quentao, 'doce e forte');
  assert.deepEqual([cumpre, falta], [['doce'], ['forte']]);
  assert.deepEqual(conferirPreferencias(martini, interpretarPedido('seco, gelado e sem café')), [
    { nome: 'seca', cumpriu: true },
    { nome: 'gelada', cumpriu: true },
    { nome: 'sem ser café', cumpriu: true },
  ]);
});

test('a regra supera uma pequena diferença de semelhança', () => {
  const ordem = (pedido) =>
    ordenarBebidas([quentao, martini], interpretarPedido(pedido)).map(({ titulo }) => titulo);
  assert.deepEqual(ordem('me surpreenda'), ['Martini', 'Quentão']);
  assert.deepEqual(ordem('bebida quente'), ['Quentão', 'Martini']);
});

test('quem cumpre tudo vence, e errar a força pesa mais do que errar um sabor', () => {
  const certa = criar('Certa', 'doce', 'forte', ['refrescante'], 0.62);
  const acida = criar('Ácida', 'doce', 'forte', ['refrescante', 'ácida'], 0.66);
  const fraca = criar('Fraca', 'doce', 'fraco', ['refrescante'], 0.69);
  const pedido = interpretarPedido('muito doce e refrescante, sem acidez e com bastante álcool');
  assert.deepEqual(ordenarBebidas([fraca, acida, certa], pedido).map(({ titulo }) => titulo), ['Certa', 'Ácida', 'Fraca']);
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
    const ids = consulta.filter?.must[0].has_id;
    const points = pontos.filter(({ id }) => !ids || ids.includes(id)).slice(0, consulta.limit);
    return Response.json({ result: { points } });
  });
  return consultas;
}
const criarPonto = (id, score, bebida, modelo = 'bge-m3') => ({ id, score, payload: { ...bebida, id, modelo } });
const BASE = [{ id: 1, titulo: 'Quentão' }, { id: 2, titulo: 'Martini' }];
const PONTOS = [criarPonto(1, 0.7, quentao), criarPonto(2, 0.3, martini)];

test('bebida citada pelo nome aparece mesmo fora das candidatas', async (t) => {
  const consultas = simularServicos(t, PONTOS);
  const { resultados, citouNome, maiorSemelhanca } = await buscarBebidas(BASE, 'quero um martini', 5, 1);
  assert.deepEqual(resultados.map(({ titulo }) => titulo), ['Martini', 'Quentão']);
  assert.equal(resultados[0].semelhanca, 0.3);
  assert.equal(citouNome, true);
  assert.equal(maiorSemelhanca, 0.7); // a da primeira candidata, não a da citada
  assert.equal(consultas.length, 2);
});

test('sem nome de fora das candidatas, faz uma consulta só', async (t) => {
  const consultas = simularServicos(t, PONTOS);
  await buscarBebidas(BASE, 'quero um quentão', 5, 1);
  assert.equal(consultas.length, 1);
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
