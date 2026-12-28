// Experimento: a partir de qual semelhança um pedido parece ser sobre bebida?
// Mostra a maior semelhança de pedidos válidos e de pedidos fora do assunto.
// Usa só a "semelhanca": a "nota" inclui o peso das regras e esconderia o problema.
import { CORTE_SEMELHANCA, ehSobreBebida } from '../src/servicos/assunto.js';
import { carregarBebidas, ordenarBebidas } from '../src/servicos/busca.js';
import { gerarEmbeddings } from '../src/servicos/ollama.js';
import { interpretarPedido } from '../src/utils/interpretar-pedido.js';

// Nenhum cita o nome de uma bebida da base, porque esses pedidos não passam pelo corte.
const VALIDOS = [
  'quero algo refrescante',
  'doce e forte',
  'algo cremoso de sobremesa',
  'uma bebida quente para uma noite fria',
  'gosto de coisa amarga',
  'algo picante',
  'quero uma coisa azedinha',
  'drink de frutas vermelhas',
  'com gás e pouco álcool',
  'defumado e complexo',
  'algo com café pra acordar',
  'um drink com gin e limão',
  'alguma coisa com rum e abacaxi',
  // Difíceis: falam da ocasião ou do estilo, não do sabor.
  'algo pra tomar na frente da lareira',
  'algo chique e elegante',
  'tipo um milkshake',
  'pra relaxar depois do trabalho',
  'algo pra um encontro romântico',
  'quero comemorar com os amigos',
  'me surpreenda',
];
const FORA_DO_ASSUNTO = [
  'quero uma pizza',
  'qual a previsão do tempo amanhã',
  'como trocar o pneu do carro',
  'me ajuda com a lição de matemática',
  'quem ganhou o jogo ontem',
  'preciso de um tênis para correr',
  'conserto de celular',
  'escreva um código em python',
  'qual a capital da França',
  'passagem aérea para Lisboa',
  'asdfgh qwerty',
  // Difíceis: usam palavras de sabor, comida ou bebida.
  'bolo de chocolate',
  'sorvete de morango',
  'receita de frango com limão',
  'salada de frutas',
  'pimenta para churrasco',
  'suco detox para emagrecer',
  'perfume cítrico e refrescante',
  'um dia quente na praia com a família',
  'máquina de café expresso',
];

async function medir(pedidos, bebidas) {
  const vetores = await gerarEmbeddings(pedidos);
  return pedidos
    .map((pedido, indice) => {
      const preferencias = interpretarPedido(pedido);
      const ordenadas = ordenarBebidas(bebidas, vetores[indice], preferencias);
      const maisParecida = ordenadas.reduce((a, b) => (b.semelhanca > a.semelhanca ? b : a));
      return { pedido, semelhanca: maisParecida.semelhanca, titulo: maisParecida.titulo, expressoes: preferencias.expressoes };
    })
    .sort((a, b) => b.semelhanca - a.semelhanca);
}

function mostrar(nome, medidas) {
  console.log(`\n===== ${nome}`);
  for (const { pedido, semelhanca, titulo, expressoes } of medidas) {
    const regras = expressoes.length > 0 ? `regras: ${expressoes.join(', ')}` : 'sem regra';
    console.log(`${semelhanca.toFixed(3)}  ${pedido}  (${titulo}; ${regras})`);
  }
}

const bebidas = await carregarBebidas();
const validos = await medir(VALIDOS, bebidas);
const fora = await medir(FORA_DO_ASSUNTO, bebidas);
mostrar('Válidos', validos);
mostrar('Fora do assunto', fora);

const menorValido = validos.at(-1).semelhanca;
const maiorFora = fora[0].semelhanca;
console.log(`\nMenor válido: ${menorValido.toFixed(3)} | Maior fora do assunto: ${maiorFora.toFixed(3)}`);
console.log(menorValido > maiorFora ? 'Os grupos não se misturam.' : 'Os grupos se misturam: todo corte erra algum pedido.');

console.log('\nCorte   válidos recusados   fora do assunto aceitos');
for (let corte = 0.4; corte < 0.66; corte += 0.02) {
  const recusados = validos.filter(({ semelhanca }) => semelhanca < corte).length;
  const aceitos = fora.filter(({ semelhanca }) => semelhanca >= corte).length;
  console.log(`${corte.toFixed(2)}    ${String(recusados).padStart(2)} de ${validos.length}            ${String(aceitos).padStart(2)} de ${fora.length}`);
}

// O que a API faz: corte e, acima dele, a pergunta à LLM.
async function decidir(medidas) {
  const aceitos = [];
  for (const { pedido, semelhanca } of medidas) {
    if (await ehSobreBebida(pedido, { citouNome: false, maiorSemelhanca: semelhanca })) aceitos.push(pedido);
  }
  return aceitos;
}
const validosAceitos = await decidir(validos);
const recusados = validos.map(({ pedido }) => pedido).filter((pedido) => !validosAceitos.includes(pedido));
const foraAceitos = await decidir(fora);
console.log(`\nCorte ${CORTE_SEMELHANCA} + LLM:`);
console.log(`  válidos recusados: ${recusados.length} de ${validos.length} (${recusados.join(' | ') || 'nenhum'})`);
console.log(`  fora do assunto aceitos: ${foraAceitos.length} de ${fora.length} (${foraAceitos.join(' | ') || 'nenhum'})`);
