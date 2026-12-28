import { test } from 'node:test';
import assert from 'node:assert/strict';
import { converterIngredientes } from '../src/utils/ingredientes.js';

test('converte uma lista simples', () => {
  assert.deepEqual(converterIngredientes("[['4.5 cl', 'Dry Gin'], ['2 dash', 'Bitters']]"), [
    { quantidade: '4.5 cl', nome: 'Dry Gin' },
    { quantidade: '2 dash', nome: 'Bitters' },
  ]);
});

test('aceita apóstrofo dentro do nome', () => {
  const [ingrediente] = converterIngredientes(`[['1 cl', "Gordon's Gin"]]`);
  assert.equal(ingrediente.nome, "Gordon's Gin");
});

test('aceita colchetes, vírgulas e escapes dentro do nome', () => {
  const [ingrediente] = converterIngredientes(String.raw`[['1 cl', 'Rum [aged], it\'s caf\xe9']]`);
  assert.equal(ingrediente.nome, "Rum [aged], it's café");
});

test('trata quantidade ausente como null', () => {
  const [ingrediente] = converterIngredientes("[[None, 'Ice']]");
  assert.equal(ingrediente.quantidade, null);
});

test('rejeita formatos inválidos', () => {
  const invalidos = ['', '[]', 'texto', "[['1 cl', 'Gin'", "[['1 cl']]", "[['1 cl', '']]", "[['1 cl', 'Gin']] x"];
  for (const texto of invalidos) {
    assert.throws(() => converterIngredientes(texto), undefined, `deveria rejeitar: ${texto}`);
  }
});
