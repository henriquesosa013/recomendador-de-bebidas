import { test } from 'node:test';
import assert from 'node:assert/strict';
import { interpretarPedido } from '../src/utils/interpretar-pedido.js';

const SECAS = ['nada doce', 'pouco doce'];
const DOCES = ['doce', 'muito doce'];

test('a expressão maior vence a menor', () => {
  const pedido = interpretarPedido('quero algo nada muito doce e forte');
  assert.deepEqual(pedido.docura, SECAS);
  assert.deepEqual(pedido.forca, ['forte']);
  assert.equal(pedido.expressoes.length, 2);
});

test('entende negações', () => {
  for (const texto of ['pouco doce', 'não quero algo doce', 'sem ser muito doce', 'nada muito doce', 'quase nada doce']) {
    assert.deepEqual(interpretarPedido(texto).docura, SECAS, texto);
  }
  assert.deepEqual(interpretarPedido('não gosto de café').evita, ['café']);
});

test('negação total de doçura só aceita bebida nada doce', () => {
  for (const texto of ['nada doce', 'sem doçura', 'sem açúcar', 'zero açúcar', 'nada de açúcar', 'seco']) {
    assert.deepEqual(interpretarPedido(texto).docura, ['nada doce'], texto);
  }
});

test('pouco álcool só aceita bebida fraca; "não muito forte" aceita também a média', () => {
  for (const texto of ['quero bebida com quase nada de alcool', 'pouco álcool', 'quase sem álcool', 'bem fraquinho', 'baixo teor alcoólico', 'leve']) {
    const { forca, semAlcool } = interpretarPedido(texto);
    assert.deepEqual([forca, semAlcool], [['fraco'], false], texto);
  }
  for (const texto of ['nada muito forte', 'sem ser forte', 'menos álcool']) {
    assert.deepEqual(interpretarPedido(texto).forca, ['fraco', 'médio'], texto);
  }
});

test('nenhum álcool sempre é sinalizado', () => {
  for (const texto of ['sem álcool', 'nada de álcool', 'zero álcool', 'nenhum álcool', 'algo não alcoólico', 'nada alcoólico']) {
    assert.equal(interpretarPedido(texto).semAlcool, true, texto);
  }
});

test('a negação não atravessa vírgula nem "e"', () => {
  assert.deepEqual(interpretarPedido('sem gás, doce').docura, DOCES);
  assert.deepEqual(interpretarPedido('sem gás e doce').docura, DOCES);
});

test('dia quente pede bebida gelada; bebida quente pede bebida quente', () => {
  assert.equal(interpretarPedido('pra um dia quente').quente, false);
  assert.equal(interpretarPedido('uma bebida quente').quente, true);
});

test('ignora gênero, plural, acento e maiúsculas', () => {
  assert.deepEqual(interpretarPedido('Bebidas CITRICAS').quer, ['cítrica']);
});

test('"alcoólico" não significa forte e "sem álcool" é sinalizado', () => {
  assert.equal(interpretarPedido('algo alcoólico e refrescante').forca, null);
  assert.equal(interpretarPedido('quero sem álcool').semAlcool, true);
});

test('pedido sem expressão conhecida não gera regra', () => {
  assert.deepEqual(interpretarPedido('me surpreenda').expressoes, []);
});

test('"baixo teor" depende do que vem depois', () => {
  for (const texto of ['baixo teor de álcool', 'baixo teor alcoólico', 'teor alcoólico baixo']) {
    assert.deepEqual(interpretarPedido(texto).forca, ['fraco'], texto);
  }
  const { docura, forca } = interpretarPedido('baixo teor de açúcar');
  assert.deepEqual([docura, forca], [SECAS, null]);
});

test('"quase" sem álcool pede bebida fraca, e não o aviso', () => {
  for (const texto of ['quase nada alcoólico', 'quase não alcoólico', 'quase sem nada de álcool']) {
    const { forca, semAlcool } = interpretarPedido(texto);
    assert.deepEqual([forca, semAlcool], [['fraco'], false], texto);
  }
});

test('negar "fraco" aceita a média e a forte', () => {
  for (const texto of ['nem muito fraco', 'nem tão leve', 'não muito fraco']) {
    assert.deepEqual(interpretarPedido(texto).forca, ['médio', 'forte'], texto);
  }
});

test('duas forças no pedido: vale o que elas têm em comum, ou a última', () => {
  assert.deepEqual(interpretarPedido('não muito forte nem muito fraco').forca, ['médio']);
  assert.deepEqual(interpretarPedido('nem tão fraco nem tão forte').forca, ['médio']);
  assert.deepEqual(interpretarPedido('leve, não muito forte').forca, ['fraco']);
  assert.deepEqual(interpretarPedido('leve ou forte').forca, ['forte']);
});

test('"leve toque" fala do sabor, não da força', () => {
  for (const texto of ['leve toque de limão', 'um toque leve de limão']) {
    const { forca, quer } = interpretarPedido(texto);
    assert.deepEqual([forca, quer], [null, ['cítrica']], texto);
  }
  assert.deepEqual(interpretarPedido('algo leve').forca, ['fraco']);
});

test('reconhece o destilado e a recusa dele', () => {
  for (const texto of ['drink de whisky', 'com uísque', 'algo com bourbon']) {
    assert.deepEqual(interpretarPedido(texto).leva, ['uísque'], texto);
  }
  assert.deepEqual(interpretarPedido('não gosto de cachaça').naoLeva, ['cachaça']);
  const { leva, naoLeva } = interpretarPedido('com vodca e sem gin');
  assert.deepEqual([leva, naoLeva], [['vodka'], ['gin']]);
});

const destiladosDe = (texto) => {
  const { leva, naoLeva } = interpretarPedido(texto);
  return [leva, naoLeva];
};

test('a recusa vale para a lista toda de destilados', () => {
  for (const texto of ['sem gin ou vodka', 'sem gin e vodka', 'não gosto de gin, vodka', 'nem gin nem vodka']) {
    assert.deepEqual(destiladosDe(texto), [[], ['gin', 'vodka']], texto);
  }
  assert.deepEqual(destiladosDe('sem gin, vodka ou rum'), [[], ['gin', 'vodka', 'rum']]);
});

test('a recusa para quando começa outro pedido', () => {
  for (const texto of ['sem gin e com vodka', 'sem gin, um drink de vodka', 'sem gin, prefiro vodka', 'sem gin, mas com vodka', 'sem gin. Quero vodka']) {
    assert.deepEqual(destiladosDe(texto), [['vodka'], ['gin']], texto);
  }
  assert.deepEqual(interpretarPedido('sem gin e doce').docura, DOCES);
});

test('entende outras formas de recusar', () => {
  for (const inicio of [
    'não bebo', 'não tomo', 'não curto', 'não suporto', 'não posso beber', 'não gosto muito de', 'nada de', 'nunca bebo',
    'detesto', 'odeio', 'evitar', 'exceto', 'tudo menos', 'qualquer coisa menos', 'sou alérgico a', 'tenho alergia ao',
    'algo que não leve', 'sem um pingo de',
  ]) {
    assert.deepEqual(destiladosDe(`${inicio} gin`), [[], ['gin']], inicio);
  }
  assert.deepEqual(interpretarPedido('detesto café').evita, ['café']);
});

test('pedir pouco de um destilado não é recusar', () => {
  assert.deepEqual(destiladosDe('um pouco de gin'), [['gin'], []]);
  for (const texto of ['não muito gin', 'menos gin', 'quase nada de gin']) assert.deepEqual(destiladosDe(texto), [[], []], texto);
});

test('"pingo" não é pinga e "rumo" não é rum', () => {
  assert.deepEqual(destiladosDe('algo doce com um pingo de limão, rumo à praia'), [[], []]);
  assert.deepEqual(destiladosDe('um drink com pinga'), [['cachaça'], []]);
});
