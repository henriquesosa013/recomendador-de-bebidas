import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularPerfil } from '../src/utils/perfil.js';
import { completarSelecao, motivoDeExclusao, tituloBase } from '../src/utils/selecao.js';

const criar = (id, titulo, ...nomes) => {
  const receita = { id, titulo, preparo: '', ingredientes: nomes.map((nome) => ({ quantidade: '4 cl', nome })) };
  return { receita, perfil: calcularPerfil(receita) };
};
const excluir = ({ receita, perfil }) => motivoDeExclusao(receita, perfil);

test('exclui sem álcool e ingrediente desconhecido', () => {
  assert.equal(excluir(criar(1, 'Martini', 'Dry gin')), null);
  assert.equal(excluir(criar(2, 'Mojito (Non-alcoholic)', 'Rum')), 'sem álcool');
  assert.equal(excluir(criar(3, 'Limonada', 'Lemon juice', 'Aromatic bitters')), 'sem álcool');
  assert.equal(excluir(criar(4, 'Mistério', 'Dry gin', 'Special ingredient')), 'ingrediente fora do cadastro');
});

test('versões da mesma bebida têm o mesmo título base', () => {
  assert.equal(tituloBase("Mai Tai (Difford's recipe)"), tituloBase('Mai Tai Cocktail'));
});

test('mantém as fixas, pula repetidas e varia os perfis', () => {
  const fixa = criar(1, 'Daiquiri', 'Rum', 'Lime juice');
  const candidatas = [
    criar(2, 'Daiquiri (frozen)', 'Rum', 'Lime juice', 'Sugar syrup'), // mesmo nome
    criar(3, 'Outro nome', 'Rum', 'Lime juice'), // mesmos ingredientes
    criar(4, 'Seco A', 'Dry gin'),
    criar(5, 'Seco B', 'Vodka'),
    criar(7, 'Sem sensação', 'Fino sherry'),
    criar(6, 'Cremoso', 'Vodka', 'Cream', 'Coffee liqueur'),
  ];
  const titulos = completarSelecao([fixa], candidatas, 3).map(({ receita }) => receita.titulo);
  assert.equal(titulos.length, 3);
  assert.equal(titulos[0], 'Daiquiri');
  assert.ok(titulos.includes('Cremoso'));
  assert.equal(completarSelecao([fixa], candidatas, 99).length, 4);
});
