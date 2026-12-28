import { test } from 'node:test';
import assert from 'node:assert/strict';
import { corDaBebida, desenharCopo, tipoDoCopo } from '../public/desenho.js';

test('escolhe o desenho pelo copo da receita', () => {
  const casos = {
    'Coupe glass': 'coupe', 'Martini (small) glass': 'martini', 'Double old-fashioned': 'baixo',
    'Copper mug or Collins glass': 'caneca', 'Collins glass': 'alto', 'Copo novo': 'alto',
  };
  for (const [copo, tipo] of Object.entries(casos)) assert.equal(tipoDoCopo(copo), tipo, copo);
  assert.equal(tipoDoCopo(undefined), 'alto');
});

test('a cor vem do ingrediente que mais tinge', () => {
  const cor = (...ingredientes) => corDaBebida({ ingredientes });
  assert.equal(cor('vodka', 'creme de leite', 'café'), cor('café'));
  assert.notEqual(cor('gin', 'limão'), cor('gin', 'cranberry'));
  assert.match(cor('vodka'), /^#/);
});

test('mostra bolhas e vapor só quando a bebida tem', () => {
  const com = desenharCopo('alto', { sensacoes: ['borbulhante', 'quente'] });
  const sem = desenharCopo('alto');
  assert.ok(com.includes('<circle') && com.includes('vapor'));
  assert.ok(!sem.includes('<circle') && !sem.includes('vapor'));
});
