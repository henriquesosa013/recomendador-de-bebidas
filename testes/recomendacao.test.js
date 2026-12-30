import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avisarFalta, validarMotivo } from '../src/servicos/recomendacao.js';

const mojito = {
  docura: 'pouco doce', sensacoes: ['mentolada'], origens: { mentolada: ['hortelã'] },
  ingredientesPt: ['rum', 'hortelã'], ingredientes: [], preparo: '', cumpre: ['mentolada'], falta: ['forte'],
};
const validar = (motivo) => validarMotivo(JSON.stringify({ motivo }), mojito);

test('aceita motivo correto', () => {
  const motivo = 'A hortelã deixa a bebida mentolada e fácil de beber.';
  assert.equal(validar(motivo), motivo);
});

test('recusa sabor inventado, sensação inventada e contradição', () => {
  assert.throws(() => validar('Combina com você pelo toque de pimenta e pela hortelã.'), /pimenta/);
  assert.throws(() => validar('A hortelã e o rum refrescam qualquer tarde de verão.'), /refresc/);
  assert.throws(() => validar('Tem rum e hortelã, mas não é uma bebida mentolada.'), /negou "mentolada"/);
  assert.throws(() => validar('Mentolada e bem forte, com bastante rum e hortelã.'), /afirmou "forte"/);
});

test('recusa resposta inválida', () => {
  for (const texto of ['', 'null', '{"motivo": 1}', '[]']) {
    assert.throws(() => validarMotivo(texto, mojito));
  }
});

test('o código avisa o que falta', () => {
  assert.equal(avisarFalta([]), '');
  assert.equal(avisarFalta(['forte', 'café']), ' Só um aviso: não é forte e não tem café.');
  assert.equal(avisarFalta(['sem ser cremosa']), ' Só um aviso: é cremosa.');
});

test('o aviso de destilado fica bem escrito', () => {
  assert.equal(avisarFalta(['leva uísque', 'forte']), ' Só um aviso: não leva uísque e não é forte.');
  assert.equal(avisarFalta(['leva uma dose de uísque']), ' Só um aviso: leva só um pouco de uísque.');
  assert.equal(avisarFalta(['não leva gin']), ' Só um aviso: leva gin.');
});

test('o aviso de força fica bem escrito', () => {
  assert.equal(avisarFalta(['teor médio']), ' Só um aviso: não tem teor médio.');
  assert.equal(avisarFalta(['sem ser leve']), ' Só um aviso: é leve.');
});
