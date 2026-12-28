import { test } from 'node:test';
import assert from 'node:assert/strict';
import { similaridadeCosseno } from '../src/utils/cosseno.js';

test('mede a direção, não o tamanho do vetor', () => {
  assert.ok(Math.abs(similaridadeCosseno([1, 2], [2, 4]) - 1) < 1e-9);
  assert.equal(similaridadeCosseno([1, 0], [0, 1]), 0);
  assert.equal(similaridadeCosseno([1, 0], [-1, 0]), -1);
});

test('trata vetor zerado e tamanhos diferentes', () => {
  assert.equal(similaridadeCosseno([0, 0], [1, 1]), 0);
  assert.throws(() => similaridadeCosseno([1], [1, 2]));
});
