// Inicia a API: npm start
import { criarApp } from './app.js';
import { carregarBebidas } from './servicos/busca.js';
import { aquecerModelos } from './servicos/ollama.js';
import { recomendar } from './servicos/recomendacao.js';

const PORTA = Number(process.env.PORTA ?? 3000);

// As bebidas ficam na memória: são poucas e não mudam enquanto a API roda.
const bebidas = await carregarBebidas();
const app = criarApp((pedido) => recomendar(bebidas, pedido));

app.listen(PORTA, '127.0.0.1', (erro) => {
  if (erro) throw erro;
  console.log(`API com ${bebidas.length} bebidas em http://localhost:${PORTA}`);
  console.log('Carregando os modelos...');
  aquecerModelos().then(
    () => console.log('Modelos prontos.'),
    (falha) => console.error(falha.message),
  );
});
