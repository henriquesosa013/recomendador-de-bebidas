import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conferirPreferencias, ordenarBebidas } from '../src/servicos/busca.js';
import { interpretarPedido } from '../src/utils/interpretar-pedido.js';

const criar = (titulo, docura, forca, sensacoes, vetor) => ({
  titulo, docura, forca, sensacoes, vetores: { perfil: vetor, descricao: vetor },
});
const quentao = criar('Quentão', 'doce', 'fraco', ['quente'], [0.8, 0.6]);
const martini = criar('Martini', 'nada doce', 'forte', ['herbal'], [1, 0]);

const ordenar = (bebida, pedido) => ordenarBebidas([bebida], [1, 0], interpretarPedido(pedido))[0];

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
    ordenarBebidas([quentao, martini], [1, 0.2], interpretarPedido(pedido)).map(({ titulo }) => titulo);
  assert.deepEqual(ordem('me surpreenda'), ['Martini', 'Quentão']);
  assert.deepEqual(ordem('bebida quente'), ['Quentão', 'Martini']);
});

test('o nome da força diz o que foi pedido', () => {
  const nomes = (forca, pedido) => {
    const { cumpre, falta } = ordenar(criar('Teste', 'doce', forca, [], [1, 0]), pedido);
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
