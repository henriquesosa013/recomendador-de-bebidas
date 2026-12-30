import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CORTE_SEMELHANCA } from '../src/servicos/assunto.js';
import { recomendar } from '../src/servicos/recomendacao.js';

const negroni = {
  id: 1, titulo: 'Negroni Cocktail', docura: 'doce', forca: 'forte', sensacoes: ['amarga', 'forte'],
  origens: { doçura: [], amarga: ['aperitivo amargo'], forte: ['gin'] }, ingredientesPt: ['gin', 'aperitivo amargo'], ingredientes: [], preparo: '',
};
const MOTIVO = 'O gin chega forte e o aperitivo amargo deixa um final marcante.';

// Ollama e Qdrant falsos: o pedido tem a semelhança escolhida, e a LLM responde à pergunta com "ehBebida".
function simularServicos(t, { semelhanca, ehBebida }) {
  const chamadas = { assunto: 0, motivo: 0 };
  t.mock.method(globalThis, 'fetch', async (url, { body }) => {
    if (url.endsWith('/api/embed')) {
      return Response.json({ embeddings: [[1, 0]] });
    }
    if (url.endsWith('/points/query')) {
      const ponto = { id: negroni.id, score: semelhanca, payload: { ...negroni, contem: [], doses: [], modelo: 'bge-m3' } };
      return Response.json({ result: { points: [ponto] } });
    }
    const perguntaAssunto = 'bebida' in JSON.parse(body).format.properties;
    chamadas[perguntaAssunto ? 'assunto' : 'motivo']++;
    const content = JSON.stringify(perguntaAssunto ? { bebida: ehBebida } : { motivo: MOTIVO });
    return Response.json({ message: { content } });
  });
  return chamadas;
}

test('abaixo do corte devolve aviso sem chamar a LLM', async (t) => {
  const chamadas = simularServicos(t, { semelhanca: CORTE_SEMELHANCA - 0.01, ehBebida: true });
  const resposta = await recomendar([negroni], 'trocar o pneu');
  assert.deepEqual(resposta.recomendacoes, []);
  assert.match(resposta.aviso, /Não encontrei/);
  assert.deepEqual(chamadas, { assunto: 0, motivo: 0 });
});

test('acima do corte a LLM decide se é sobre bebida', async (t) => {
  const chamadas = simularServicos(t, { semelhanca: 0.49, ehBebida: false });
  assert.deepEqual((await recomendar([negroni], 'quero uma pizza')).recomendacoes, []);
  assert.deepEqual(chamadas, { assunto: 1, motivo: 0 });
});

test('pedido válido recebe recomendação', async (t) => {
  simularServicos(t, { semelhanca: 0.6, ehBebida: true });
  const resposta = await recomendar([negroni], 'me surpreenda');
  assert.equal(resposta.aviso, undefined);
  assert.equal(resposta.recomendacoes[0].motivo, MOTIVO);
});

test('bebida citada pelo nome não passa pelo corte nem pela pergunta', async (t) => {
  const chamadas = simularServicos(t, { semelhanca: 0.1, ehBebida: false });
  assert.equal((await recomendar([negroni], 'me vê um negroni')).recomendacoes.length, 1);
  assert.equal(chamadas.assunto, 0);
});
