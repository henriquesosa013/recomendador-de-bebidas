import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { contarAcertos, encontrarTitulosErrados } from '../src/utils/gabarito.js';

test('conta só os acertos dentro do topo', () => {
  const encontradas = ['Mojito', 'Negroni', 'Daiquiri', 'Southside', 'Zombie'];
  const certas = ['Mojito', 'Southside', 'Mint Julep', 'Tequila Smash'];
  assert.deepEqual(contarAcertos(encontradas, certas, 3), { acertos: 1, maximo: 3 });
  assert.deepEqual(contarAcertos(encontradas, certas, 5), { acertos: 2, maximo: 4 });
});

test('aponta título do gabarito que não existe na base', () => {
  const gabarito = [{ pedido: 'a', certas: ['Mojito', 'Mojitoo'] }, { pedido: 'b', certas: [] }];
  assert.deepEqual(encontrarTitulosErrados(gabarito, [{ titulo: 'Mojito' }]), ['Mojitoo']);
});

test('o gabarito tem 20 pedidos diferentes, sem bebida repetida em cada um', async () => {
  const gabarito = JSON.parse(await readFile(new URL('gabarito.json', import.meta.url), 'utf8'));
  assert.equal(new Set(gabarito.map(({ pedido }) => pedido)).size, 20);
  for (const { pedido, certas } of gabarito) assert.equal(new Set(certas).size, certas.length, pedido);
});
