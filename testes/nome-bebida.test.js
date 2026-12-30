import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encontrarPeloNome } from '../src/utils/nome-bebida.js';

const bebidas = [
  'Caipirinha', 'Mojito Cocktail', 'Royal Mojito', 'Gin & Tonic', "Bee's Knees", 'Hugo', 'Caribbean Piña Colada',
  "Margarita on-the-rocks (Difford's recipe)", 'Blue Velvet Margarita', 'Negroni Cocktail',
].map((titulo, id) => ({ id, titulo }));
const achar = (pedido, base = bebidas) => encontrarPeloNome(pedido, base).map(({ titulo }) => titulo);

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

test('nome que é palavra comum não conta como citação', () => {
  const base = [...bebidas, { id: 90, titulo: 'Maçã Cocktail' }, { id: 91, titulo: 'Gin Cocktail' }];
  assert.deepEqual(achar('algo com gin e sabor de maçã', base), []);
  assert.deepEqual(achar('gin tônica', base), ['Gin & Tonic']);
});

test('o apelido vence outra bebida de mesmo nome', () => {
  const base = [{ id: 90, titulo: 'Margarita (no added sugar)' }, ...bebidas];
  assert.deepEqual(achar('margarita', base), ["Margarita on-the-rocks (Difford's recipe)"]);
});

test('pedido por sensação não cita bebida', () => {
  for (const pedido of ['algo doce e forte', 'refrescante com hortelã', 'drink pra um dia quente', 'gin com limão']) {
    assert.deepEqual(achar(pedido), []);
  }
});

test('recusar calvados não cita o Calvados Cocktail', () => {
  const base = [...bebidas, { id: 90, titulo: 'Calvados Cocktail' }, { id: 91, titulo: 'Pisco Sour' }];
  assert.deepEqual(achar('não bebo calvados', base), []);
  assert.deepEqual(achar('um pisco sour', base), ['Pisco Sour']);
});
