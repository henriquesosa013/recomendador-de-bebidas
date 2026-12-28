// Etapa 6: faz um pedido à API, que precisa estar rodando (npm start).
// Exemplo: npm run pedir -- "quero algo doce e forte"
const PORTA = process.env.PORTA ?? 3000;
const pedido = process.argv.slice(2).join(' ');

const inicio = performance.now();
const resposta = await fetch(`http://localhost:${PORTA}/recomendar`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ pedido }),
}).catch(() => null);

if (!resposta) {
  console.log('A API não respondeu. Rode "npm start" em outro terminal.');
  process.exit(1);
}
console.log(JSON.stringify(await resposta.json(), null, 2));
console.log(`HTTP ${resposta.status} em ${((performance.now() - inicio) / 1000).toFixed(1)}s`);
