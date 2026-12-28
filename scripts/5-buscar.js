// Etapa 5: testa a busca no terminal. Exemplo: npm run buscar -- "doce e forte"
import { buscarBebidas, carregarBebidas } from '../src/servicos/busca.js';

const pedido = process.argv.slice(2).join(' ').trim();
if (!pedido) {
  console.log('Escreva o pedido. Exemplo: npm run buscar -- "algo doce e forte"');
  process.exit(1);
}

const { preferencias, resultados } = await buscarBebidas(await carregarBebidas(), pedido);
console.log(`Expressões reconhecidas: ${preferencias.expressoes.join(' | ') || 'nenhuma (só embedding)'}`);
if (preferencias.semAlcool) console.log('Atenção: todas as bebidas da base têm álcool.');
for (const { titulo, docura, forca, sensacoes, nota, semelhanca, regras } of resultados) {
  console.log(`\n${nota.toFixed(2)}  ${titulo}  (semelhança ${semelhanca.toFixed(2)}, regras ${regras.toFixed(2)})`);
  console.log(`      ${docura}, teor ${forca}, ${sensacoes.join(', ')}`);
}
