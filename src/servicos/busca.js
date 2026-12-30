// Busca: junta a semelhança, que vem do Qdrant, com as regras tiradas do pedido.
import { readFile } from 'node:fs/promises';
import { interpretarPedido } from '../utils/interpretar-pedido.js';
import { encontrarPeloNome } from '../utils/nome-bebida.js';
import { gerarEmbeddings } from './ollama.js';
import { buscarParecidas, ErroQdrant } from './qdrant.js';

// As notas de semelhança ficam próximas (0.50 a 0.70), então 0.3 faz a regra decidir
// quando ela existe, mesmo valendo só 1 de 4 preferências, e o embedding ordena quem empatou.
const PESO_REGRAS = 0.3;

// Errar a força incomoda mais do que errar um sabor: quem pede bastante álcool não quer uma fraca.
const DESCONTO_FORCA = 0.1;

// Quantas bebidas o Qdrant devolve. As regras só reordenam estas: quem fica de fora não aparece.
// Precisa cobrir a base toda: com 4 preferências, a única bebida certa pode ser a 1.000ª em semelhança.
const CANDIDATAS = 1500;

// A lista serve para reconhecer nomes no pedido. Os dados da resposta vêm do Qdrant.
export async function carregarBebidas() {
  return JSON.parse(await readFile(new URL('../../data/processado/bebidas.json', import.meta.url), 'utf8'));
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

// Recebe bebidas que já têm a "semelhanca".
export function ordenarBebidas(candidatas, preferencias) {
  return candidatas
    .map((bebida) => {
      const conferencias = conferirPreferencias(bebida, preferencias);
      const regras = calcularNotaRegras(conferencias);
      const erraForca = preferencias.forca !== null && !preferencias.forca.includes(bebida.forca);
      return {
        ...bebida,
        regras,
        nota: bebida.semelhanca + PESO_REGRAS * regras - (erraForca ? DESCONTO_FORCA : 0),
        cumpre: listarNomes(conferencias, true),
        falta: listarNomes(conferencias, false),
      };
    })
    .sort((a, b) => b.nota - a.nota);
}

export async function buscarBebidas(bebidas, pedido, quantidade = 5, limite = CANDIDATAS) {
  const preferencias = interpretarPedido(pedido);
  const [vetorPedido] = await gerarEmbeddings([pedido]);
  const candidatas = await buscarParecidas(vetorPedido, limite);
  if (candidatas.length === 0) throw new ErroQdrant('O Qdrant está sem as bebidas. Rode: npm run dados:qdrant');

  // Quem cita o nome quer aquela bebida: ela vem primeiro, e o resto segue a ordem normal.
  const idsCitados = new Set(encontrarPeloNome(pedido, bebidas).map(({ id }) => id));
  const idsCandidatas = new Set(candidatas.map(({ id }) => id));
  const idsFaltando = [...idsCitados].filter((id) => !idsCandidatas.has(id));
  const citadasDeFora =
    idsFaltando.length > 0 ? await buscarParecidas(vetorPedido, idsFaltando.length, idsFaltando) : [];

  const ordenadas = ordenarBebidas([...candidatas, ...citadasDeFora], preferencias);
  const resultados = [
    ...ordenadas.filter(({ id }) => idsCitados.has(id)),
    ...ordenadas.filter(({ id }) => !idsCitados.has(id)),
  ].slice(0, quantidade);
  return {
    preferencias,
    resultados,
    citouNome: idsCitados.size > 0,
    maiorSemelhanca: candidatas[0].semelhanca,
  };
}
