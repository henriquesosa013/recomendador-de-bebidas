import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarDescricao } from '../src/utils/descricao.js';

const mojito = { docura: 'pouco doce', sensacoes: ['borbulhante', 'refrescante', 'mentolada'], origens: {}, ingredientesPt: ['hortelã', 'rum', 'limão'] };
const validar = (descricao, perfil = mojito) => validarDescricao(JSON.stringify({ descricao }), perfil);

test('aceita descrição que só cita o que a bebida tem', () => {
  const texto = 'Refrescante e com bolhas, com hortelã e um toque de limão.';
  assert.equal(validar(texto), texto);
});

test('rejeita sabor ou sensação inventada', () => {
  assert.throws(() => validar('Refrescante, com hortelã e um toque de pimenta no final.'), /pimenta/);
  assert.throws(() => validar('Uma bebida cremosa e suave, com bastante hortelã fresca.'), /cremos/);
});

test('rejeita chamar de doce uma bebida nada doce', () => {
  const seca = { docura: 'nada doce', sensacoes: ['forte'], origens: {}, ingredientesPt: ['gin'] };
  assert.throws(() => validar('Forte e doce, com o gin em primeiro plano na boca.', seca));
  assert.ok(validar('Forte e nada doce, com o gin em primeiro plano na boca.', seca));
});

test('rejeita resposta inválida', () => {
  for (const texto of ['', 'null', '{"descricao": "cort', '{"descricao": "Curta."}']) {
    assert.throws(() => validarDescricao(texto, mojito));
  }
});

test('rejeita chamar de seca uma bebida doce', () => {
  const doce = { docura: 'muito doce', sensacoes: ['cremosa'], origens: {}, ingredientesPt: ['licor de cacau', 'vermute seco'] };
  assert.throws(() => validar('Cremosa e muito doce, mas com um final seco na boca.', doce));
  assert.ok(validar('Cremosa e muito doce, com um fundo de vermute seco na boca.', doce));
});

test('rejeita ligar a sensação ao ingrediente errado', () => {
  const clover = {
    docura: 'pouco doce',
    sensacoes: ['ácida', 'aveludada'],
    origens: { doçura: ['xarope de frutas vermelhas'], ácida: ['limão'], aveludada: ['clara de ovo'] },
    ingredientesPt: ['gin', 'limão', 'xarope de frutas vermelhas', 'clara de ovo'],
  };
  assert.throws(() => validar('Aveludada, com um toque ácido da clara de ovo e gin.', clover), /ligação errada/);
  assert.throws(() => validar('Fresca e aveludada, com a doçura do limão no final.', clover), /ligação errada/);
  assert.ok(validar('Aveludada, com a acidez do limão e a doçura do xarope.', clover));
});

test('"dia quente" fala do clima, não da bebida', () => {
  assert.ok(validar('Com hortelã e limão, é ótima para um dia quente.'));
  assert.throws(() => validar('Uma bebida quente, com hortelã e um toque de limão.'), /quente/);
});

test('rejeita texto ruim e chamar de doce uma bebida pouco doce', () => {
  assert.throws(() => validar('Fora doce, com hortelã e um toque refrescante de limão.'), /texto ruim/);
  assert.throws(() => validar('Refrescante, com hortelã e um dash de limão para equilibrar.'), /texto ruim/);
  assert.throws(() => validar('Doce e refrescante, com hortelã e um toque de limão.'), /pouco doce/);
  assert.ok(validar('Refrescante e mentolada, com o limão e doce do açúcar no fim.'));
});

test('aceita "sem qualquer doçura" em bebida nada doce', () => {
  const seca = { docura: 'nada doce', sensacoes: ['herbal'], origens: {}, ingredientesPt: ['anis'] };
  assert.ok(validar('Leve e herbácea, com notas de anis, sem qualquer doçura.', seca));
});
