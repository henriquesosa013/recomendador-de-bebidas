import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buscarNoCadastro } from '../src/cadastro/ingredientes.js';
import { calcularPerfil, converterParaCl } from '../src/utils/perfil.js';

const bebida = (...pares) => ({
  preparo: 'SHAKE with ice and strain.',
  ingredientes: pares.map(([quantidade, nome]) => ({ quantidade, nome })),
});

test('reconhece o tipo sem depender da marca', () => {
  const casos = {
    'Rutte Dry Gin': 'gin',
    'Ginger liqueur': 'licor de gengibre',
    'Lime juice (freshly squeezed)': 'limão',
    'Giffard Crème de Mûre liqueur': 'licor de amora',
    'Bittersweet orange-red aperitivo': 'aperitivo de laranja amarga',
    'Angostura Aromatic Bitters': 'bitter aromático',
    'Hot pepper sauce (red)': 'pimenta',
  };
  for (const [nome, tipo] of Object.entries(casos)) assert.equal(buscarNoCadastro(nome)?.nome, tipo, nome);
  assert.equal(buscarNoCadastro('*Special ingredient #1 (see above)'), null);
});

test('converte quantidades para cl', () => {
  assert.equal(converterParaCl('4.5 cl'), 4.5);
  assert.equal(converterParaCl('1⁄2 fresh', 3), 1.5);
  assert.equal(converterParaCl('Top up with'), 6);
});

test('diferencia bebida seca de bebida muito doce', () => {
  assert.equal(calcularPerfil(bebida(['6 cl', 'Gin'], ['1 cl', 'Dry vermouth'])).docura, 'nada doce');
  const sobremesa = calcularPerfil(
    bebida(['3 cl', 'Crème de menthe'], ['3 cl', 'White crème de cacao'], ['3 cl', 'Single cream']),
  );
  assert.equal(sobremesa.docura, 'muito doce');
  assert.deepEqual(sobremesa.sensacoes, ['cremosa', 'chocolate', 'mentolada']);
});

test('avisa quais ingredientes não conhece', () => {
  assert.deepEqual(calcularPerfil(bebida(['1 cl', 'Xyz'])).desconhecidos, ['Xyz']);
});

test('informa de qual ingrediente vem cada sensação', () => {
  const { origens } = calcularPerfil(
    bebida(['6 cl', 'Gin'], ['1.5 cl', 'Lemon juice'], ['1.5 cl', 'Raspberry sugar syrup'], ['1.5 cl', 'Egg white']),
  );
  assert.deepEqual(origens.ácida, ['limão']);
  assert.deepEqual(origens.aveludada, ['clara de ovo']);
  assert.deepEqual(origens.doçura, ['xarope de frutas vermelhas']);
});

test('classifica a força alcoólica', () => {
  assert.equal(calcularPerfil(bebida(['6 cl', 'Gin'], ['1 cl', 'Dry vermouth'])).forca, 'forte');
  assert.equal(calcularPerfil(bebida(['5 cl', 'Gin'], ['5 cl', 'Lemon juice'], ['3 cl', 'Sugar syrup'])).forca, 'médio');
  assert.equal(calcularPerfil(bebida(['3 cl', 'Gin'], ['15 cl', 'Tonic water'])).forca, 'fraco');
});
