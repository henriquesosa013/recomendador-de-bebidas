// Busca: o Qdrant filtra as exigências do pedido e devolve as mais parecidas; aqui os gostos dão a nota.
import { isDeepStrictEqual } from 'node:util';
import { lerJson } from '../utils/dados.js';
import { resumirDestilados } from '../utils/destilados.js';
import { montarFiltro } from '../utils/filtro.js';
import { interpretarPedido } from '../utils/interpretar-pedido.js';
import { encontrarPeloNome } from '../utils/nome-bebida.js';
import { nomeDose, nomeLeva, nomeNaoLeva, nomeSemSer } from '../utils/nomes-preferencias.js';
import { gerarEmbeddings } from './ollama.js';
import { buscarParecidas } from './qdrant.js';

// As notas de semelhança ficam próximas (0.50 a 0.70), então 0.3 faz a regra decidir
// quando ela existe, mesmo valendo só 1 de 4 preferências, e o embedding ordena quem empatou.
const PESO_REGRAS = 0.3;

// Errar a força ou o destilado incomoda mais do que errar um sabor: quem pede bastante álcool
// não quer uma fraca, e quem pede uísque não quer gin.
const DESCONTO_GRAVE = 0.1;

// Quantas bebidas o Qdrant devolve. A nota só reordena estas: quem fica de fora não aparece.
// Com 100, as certas de "muito doce, sem acidez e com bastante álcool" ficavam de fora. Com 500, o gabarito fica igual ao da base inteira.
const CANDIDATAS = 500;

// Se faltar bebida, a busca abre mão de uma exigência por vez. A recusa ("sem gin") nunca sai.
const ETAPAS = [{}, { semForca: true }, { semForca: true, semLeva: true }];

// A lista serve para reconhecer nomes no pedido. Os dados da resposta vêm do Qdrant.
export const carregarBebidas = () => lerJson('bebidas.json');

function nomeDaForca(forca) {
  if (!forca.includes('forte')) return forca.includes('fraco') ? 'leve' : 'teor médio';
  return forca.includes('médio') ? nomeSemSer('leve') : 'forte';
}

// Confere cada preferência do pedido: [{ nome: 'forte', cumpriu: true }, ...]
// "grave" marca as que descontam da nota quando faltam.
export function conferirPreferencias(bebida, { docura, forca, quente, quer, evita, leva, naoLeva }) {
  const tem = (sensacao) => bebida.sensacoes.includes(sensacao);
  const conferencias = [];
  const conferir = (nome, cumpriu, grave = false) => conferencias.push({ nome, cumpriu, grave });

  if (docura) {
    const nome = docura.includes('doce') ? 'doce' : docura.includes('pouco doce') ? 'pouco doce' : 'seca';
    conferir(nome, docura.includes(bebida.docura));
  }
  if (forca) conferir(nomeDaForca(forca), forca.includes(bebida.forca), true);
  if (quente !== null) conferir(quente ? 'quente' : 'gelada', tem('quente') === quente);
  for (const sensacao of quer) conferir(sensacao, tem(sensacao));
  for (const sensacao of evita) conferir(nomeSemSer(sensacao), !tem(sensacao));
  if (leva.length + naoLeva.length > 0) {
    const { contem, doses } = resumirDestilados(bebida.ingredientes);
    // Quem cita dois aceita qualquer um: "com gin ou vodka".
    const nomes = [...new Set(leva)];
    const temDose = nomes.some((nome) => doses.includes(nome));
    // Com só um toque, o aviso não pode dizer que a bebida não leva.
    const toques = temDose ? [] : nomes.filter((nome) => contem.includes(nome));
    if (nomes.length > 0) conferir(toques.length > 0 ? nomeDose(toques) : nomeLeva(nomes), temDose, true);
    for (const nome of new Set(naoLeva)) conferir(nomeNaoLeva(nome), !contem.includes(nome), true);
  }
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
      const errosGraves = conferencias.filter(({ cumpriu, grave }) => grave && !cumpriu).length;
      return {
        ...bebida,
        regras,
        nota: bebida.semelhanca + PESO_REGRAS * regras - DESCONTO_GRAVE * errosGraves,
        cumpre: listarNomes(conferencias, true),
        falta: listarNomes(conferencias, false),
      };
    })
    .sort((a, b) => b.nota - a.nota);
}

// Quem cumpre todas as exigências vem primeiro; as das etapas seguintes só completam a lista.
async function buscarCandidatas(vetor, preferencias, quantidade, limite) {
  const encontradas = new Map();
  let filtroAnterior = null; // ainda não houve consulta
  for (const etapa of ETAPAS) {
    const filtro = montarFiltro(preferencias, etapa);
    // Sem força no pedido, tirar a força não muda nada: não vale repetir a consulta.
    if (isDeepStrictEqual(filtro, filtroAnterior)) continue;
    filtroAnterior = filtro;
    const novas = (await buscarParecidas(vetor, limite, filtro)).filter(({ id }) => !encontradas.has(id));
    for (const bebida of ordenarBebidas(novas, preferencias)) encontradas.set(bebida.id, bebida);
    if (encontradas.size >= quantidade) break;
  }
  return [...encontradas.values()];
}

export async function buscarBebidas(bebidas, pedido, quantidade = 5, limite = CANDIDATAS) {
  const preferencias = interpretarPedido(pedido);
  const [vetorPedido] = await gerarEmbeddings([pedido]);

  // Quem cita o nome quer aquela bebida: ela vem primeiro, e o resto segue a ordem normal.
  const citadas = encontrarPeloNome(pedido, bebidas);
  const idsCitados = new Set(citadas.map(({ id }) => id));
  // Em "gin tônica", o gin faz parte do nome: as outras opções não precisam ter gin.
  const doNome = citadas.flatMap(({ titulo }) => interpretarPedido(titulo).leva);
  preferencias.leva = preferencias.leva.filter((nome) => !doNome.includes(nome));

  const [[maisParecida], candidatas, encontradasPeloNome] = await Promise.all([
    // Sem filtro: o corte do assunto.js foi medido assim.
    buscarParecidas(vetorPedido, 1),
    buscarCandidatas(vetorPedido, preferencias, quantidade, limite),
    // A citada vem pelo id, então aparece mesmo se não passar no filtro.
    idsCitados.size > 0 ? buscarParecidas(vetorPedido, idsCitados.size, { must: [{ has_id: [...idsCitados] }] }) : [],
  ]);
  const resultados = [
    ...ordenarBebidas(encontradasPeloNome, preferencias),
    ...candidatas.filter(({ id }) => !idsCitados.has(id)),
  ].slice(0, quantidade);
  return {
    preferencias,
    resultados,
    citouNome: idsCitados.size > 0,
    maiorSemelhanca: maisParecida.semelhanca,
  };
}
