import { test } from 'node:test';
import assert from 'node:assert/strict';
import { interpretarPedido } from '../src/utils/interpretar-pedido.js';

const SECAS = ['nada doce', 'pouco doce'];
const DOCES = ['doce', 'muito doce'];

test('a expressão maior vence a menor', () => {
  const pedido = interpretarPedido('quero algo nada muito doce e forte');
  assert.deepEqual(pedido.docura, SECAS);
  assert.deepEqual(pedido.forca, ['forte']);
  assert.equal(pedido.expressoes.length, 2);
});

test('entende negações', () => {
  for (const texto of ['sem doçura', 'pouco doce', 'não quero algo doce', 'sem ser muito doce', 'sem açúcar']) {
    assert.deepEqual(interpretarPedido(texto).docura, SECAS, texto);
  }
  assert.deepEqual(interpretarPedido('não gosto de café').evita, ['café']);
});

test('a negação não atravessa vírgula nem "e"', () => {
  assert.deepEqual(interpretarPedido('sem gás, doce').docura, DOCES);
  assert.deepEqual(interpretarPedido('sem gás e doce').docura, DOCES);
});

test('dia quente pede bebida gelada; bebida quente pede bebida quente', () => {
  assert.equal(interpretarPedido('pra um dia quente').quente, false);
  assert.equal(interpretarPedido('uma bebida quente').quente, true);
});

test('ignora gênero, plural, acento e maiúsculas', () => {
  assert.deepEqual(interpretarPedido('Bebidas CITRICAS').quer, ['cítrica']);
});

test('"alcoólico" não significa forte e "sem álcool" é sinalizado', () => {
  assert.equal(interpretarPedido('algo alcoólico e refrescante').forca, null);
  assert.equal(interpretarPedido('quero sem álcool').semAlcool, true);
});

test('pedido sem expressão conhecida não gera regra', () => {
  assert.deepEqual(interpretarPedido('me surpreenda').expressoes, []);
});
