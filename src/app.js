// Monta a API. Recebe a função "recomendar" pronta, então os testes podem usar uma falsa.
import { fileURLToPath } from 'node:url';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { criarRotaRecomendar } from './rotas/recomendar.js';
import { criarRotaSaude } from './rotas/saude.js';
import { ErroOllama } from './servicos/ollama.js';
import { ErroQdrant } from './servicos/qdrant.js';

const PASTA_FRONT = fileURLToPath(new URL('../public', import.meta.url));

// Cada pedido ocupa a LLM por alguns segundos: sem limite, uma pessoa só travaria o programa.
const criarLimite = (porMinuto) => rateLimit({
  windowMs: 60_000,
  limit: porMinuto,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { erro: 'Muitos pedidos seguidos. Espere um minuto e tente de novo.' },
});

export function criarApp(recomendar, { servicos = {}, limitePorMinuto = 10 } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.static(PASTA_FRONT));
  app.use(criarRotaSaude(servicos));
  app.use('/recomendar', criarLimite(limitePorMinuto));
  app.use(express.json({ limit: '10kb' }));
  app.use(criarRotaRecomendar(recomendar));
  app.use((req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }));

  // O Express reconhece o tratamento de erros pelos 4 parâmetros.
  app.use((erro, req, res, next) => {
    if (res.headersSent) return next(erro);
    if (erro.status >= 400 && erro.status < 500) {
      return res.status(erro.status).json({ erro: 'Não consegui ler o JSON enviado.' });
    }
    console.error(erro);
    if (erro instanceof ErroOllama) {
      return res.status(503).json({ erro: 'O modelo local não está disponível. O Ollama está aberto?' });
    }
    if (erro instanceof ErroQdrant) {
      return res.status(503).json({ erro: 'O banco de bebidas não está disponível. O Qdrant está ligado?' });
    }
    return res.status(500).json({ erro: 'Erro interno.' });
  });

  return app;
}
