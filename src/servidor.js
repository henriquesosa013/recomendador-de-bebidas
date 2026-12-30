// Inicia a API: npm start
import { criarApp } from './app.js';
import { carregarBebidas } from './servicos/busca.js';
import { aquecerModelos, conferirOllama } from './servicos/ollama.js';
import { conferirQdrant } from './servicos/qdrant.js';
import { recomendar } from './servicos/recomendacao.js';

const PORTA = Number(process.env.PORTA ?? 3000);
// 127.0.0.1 só aceita acesso deste computador. O Docker usa 0.0.0.0.
const HOST = process.env.HOST ?? '127.0.0.1';
const LIMITE_POR_MINUTO = Number(process.env.LIMITE_POR_MINUTO ?? 10);
if (!Number.isInteger(LIMITE_POR_MINUTO) || LIMITE_POR_MINUTO < 1) {
  throw new Error('LIMITE_POR_MINUTO precisa ser um número inteiro maior que zero');
}

// As bebidas ficam na memória: são poucas e não mudam enquanto a API roda.
const bebidas = await carregarBebidas();
const app = criarApp((pedido) => recomendar(bebidas, pedido), {
  servicos: { ollama: conferirOllama, qdrant: conferirQdrant },
  limitePorMinuto: LIMITE_POR_MINUTO,
});

app.listen(PORTA, HOST, (erro) => {
  if (erro) throw erro;
  console.log(`API com ${bebidas.length} bebidas em http://localhost:${PORTA}`);
  console.log('Carregando os modelos...');
  aquecerModelos().then(
    () => console.log('Modelos prontos.'),
    (falha) => console.error(falha.message),
  );
});
