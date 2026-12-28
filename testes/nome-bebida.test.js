import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encontrarPeloNome } from '../src/utils/nome-bebida.js';

const bebidas = [
  'Caipirinha', 'Mojito Cocktail', 'Royal Mojito', 'Gin & Tonic', "Bee's Knees", 'Hugo', 'Caribbean Piña Colada',
  "Margarita on-the-rocks (Difford's recipe)", 'Blue Velvet Margarita', 'Negroni Cocktail',
].map((titulo, id) => ({ id, titulo }));
const achar = (pedido) => encontrarPeloNome(pedido, bebidas).map(({ titulo }) => titulo);

test('acha a bebida pelo nome, mesmo no plural, sem acento ou por apelido', () => {
  assert.deepEqual(achar('Quero uma caipirinha!'), ['Caipirinha']);
  assert.deepEqual(achar('duas caipirinhas'), ['Caipirinha']);
  assert.deepEqual(achar('um gin tônica'), ['Gin & Tonic']);
  assert.deepEqual(achar('PIÑA COLADA'), ['Caribbean Piña Colada']);
  assert.deepEqual(achar('margarita'), ["Margarita on-the-rocks (Difford's recipe)"]);
  assert.deepEqual(achar('bees knees'), ["Bee's Knees"]);
});

test('o nome mais completo vence', () => {
  assert.deepEqual(achar('royal mojito'), ['Royal Mojito']);
  assert.deepEqual(achar('mojito ou negroni').sort(), ['Mojito Cocktail', 'Negroni Cocktail']);
});

test('pedido por sensação não cita bebida', () => {
  for (const pedido of ['algo doce e forte', 'refrescante com hortelã', 'drink pra um dia quente', 'gin com limão']) {
    assert.deepEqual(achar(pedido), []);
  }
});
