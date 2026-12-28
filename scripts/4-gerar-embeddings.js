// Etapa 4: transforma os textos de cada bebida em vetores.
import { readFile, writeFile } from 'node:fs/promises';
import { gerarEmbeddings, MODELO_EMBEDDING } from '../src/servicos/ollama.js';
import { VERSOES } from '../src/utils/texto-embedding.js';

const BEBIDAS = new URL('../data/processado/bebidas.json', import.meta.url);
const SAIDA = new URL('../data/processado/embeddings.json', import.meta.url);
const TAMANHO_LOTE = 16;

const bebidas = JSON.parse(await readFile(BEBIDAS, 'utf8'));
const itens = bebidas.map(({ id }) => ({ id, vetores: {} }));

for (const [versao, montarTexto] of Object.entries(VERSOES)) {
  for (let inicio = 0; inicio < bebidas.length; inicio += TAMANHO_LOTE) {
    const lote = bebidas.slice(inicio, inicio + TAMANHO_LOTE);
    const vetores = await gerarEmbeddings(lote.map(montarTexto));
    vetores.forEach((vetor, i) => {
      itens[inicio + i].vetores[versao] = vetor;
    });
  }
  console.log(`${versao}: ${bebidas.length} vetores`);
}

// O modelo fica registrado: vetores de modelos diferentes não podem ser comparados.
const dimensoes = itens[0].vetores.perfil.length;
await writeFile(SAIDA, JSON.stringify({ modelo: MODELO_EMBEDDING, dimensoes, itens }));
console.log(`\n${itens.length} bebidas, ${dimensoes} números por vetor, em data/processado/embeddings.json`);
