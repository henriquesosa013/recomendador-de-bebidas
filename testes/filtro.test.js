import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resumirDestilados } from '../src/utils/destilados.js';
import { montarFiltro } from '../src/utils/filtro.js';
import { interpretarPedido } from '../src/utils/interpretar-pedido.js';

const filtrar = (pedido, opcoes) => montarFiltro(interpretarPedido(pedido), opcoes);

test('gostos não viram filtro', () => {
  assert.equal(filtrar('algo doce, quente, cremoso e sem café'), undefined);
});

test('cada exigência vai para o seu campo', () => {
  assert.deepEqual(filtrar('forte, com vodka e sem gin'), {
    must: [{ key: 'forca', match: { any: ['forte'] } }, { key: 'doses', match: { any: ['vodka'] } }],
    must_not: [{ key: 'contem', match: { any: ['gin'] } }],
  });
});

test('quem cita dois destilados aceita qualquer um, e recusar dois recusa os dois', () => {
  assert.deepEqual(filtrar('com gin ou vodka, talvez gin').must, [{ key: 'doses', match: { any: ['gin', 'vodka'] } }]);
  assert.deepEqual(filtrar('sem gin nem rum').must_not, [{ key: 'contem', match: { any: ['gin', 'rum'] } }]);
});

test('dá para tirar a força e o destilado pedido, mas não a recusa', () => {
  const tudoFora = { semForca: true, semLeva: true };
  assert.deepEqual(filtrar('forte, com vodka e sem gin', { semForca: true }).must, [{ key: 'doses', match: { any: ['vodka'] } }]);
  assert.deepEqual(filtrar('forte, com vodka e sem gin', tudoFora), { must: [], must_not: [{ key: 'contem', match: { any: ['gin'] } }] });
  assert.equal(filtrar('forte, com vodka', tudoFora), undefined);
});

test('"contem" inclui um toque e licor; "doses" só quem passa de 2 cl', () => {
  const ingredientes = [
    { quantidade: '5 cl', nome: 'Rutte Dry Gin' },
    { quantidade: '0.5 cl', nome: "Dewar's 12 Year Old Scotch whisky" },
    { quantidade: '3 cl', nome: 'Koko Kanu coconut rum' },
  ];
  assert.deepEqual(resumirDestilados(ingredientes), { contem: ['uísque', 'gin', 'rum'], doses: ['gin'] });
});
