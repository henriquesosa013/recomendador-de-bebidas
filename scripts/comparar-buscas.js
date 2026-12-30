// Experimento: qual forma de buscar encontra melhor as bebidas?
// Cada pedido tem um critério que diz se uma bebida serve. Ele usa o perfil do cadastro, como as
// regras da busca. Então mede se a busca respeita o perfil, e não se o perfil está certo.
// Lê o embeddings.json, e não o Qdrant, porque lá o perfil e a descrição já estão juntos.
import { readFile } from 'node:fs/promises';
import { carregarBebidas, ordenarBebidas } from '../src/servicos/busca.js';
import { gerarEmbeddings } from '../src/servicos/ollama.js';
import { similaridadeCosseno } from '../src/utils/cosseno.js';
import { interpretarPedido } from '../src/utils/interpretar-pedido.js';

const tem = (bebida, ...sensacoes) => sensacoes.every((s) => bebida.sensacoes.includes(s));
const leva = (bebida, ...nomes) => nomes.some((nome) => bebida.ingredientesPt.includes(nome));
const ehDoce = ({ docura }) => ['doce', 'muito doce'].includes(docura);
const ehForte = ({ forca }) => forca === 'forte';
const refresca = (bebida) => tem(bebida, 'refrescante') && !tem(bebida, 'quente');
const FRUTAS_VERMELHAS = ['framboesa', 'morango', 'amora', 'mirtilo', 'licor de amora', 'xarope de frutas vermelhas'];

const PEDIDOS_ORIGINAIS = [
  ['quero algo refrescante', refresca],
  ['um drink doce e forte de álcool', (b) => ehDoce(b) && ehForte(b)],
  ['algo cremoso que pareça uma sobremesa', (b) => tem(b, 'cremosa') && ehDoce(b)],
  ['uma bebida quente para uma noite fria', (b) => tem(b, 'quente')],
  ['bem forte e seco, sem doçura', (b) => ehForte(b) && b.docura === 'nada doce'],
  ['gosto de bebida amarga', (b) => tem(b, 'amarga')],
  ['algo picante', (b) => tem(b, 'picante')],
  ['algo geladinho pra um dia de calor na praia', refresca],
  ['preciso acordar, quero algo com café', (b) => tem(b, 'café')],
  ['adoro frutas vermelhas', (b) => leva(b, ...FRUTAS_VERMELHAS)],
];
const PEDIDOS_DIFICEIS = [
  ['nada muito doce e forte', (b) => !ehDoce(b) && ehForte(b)],
  ['algo pra um dia quente', refresca],
  ['quero algo alcoólico, refrescante e doce', (b) => refresca(b) && ehDoce(b)],
  ['não gosto de café, quero algo cremoso', (b) => tem(b, 'cremosa') && !tem(b, 'café')],
  ['docinho mas sem ser forte', (b) => ehDoce(b) && !ehForte(b)],
  ['com gás e pouco álcool', (b) => tem(b, 'borbulhante') && !ehForte(b)],
  ['um drink azedinho com limão', (b) => tem(b, 'ácida') && leva(b, 'limão')],
  ['algo pra tomar na frente da lareira', (b) => tem(b, 'quente') || (ehForte(b) && !tem(b, 'refrescante'))],
  ['sabor de hortelã', (b) => tem(b, 'mentolada')],
  ['defumado e complexo', (b) => tem(b, 'defumada')],
];
const TOPO = 5;
const SEM_REGRAS = interpretarPedido('');

const porVetor = (versao) => (bebidas, vetor) =>
  bebidas
    .map((bebida) => ({ ...bebida, nota: similaridadeCosseno(vetor, bebida.vetores[versao]) }))
    .sort((a, b) => b.nota - a.nota);

const comSemelhanca = (bebidas, vetor) =>
  bebidas.map((bebida) => ({
    ...bebida,
    semelhanca:
      (similaridadeCosseno(vetor, bebida.vetores.perfil) + similaridadeCosseno(vetor, bebida.vetores.descricao)) / 2,
  }));

const BUSCAS = {
  perfil: porVetor('perfil'),
  descricao: porVetor('descricao'),
  'os dois': (bebidas, vetor) => ordenarBebidas(comSemelhanca(bebidas, vetor), SEM_REGRAS),
  'os dois + regras': (bebidas, vetor, pedido) =>
    ordenarBebidas(comSemelhanca(bebidas, vetor), interpretarPedido(pedido)),
};

async function avaliar(nome, pedidos, bebidas) {
  const vetores = await gerarEmbeddings(pedidos.map(([pedido]) => pedido));
  const placar = Object.fromEntries(Object.keys(BUSCAS).map((busca) => [busca, 0]));
  // Se só 2 bebidas servem, o máximo é 2.
  const maximoDe = (serve) => Math.min(TOPO, bebidas.filter(serve).length);
  const maximo = pedidos.reduce((total, [, serve]) => total + maximoDe(serve), 0);

  console.log(`\n===== ${nome}`);
  pedidos.forEach(([pedido, serve], indice) => {
    const linha = [];
    let ultimaLista = [];
    for (const [busca, ordenar] of Object.entries(BUSCAS)) {
      ultimaLista = ordenar(bebidas, vetores[indice], pedido)
        .slice(0, TOPO)
        .map((bebida) => ({ titulo: bebida.titulo, certo: serve(bebida) }));
      const acertos = ultimaLista.filter(({ certo }) => certo).length;
      placar[busca] += acertos;
      linha.push(`${busca} ${acertos}`);
    }
    console.log(`\n"${pedido}" (máximo ${maximoDe(serve)})\n  ${linha.join(' | ')}`);
    console.log(`  com regras: ${ultimaLista.map(({ titulo, certo }) => `${certo ? '✔' : '✘'} ${titulo}`).join(' | ')}`);
  });

  console.log(`\nTotal (${nome}):`);
  for (const [busca, acertos] of Object.entries(placar)) console.log(`  ${busca.padEnd(17)} ${acertos}/${maximo}`);
}

const { itens } = JSON.parse(await readFile(new URL('../data/processado/embeddings.json', import.meta.url), 'utf8'));
const vetoresPorId = new Map(itens.map(({ id, vetores }) => [id, vetores]));
const bebidas = (await carregarBebidas()).map((bebida) => ({ ...bebida, vetores: vetoresPorId.get(bebida.id) }));
await avaliar('pedidos originais', PEDIDOS_ORIGINAIS, bebidas);
await avaliar('pedidos difíceis', PEDIDOS_DIFICEIS, bebidas);
