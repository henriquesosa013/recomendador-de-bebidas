import { test } from 'node:test';
import assert from 'node:assert/strict';
import { montarReceita, traduzirIngrediente, traduzirPreparo, traduzirQuantidade } from '../src/utils/receita-pt.js';

test('converte quantidades para medidas em português', () => {
  const casos = [
    ['4.5 cl', 'Gin', '45 ml'], ['0.75 cl', 'Gin', '7,5 ml'], ['0.125 cl', 'Gin', '1,25 ml'], ['1 dash', 'Bitters', '1 dash'],
    ['4 drop', 'Bitters', '4 gotas'], ['14 fresh', 'Mint leaves', '14 folhas'], ['1⁄2 fresh', 'Lime', '1/2 un.'],
    ['1 1⁄2 fresh', 'Passion fruit', '1 1/2 un.'], ['2 dash dash', 'Bitters', '2 dashes'],
    ['Top up with', 'Soda', 'completar'], ['Float', 'Cream', 'por cima'],
  ];
  for (const [quantidade, nome, esperado] of casos) assert.equal(traduzirQuantidade(quantidade, nome), esperado, quantidade);
});

test('mostra o nome original só quando o português é amplo demais', () => {
  const blue = traduzirIngrediente({ quantidade: '3 cl', nome: 'De Kuyper Blue Curaçao (25% alc./vol.)' });
  assert.deepEqual([blue.nome, blue.original], ['curaçao azul', null]);
  assert.equal(traduzirIngrediente({ quantidade: '2 cl', nome: 'Montenegro amaro' }).original, 'Montenegro amaro');
  assert.equal(traduzirIngrediente({ quantidade: '6 cl', nome: 'Rutte Dry Gin' }).original, null);
});

test('a receita usa o nome exato, não o grupo do cadastro', () => {
  const nomePt = (nome) => traduzirIngrediente({ quantidade: '1 cl', nome }).nome;
  assert.equal(nomePt('BarSol Mosto Verde Italia Pisco'), 'pisco');
  assert.equal(nomePt('Sugar syrup (65.0°brix)'), 'xarope de açúcar');
  assert.equal(nomePt('Raspberry (framboise) sugar syrup'), 'xarope de framboesa');
  assert.equal(nomePt('Butterscotch liqueur'), 'licor de caramelo butterscotch');
  assert.equal(nomePt('Lemon-lime soda'), 'refrigerante de limão');
  assert.equal(nomePt('Clear apple juice'), 'suco de maçã');
  assert.equal(nomePt('Pineapple juice (fresh)'), 'suco de abacaxi');
  assert.equal(nomePt('Boiling water'), 'água fervente');
});

test('traduz o preparo frase por frase', () => {
  assert.deepEqual(traduzirPreparo('SHAKE first 3 ingredients with ice and strain into ice-filled glass. TOP with soda and briefly stir.'), [
    'Bata os 3 primeiros ingredientes com gelo.', 'Coe para um copo com gelo.', 'Complete com água com gás e mexa de leve.',
  ]);
});

test('frase desconhecida não gera preparo pela metade', () => {
  assert.equal(traduzirPreparo('SHAKE all ingredients with ice and strain into chilled glass. Set it on fire.'), null);
  assert.equal(traduzirPreparo('SHAKE all ingredients with ice and strain into chilled glass. TOP with motor oil.'), null);
});

test('o texto escrito à mão tem prioridade', () => {
  const receita = montarReceita({ ingredientes: [], preparo: 'Set it on fire.', preparoPt: ['Mexa.'] });
  assert.deepEqual(receita.preparo, ['Mexa.']);
  assert.deepEqual(montarReceita({ ingredientes: [], preparo: 'Set it on fire.' }).preparo, []);
});
