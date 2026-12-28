import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buscarNoCadastro } from '../src/cadastro/ingredientes.js';
import { calcularPerfil, converterParaCl } from '../src/utils/perfil.js';

// Nomes reais do banco que já foram confundidos com outra coisa.
const NOMES_QUE_ENGANAM = {
  'Don Julio Blanco 100% agave tequila': 'tequila',
  'Cream sherry': 'jerez doce',
  'Bols Butterscotch liqueur': 'licor de caramelo',
  'Honey flavoured vodka': 'vodka',
  'Mozart Chocolate Vodka': 'vodka de chocolate',
  'Pineapple rum': 'rum de abacaxi',
  'Skrewball Peanut Butter Whiskey': 'uísque com amendoim',
  'The Botanist Islay Dry Gin': 'gin',
  'Port Charlotte Scottish Barley Heavily Peated Islay Single Malt Scotch Whisky': 'uísque turfado',
  'Glenmorangie Nectar D’or 15 Year Old Highland Single Malt Whisky': 'uísque',
  'Cardamom sugar syrup': 'xarope de especiarias',
  'Rosemary sugar syrup': 'xarope de ervas',
  'Groseille syrup': 'xarope de frutas',
  'Condensed milk': 'leite condensado',
  Peach: 'pêssego',
  'Rutte Sloe Gin': 'licor de fruta',
  'Ginger beer': 'refrigerante de gengibre',
  'Italian red bitter liqueur': 'aperitivo amargo',
};

test('não confunde nomes que enganam', () => {
  for (const [nome, esperado] of Object.entries(NOMES_QUE_ENGANAM)) {
    assert.equal(buscarNoCadastro(nome)?.nome, esperado, nome);
  }
});

test('converte fração mista e medidas de cozinha', () => {
  assert.equal(converterParaCl('1 1⁄2 fresh', 2), 3);
  assert.equal(converterParaCl('1⁄2 fresh', 3), 1.5);
  assert.equal(converterParaCl('2 scoop'), 8);
});

test('leite condensado adoça e sal na borda não dilui', () => {
  const perfil = (...itens) =>
    calcularPerfil({ preparo: '', ingredientes: itens.map(([quantidade, nome]) => ({ quantidade, nome })) });
  assert.equal(perfil(['5 cl', 'Cachaça'], ['3 cl', 'Condensed milk']).docura, 'muito doce');
  const semSal = perfil(['6 cl', 'Tequila']);
  assert.equal(perfil(['6 cl', 'Tequila'], ['1 cupful', 'Salt']).forca, semSal.forca);
});
