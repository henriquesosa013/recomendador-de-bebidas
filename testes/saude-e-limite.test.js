import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarApp } from '../src/app.js';
import { conferirOllama } from '../src/servicos/ollama.js';
import { conferirQdrant, ErroQdrant } from '../src/servicos/qdrant.js';

async function abrir(t, opcoes) {
  const servidor = criarApp(async (pedido) => ({ pedido, recomendacoes: [] }), opcoes).listen(0, '127.0.0.1');
  await new Promise((pronto) => servidor.once('listening', pronto));
  t.after(() => servidor.close());
  return `http://127.0.0.1:${servidor.address().port}`;
}
const bem = async () => {};
const mal = async () => { throw new Error('detalhe interno'); };

test('/health responde 200 com tudo certo', async (t) => {
  const resposta = await fetch(`${await abrir(t, { servicos: { ollama: bem, qdrant: bem } })}/health`);
  assert.equal(resposta.status, 200);
  assert.deepEqual(await resposta.json(), { status: 'ok', servicos: { ollama: 'ok', qdrant: 'ok' } });
});

test('/health responde 503 e diz qual serviço falhou, sem detalhes', async (t) => {
  const resposta = await fetch(`${await abrir(t, { servicos: { ollama: bem, qdrant: mal } })}/health`);
  assert.equal(resposta.status, 503);
  assert.deepEqual(await resposta.json(), { status: 'com problema', servicos: { ollama: 'ok', qdrant: 'fora do ar' } });
});

test('/health não espera para sempre', async (t) => {
  const url = await abrir(t, { servicos: { ollama: () => new Promise(() => {}) } });
  assert.equal((await fetch(`${url}/health`)).status, 503);
});

test('depois do limite responde 429, mas a página e o /health continuam', async (t) => {
  const url = await abrir(t, { limitePorMinuto: 2 });
  const pedir = () => fetch(`${url}/recomendar`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"pedido":"algo doce"}',
  });
  assert.deepEqual([(await pedir()).status, (await pedir()).status], [200, 200]);
  const barrado = await pedir();
  assert.equal(barrado.status, 429);
  assert.match((await barrado.json()).erro, /Espere um minuto/);
  assert.equal((await fetch(url)).status, 200);
  assert.equal((await fetch(`${url}/health`)).status, 200);
});

test('confere os modelos do Ollama e as bebidas do Qdrant', async (t) => {
  const responder = (corpo) => t.mock.method(globalThis, 'fetch', async () => Response.json(corpo));
  responder({ models: [{ name: 'bge-m3:latest' }, { name: 'qwen2.5:3b' }] });
  await conferirOllama();
  responder({ models: [{ name: 'bge-m3:latest' }] });
  await assert.rejects(conferirOllama(), /qwen2.5:3b/);
  responder({ result: { count: 1433 } });
  await conferirQdrant();
  responder({ result: { count: 0 } });
  await assert.rejects(conferirQdrant(), ErroQdrant);
});
