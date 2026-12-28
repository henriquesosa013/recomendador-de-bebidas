import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularOcasiao } from '../src/utils/ocasiao.js';
import { VERSOES } from '../src/utils/texto-embedding.js';

test('a ocasião sai do perfil', () => {
  assert.equal(calcularOcasiao({ sensacoes: ['quente'], forca: 'forte' }), 'noite fria');
  assert.equal(calcularOcasiao({ sensacoes: ['refrescante'], forca: 'fraco' }), 'praia, dia de calor');
  assert.equal(calcularOcasiao({ sensacoes: ['amarga'], forca: 'forte' }), 'beber devagar, à noite');
});

test('sem momento claro, fica sem ocasião', () => {
  assert.equal(calcularOcasiao({ sensacoes: ['refrescante'], forca: 'forte' }), null);
  assert.equal(calcularOcasiao({ sensacoes: ['frutada'], forca: 'médio' }), null);
});

test('a ocasião entra no texto do vetor só quando existe', () => {
  const bebida = { docura: 'doce', forca: 'fraco', sensacoes: ['quente'], ingredientesPt: ['rum'] };
  assert.match(VERSOES.perfil({ ...bebida, ocasiao: 'noite fria' }), /Ocasião: noite fria\.$/);
  assert.doesNotMatch(VERSOES.perfil({ ...bebida, ocasiao: null }), /Ocasião|null/);
});
