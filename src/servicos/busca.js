// Busca: junta a semelhança, que vem do Qdrant, com as regras tiradas do pedido.
import { lerJson } from '../utils/dados.js';
import { calcularDestilados, contemDestilado } from '../utils/destilados.js';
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

// Com menos que isso, o destilado é só um toque: 0,5 cl de uísque não faz um drink de uísque.
const MINIMO_DESTILADO_CL = 2;

// Quantas bebidas o Qdrant devolve. As regras só reordenam estas: quem fica de fora não aparece.
// Precisa cobrir a base toda: com 4 preferências, a única bebida certa pode ser a 1.000ª em semelhança.
const CANDIDATAS = 1500;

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
  if (leva.length > 0) {
    // Quem cita dois aceita qualquer um: "com gin ou vodka".
    const nomes = [...new Set(leva)];
    const doses = calcularDestilados(bebida.ingredientes);
    const temDose = nomes.some((nome) => doses[nome] >= MINIMO_DESTILADO_CL);
    // Com só um toque, o aviso não pode dizer que a bebida não leva.
    const toques = temDose ? [] : nomes.filter((nome) => contemDestilado(bebida.ingredientes, nome));
    conferir(toques.length > 0 ? nomeDose(toques) : nomeLeva(nomes), temDose, true);
  }
  for (const nome of new Set(naoLeva)) conferir(nomeNaoLeva(nome), !contemDestilado(bebida.ingredientes, nome), true);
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

export async function buscarBebidas(bebidas, pedido, quantidade = 5, limite = CANDIDATAS) {
  const preferencias = interpretarPedido(pedido);
  const [vetorPedido] = await gerarEmbeddings([pedido]);
  const candidatas = await buscarParecidas(vetorPedido, limite);

  // Quem cita o nome quer aquela bebida: ela vem primeiro, e o resto segue a ordem normal.
  const citadas = encontrarPeloNome(pedido, bebidas);
  const idsCitados = new Set(citadas.map(({ id }) => id));
  // Em "gin tônica", o gin faz parte do nome: as outras opções não precisam ter gin.
  const doNome = citadas.flatMap(({ titulo }) => interpretarPedido(titulo).leva);
  preferencias.leva = preferencias.leva.filter((nome) => !doNome.includes(nome));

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
