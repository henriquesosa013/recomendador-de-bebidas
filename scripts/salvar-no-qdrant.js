// Coloca as bebidas e os vetores delas no Qdrant. Apaga e recria a coleção a cada execução.
import { readFile } from 'node:fs/promises';
import { QdrantClient } from '@qdrant/js-client-rest';

const URL_QDRANT = process.env.QDRANT_URL ?? 'http://localhost:6333';
const COLECAO = 'bebidas';
const TAMANHO_LOTE = 100;

async function lerJson(nome) {
  return JSON.parse(await readFile(new URL(`../data/processado/${nome}`, import.meta.url), 'utf8'));
}

// Deixa o vetor com tamanho 1, mantendo a direção.
function normalizar(vetor) {
  const norma = Math.hypot(...vetor);
  if (!(norma > 0)) throw new Error('Vetor vazio ou inválido. Rode: npm run dados:embeddings');
  return vetor.map((valor) => valor / norma);
}

// O busca.js faz a média de duas semelhanças. A média dos dois vetores normalizados dá a
// mesma nota com um vetor só, desde que ela não seja normalizada de novo.
function juntarVetores({ perfil, descricao }) {
  const a = normalizar(perfil);
  const b = normalizar(descricao);
  return a.map((valor, i) => (valor + b[i]) / 2);
}

// Tudo é lido e montado antes de apagar a coleção: se faltar algum dado, a antiga continua lá.
const [bebidas, { dimensoes, itens }] = await Promise.all([lerJson('bebidas.json'), lerJson('embeddings.json')]);
const vetoresPorId = new Map(itens.map(({ id, vetores }) => [id, vetores]));
const pontos = bebidas.map((bebida) => {
  const vetores = vetoresPorId.get(bebida.id);
  if (!vetores) throw new Error(`${bebida.titulo} está sem vetor. Rode: npm run dados:embeddings`);
  return { id: bebida.id, vector: juntarVetores(vetores), payload: bebida };
});

const qdrant = new QdrantClient({ url: URL_QDRANT });
try {
  await qdrant.getCollections();
} catch (erro) {
  throw new Error(`Não consegui falar com o Qdrant em ${URL_QDRANT}. Rode: docker compose up -d`, { cause: erro });
}

await qdrant.deleteCollection(COLECAO);
await qdrant.createCollection(COLECAO, { vectors: { size: dimensoes, distance: 'Dot' } });

for (let inicio = 0; inicio < pontos.length; inicio += TAMANHO_LOTE) {
  const lote = pontos.slice(inicio, inicio + TAMANHO_LOTE);
  await qdrant.upsert(COLECAO, { wait: true, points: lote });
  console.log(`${inicio + lote.length} de ${pontos.length}`);
}

const { count } = await qdrant.count(COLECAO, { exact: true });
if (count !== pontos.length) throw new Error(`O Qdrant ficou com ${count} bebidas, mas eram ${pontos.length}`);
console.log(`\n${count} bebidas na coleção "${COLECAO}" do Qdrant`);
