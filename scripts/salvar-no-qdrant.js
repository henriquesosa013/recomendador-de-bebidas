// Coloca as bebidas e os vetores delas no Qdrant. Apaga e recria a coleção a cada execução.
import { COLECAO, explicarFalha, qdrant } from '../src/servicos/qdrant.js';
import { lerJson, lerPreparos } from '../src/utils/dados.js';
import { resumirDestilados } from '../src/utils/destilados.js';

const TAMANHO_LOTE = 100;
// Os campos usados no filtro da busca. O índice evita ler bebida por bebida.
const CAMPOS_DO_FILTRO = ['forca', 'contem', 'doses'];

// Deixa o vetor com tamanho 1, mantendo a direção.
function normalizar(vetor) {
  const norma = Math.hypot(...vetor);
  if (!(norma > 0)) throw new Error('Vetor vazio ou inválido. Rode: npm run dados:embeddings');
  return vetor.map((valor) => valor / norma);
}

// A nota de uma bebida é a média da semelhança com o perfil e com a descrição. A média dos dois
// vetores normalizados dá essa nota com um vetor só, desde que não seja normalizada de novo.
function juntarVetores({ perfil, descricao }) {
  const a = normalizar(perfil);
  const b = normalizar(descricao);
  return a.map((valor, i) => (valor + b[i]) / 2);
}

// Tudo é lido e montado antes de apagar a coleção: se faltar algum dado, a antiga continua lá.
const [bebidas, { modelo, dimensoes, itens }, preparos] = await Promise.all([
  lerJson('bebidas.json'),
  lerJson('embeddings.json'),
  lerPreparos(),
]);
const vetoresPorId = new Map(itens.map(({ id, vetores }) => [id, vetores]));
const pontos = bebidas.map((bebida) => {
  const vetores = vetoresPorId.get(bebida.id);
  if (!vetores) throw new Error(`${bebida.titulo} está sem vetor. Rode: npm run dados:embeddings`);
  // O modelo vai junto para a busca recusar vetores de outro modelo.
  const payload = { ...bebida, ...resumirDestilados(bebida.ingredientes), preparoPt: preparos[bebida.id], modelo };
  return { id: bebida.id, vector: juntarVetores(vetores), payload };
});

await qdrant.getCollections().catch((erro) => {
  throw explicarFalha(erro);
});

await qdrant.deleteCollection(COLECAO);
await qdrant.createCollection(COLECAO, { vectors: { size: dimensoes, distance: 'Dot' } });
for (const campo of CAMPOS_DO_FILTRO) {
  await qdrant.createPayloadIndex(COLECAO, { field_name: campo, field_schema: 'keyword', wait: true });
}

for (let inicio = 0; inicio < pontos.length; inicio += TAMANHO_LOTE) {
  const lote = pontos.slice(inicio, inicio + TAMANHO_LOTE);
  await qdrant.upsert(COLECAO, { wait: true, points: lote });
  console.log(`${inicio + lote.length} de ${pontos.length}`);
}

const { count } = await qdrant.count(COLECAO, { exact: true });
if (count !== pontos.length) throw new Error(`O Qdrant ficou com ${count} bebidas, mas eram ${pontos.length}`);
console.log(`\n${count} bebidas na coleção "${COLECAO}" do Qdrant`);
