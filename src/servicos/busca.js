// Busca: junta a semelhança dos embeddings com as regras tiradas do pedido.
import { readFile } from 'node:fs/promises';
import { similaridadeCosseno } from '../utils/cosseno.js';
import { interpretarPedido } from '../utils/interpretar-pedido.js';
import { encontrarPeloNome } from '../utils/nome-bebida.js';
import { gerarEmbeddings, MODELO_EMBEDDING } from './ollama.js';

// As notas de semelhança ficam próximas (0.50 a 0.70), então 0.2 já faz a regra
// decidir quando ela existe, e o embedding ordena quem empatou.
const PESO_REGRAS = 0.2;

async function lerJson(nome) {
  return JSON.parse(await readFile(new URL(`../../data/processado/${nome}`, import.meta.url), 'utf8'));
}

export async function carregarBebidas() {
  const [bebidas, embeddings] = await Promise.all([lerJson('bebidas.json'), lerJson('embeddings.json')]);
  const preparos = await lerJson('preparos.json').catch((erro) => {
    if (erro.code === 'ENOENT') return {}; // sem o arquivo, só as receitas fora do padrão ficam sem preparo
    throw erro;
  });
  if (embeddings.modelo !== MODELO_EMBEDDING) {
    throw new Error(`Os vetores são do modelo ${embeddings.modelo}. Rode: npm run dados:embeddings`);
  }
  const vetoresPorId = new Map(embeddings.itens.map(({ id, vetores }) => [id, vetores]));
  return bebidas.map((bebida) => {
    const vetores = vetoresPorId.get(bebida.id);
    if (!vetores) throw new Error(`${bebida.titulo} está sem vetor. Rode: npm run dados:embeddings`);
    return { ...bebida, vetores, preparoPt: preparos[bebida.id] };
  });
}

function nomeDaForca(forca) {
  if (!forca.includes('forte')) return forca.includes('fraco') ? 'leve' : 'teor médio';
  return forca.includes('médio') ? 'sem ser leve' : 'forte';
}

// Confere cada preferência do pedido: [{ nome: 'forte', cumpriu: true }, ...]
export function conferirPreferencias(bebida, { docura, forca, quente, quer, evita }) {
  const tem = (sensacao) => bebida.sensacoes.includes(sensacao);
  const conferencias = [];
  const conferir = (nome, cumpriu) => conferencias.push({ nome, cumpriu });

  if (docura) {
    const nome = docura.includes('doce') ? 'doce' : docura.includes('pouco doce') ? 'pouco doce' : 'seca';
    conferir(nome, docura.includes(bebida.docura));
  }
  if (forca) conferir(nomeDaForca(forca), forca.includes(bebida.forca));
  if (quente !== null) conferir(quente ? 'quente' : 'gelada', tem('quente') === quente);
  for (const sensacao of quer) conferir(sensacao, tem(sensacao));
  for (const sensacao of evita) conferir(`sem ser ${sensacao}`, !tem(sensacao));
  return conferencias;
}

// De 0 a 1: a fração do que foi pedido que a bebida cumpre. Sem regra no pedido, 0.
function calcularNotaRegras(conferencias) {
  if (conferencias.length === 0) return 0;
  return conferencias.filter(({ cumpriu }) => cumpriu).length / conferencias.length;
}

function listarNomes(conferencias, valor) {
  return [...new Set(conferencias.filter(({ cumpriu }) => cumpriu === valor).map(({ nome }) => nome))];
}

export function ordenarBebidas(bebidas, vetorPedido, preferencias) {
  return bebidas
    .map(({ vetores, ...bebida }) => {
      const semelhanca =
        (similaridadeCosseno(vetorPedido, vetores.perfil) +
          similaridadeCosseno(vetorPedido, vetores.descricao)) / 2;
      const conferencias = conferirPreferencias(bebida, preferencias);
      const regras = calcularNotaRegras(conferencias);
      return {
        ...bebida,
        semelhanca,
        regras,
        nota: semelhanca + PESO_REGRAS * regras,
        cumpre: listarNomes(conferencias, true),
        falta: listarNomes(conferencias, false),
      };
    })
    .sort((a, b) => b.nota - a.nota);
}

export async function buscarBebidas(bebidas, pedido, quantidade = 5) {
  const preferencias = interpretarPedido(pedido);
  const [vetorPedido] = await gerarEmbeddings([pedido]);
  const ordenadas = ordenarBebidas(bebidas, vetorPedido, preferencias);
  // Quem cita o nome quer aquela bebida: ela vem primeiro, e o resto segue a ordem normal.
  const idsCitados = new Set(encontrarPeloNome(pedido, bebidas).map(({ id }) => id));
  const resultados = [
    ...ordenadas.filter(({ id }) => idsCitados.has(id)),
    ...ordenadas.filter(({ id }) => !idsCitados.has(id)),
  ].slice(0, quantidade);
  return {
    preferencias,
    resultados,
    citouNome: idsCitados.size > 0,
    maiorSemelhanca: Math.max(...ordenadas.map(({ semelhanca }) => semelhanca)),
  };
}
