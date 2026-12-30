import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { criarApp } from '../src/app.js';
import { ErroOllama } from '../src/servicos/ollama.js';
import { ErroQdrant } from '../src/servicos/qdrant.js';

let servidor;
let url;

before(async () => {
  const recomendarFalso = async (pedido) => {
    if (pedido === 'ollama fora') throw new ErroOllama('fora do ar');
    if (pedido === 'qdrant fora') throw new ErroQdrant('fora do ar');
    if (pedido === 'bug') throw new Error('detalhe interno');
    return { pedido, recomendacoes: [] };
  };
  servidor = criarApp(recomendarFalso, { limitePorMinuto: 100 }).listen(0, '127.0.0.1');
  await new Promise((pronto) => servidor.once('listening', pronto));
  url = `http://127.0.0.1:${servidor.address().port}`;
});
after(() => servidor.close());

const enviar = (corpo) =>
  fetch(`${url}/recomendar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof corpo === 'string' ? corpo : JSON.stringify(corpo),
  });

test('responde a um pedido válido', async () => {
  const resposta = await enviar({ pedido: '  algo doce  ' });
  assert.equal(resposta.status, 200);
  assert.equal((await resposta.json()).pedido, 'algo doce');
});

test('rejeita pedidos inválidos com 400', async () => {
  for (const corpo of [{}, { pedido: '' }, { pedido: 123 }, { pedido: 'a'.repeat(301) }, '{quebrado']) {
    assert.equal((await enviar(corpo)).status, 400, JSON.stringify(corpo).slice(0, 40));
  }
});

test('responde 503 sem Ollama ou Qdrant e 500 sem vazar detalhes', async (t) => {
  t.mock.method(console, 'error', () => {});
  assert.equal((await enviar({ pedido: 'ollama fora' })).status, 503);
  const semQdrant = await enviar({ pedido: 'qdrant fora' });
  assert.equal(semQdrant.status, 503);
  assert.match((await semQdrant.json()).erro, /Qdrant/);
  const erro = await enviar({ pedido: 'bug' });
  assert.equal(erro.status, 500);
  assert.ok(!(await erro.text()).includes('detalhe interno'));
});

test('responde 404 em rota desconhecida', async () => {
  assert.equal((await fetch(`${url}/outra`)).status, 404);
});

test('entrega a página do front', async () => {
  const resposta = await fetch(url);
  assert.equal(resposta.status, 200);
  assert.match(await resposta.text(), /id="formulario"/);
});
