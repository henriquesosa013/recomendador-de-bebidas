import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conferirContradicoes } from '../src/utils/contradicoes.js';

const bebida = { cumpre: ['refrescante'], falta: ['doce'], ingredientesPt: ['gin', 'vermute doce'] };
const conferir = (motivo, mudancas) => conferirContradicoes(motivo, { ...bebida, ...mudancas });

test('aceita texto que respeita os fatos', () => {
  conferir('Refrescante, mas não é doce.');
  conferir('O vermute doce acompanha o gin nesta bebida refrescante.');
  conferir('Não só refrescante, também tem bastante gin.');
  conferir('Não é quente, é refrescante.');
  conferir('Nada muito pesado e refrescante.');
});

test('recusa negar o que a bebida cumpre', () => {
  assert.throws(() => conferir('Embora não seja refrescante, tem gin.'), /negou "refrescante"/);
  assert.throws(() => conferir('É um drink pouco refrescante.'), /negou/);
  assert.throws(() => conferir('Não combina com um dia quente.', { falta: [] }), /não combina/);
});

test('recusa afirmar o que falta', () => {
  assert.throws(() => conferir('Refrescante e bem doce.'), /afirmou "doce"/);
});

test('confere o teor médio mesmo escrito de outro jeito', () => {
  const cumpre = { cumpre: ['teor médio'], falta: [] };
  const falta = { cumpre: [], falta: ['teor médio'] };
  conferir('Tem teor alcoólico médio e muito gin.', cumpre);
  assert.throws(() => conferir('Não tem teor alcoólico médio.', cumpre), /negou "teor médio"/);
  assert.throws(() => conferir('Tem teor alcoólico médio e muito gin.', falta), /afirmou "teor médio"/);
});

test('"sem ser leve" não reprova texto correto', () => {
  conferir('O gin dá presença, nada leve.', { cumpre: ['sem ser leve'], falta: [] });
  conferir('Bem leve, com gin.', { cumpre: [], falta: ['sem ser leve'] });
});
