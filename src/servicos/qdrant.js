// Única parte do projeto que conversa com o Qdrant, o banco dos vetores.
import { QdrantClient } from '@qdrant/js-client-rest';
import { MODELO_EMBEDDING } from './ollama.js';

const URL_QDRANT = process.env.QDRANT_URL ?? 'http://localhost:6333';
const TEMPO_LIMITE_MS = 10_000;
export const COLECAO = 'bebidas';

// checkCompatibility faria uma chamada só de importar este arquivo, até nos testes.
export const qdrant = new QdrantClient({ url: URL_QDRANT, timeout: TEMPO_LIMITE_MS, checkCompatibility: false });

// Tipo próprio para a API saber que o problema foi no Qdrant e responder 503.
export class ErroQdrant extends Error {}
const SEM_BEBIDAS = 'O Qdrant está sem as bebidas. Rode: npm run dados:qdrant';

export function explicarFalha(erro) {
  if (erro.status === 404) return new ErroQdrant(SEM_BEBIDAS, { cause: erro });
  if (erro.status) return new ErroQdrant(`O Qdrant recusou o pedido (HTTP ${erro.status})`, { cause: erro });
  return new ErroQdrant(`Não consegui falar com o Qdrant em ${URL_QDRANT}. Rode: docker compose up -d`, { cause: erro });
}

// Lança erro se o Qdrant não responder ou estiver sem as bebidas.
export async function conferirQdrant() {
  const { count } = await qdrant.count(COLECAO).catch((erro) => {
    throw explicarFalha(erro);
  });
  if (count === 0) throw new ErroQdrant(SEM_BEBIDAS);
}

// Devolve as bebidas mais parecidas com o vetor, da maior semelhança para a menor.
// Com "filtro", procura só entre as que cumprem.
// O vetor precisa ter tamanho 1 (o Ollama já entrega assim), senão a nota não é a semelhança.
export async function buscarParecidas(vetor, quantidade, filtro) {
  const { points } = await qdrant
    .query(COLECAO, {
      query: vetor,
      limit: quantidade,
      with_payload: true,
      filter: filtro,
    })
    .catch((erro) => {
      throw explicarFalha(erro);
    });
  if (!filtro && points.length === 0) throw new ErroQdrant(SEM_BEBIDAS);
  return points.map(({ score, payload: { modelo, ...bebida } }) => {
    // Vetores de modelos diferentes não podem ser comparados.
    if (modelo !== MODELO_EMBEDDING) {
      throw new Error(`Os vetores são do modelo ${modelo}. Rode: npm run dados:embeddings e npm run dados:qdrant`);
    }
    // Sem estes campos, o filtro de "sem gin" deixaria passar tudo.
    if (!bebida.contem || !bebida.doses) throw new ErroQdrant('Os dados do Qdrant são antigos. Rode: npm run dados:qdrant');
    return { ...bebida, semelhanca: score };
  });
}
