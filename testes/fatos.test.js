import { test } from 'node:test';
import assert from 'node:assert/strict';
import { serveQuente, temGas } from '../src/utils/fatos.js';

const bebida = (preparo, ...nomes) => ({ preparo, ingredientes: nomes.map((nome) => ({ nome })) });

test('reconhece bebida quente', () => {
  assert.equal(serveQuente(bebida('POUR into glass and stir.', 'Boiling water')), true);
  assert.equal(serveQuente(bebida('SHAKE with ice and strain.', 'Espresso coffee (hot)')), false);
  assert.equal(serveQuente(bebida('Stir and serve.', 'Hot pepper sauce (red)')), false);
});

test('reconhece bebida com gás', () => {
  assert.equal(temGas(bebida('', 'Gin', 'Thomas Henry Soda Water')), true);
  assert.equal(temGas(bebida('', 'Ginger liqueur', 'Lime juice')), false);
});

test('aviso de copo quente não deixa a bebida quente', () => {
  const bebida = { ingredientes: [], preparo: 'Flambé and then extinguish flame. Beware of hot glass rim.' };
  assert.equal(serveQuente(bebida), false);
});

test('reconhece preparo gelado em português', () => {
  const preparo = 'BATER todos os ingredientes com gelo e coar para um copo gelado.';
  assert.equal(serveQuente(bebida(preparo, 'Espresso coffee (freshly made & hot)')), false);
});
