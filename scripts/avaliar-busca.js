// Mede a busca com testes/gabarito.json, que lista as bebidas certas de cada pedido.
// As respostas saíram só do título e da receita. Diferente do comparar-buscas.js,
// aqui um erro no cadastro ou no perfil também aparece como erro.
// Para testar outro número de candidatas: npm run avaliar:busca -- 100
import { readFile } from 'node:fs/promises';
import { buscarBebidas, carregarBebidas } from '../src/servicos/busca.js';
import { contarAcertos, encontrarTitulosErrados } from '../src/utils/gabarito.js';

const TOPOS = [3, 5];

// Sem número, vale a constante CANDIDATAS do busca.js.
const candidatas = process.argv[2] === undefined ? undefined : Number(process.argv[2]);
if (candidatas !== undefined && !(Number.isInteger(candidatas) && candidatas > 0)) {
  throw new Error('O número de candidatas deve ser inteiro e maior que zero.');
}

const gabarito = JSON.parse(await readFile(new URL('../testes/gabarito.json', import.meta.url), 'utf8'));
const bebidas = await carregarBebidas();

const errados = encontrarTitulosErrados(gabarito, bebidas);
if (errados.length > 0) throw new Error(`Títulos do gabarito que não estão na base: ${errados.join(', ')}`);

const totais = TOPOS.map(() => ({ acertos: 0, maximo: 0 }));
let avaliados = 0;

for (const { pedido, certas } of gabarito) {
  if (certas.length === 0) {
    console.warn(`\n"${pedido}"\n  Aviso: pulado, sem bebidas certas no gabarito.`);
    continue;
  }
  const { resultados } = await buscarBebidas(bebidas, pedido, Math.max(...TOPOS), candidatas);
  const encontradas = resultados.map(({ titulo }) => titulo);
  const placares = TOPOS.map((topo) => contarAcertos(encontradas, certas, topo));
  placares.forEach(({ acertos, maximo }, indice) => {
    totais[indice].acertos += acertos;
    totais[indice].maximo += maximo;
  });
  avaliados++;

  console.log(`\n"${pedido}"`);
  console.log(`  ${placares.map(({ acertos, maximo }, i) => `top ${TOPOS[i]}: ${acertos}/${maximo}`).join(' | ')}`);
  console.log(`  ${encontradas.map((titulo) => `${certas.includes(titulo) ? '✔' : '✘'} ${titulo}`).join(' | ')}`);
}

console.log(`\nTotal (${avaliados} de ${gabarito.length} pedidos):`);
totais.forEach(({ acertos, maximo }, indice) => {
  const porcentagem = maximo === 0 ? 0 : Math.round((100 * acertos) / maximo);
  console.log(`  top ${TOPOS[indice]}: ${acertos}/${maximo} (${porcentagem}%)`);
});
