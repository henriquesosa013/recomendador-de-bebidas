// GET /health: diz se o Ollama e o Qdrant estão prontos. Responde 200 se tudo está bem e 503 se não.
import { Router } from 'express';

const TEMPO_LIMITE_MS = 3000;

// Sem resposta a tempo conta como fora do ar. O motivo fica só no servidor.
async function conferir(servico) {
  let relogio;
  const demorou = new Promise((_, falhar) => {
    relogio = setTimeout(() => falhar(new Error('demorou para responder')), TEMPO_LIMITE_MS);
  });
  try {
    await Promise.race([servico(), demorou]);
    return 'ok';
  } catch {
    return 'fora do ar';
  } finally {
    clearTimeout(relogio);
  }
}

// "servicos" é { nome: função que lança erro se o serviço não estiver pronto }.
export function criarRotaSaude(servicos) {
  const rota = Router();
  rota.get('/health', async (req, res) => {
    const pares = await Promise.all(
      Object.entries(servicos).map(async ([nome, servico]) => [nome, await conferir(servico)]),
    );
    const tudoBem = pares.every(([, estado]) => estado === 'ok');
    res.set('Cache-Control', 'no-store');
    res.status(tudoBem ? 200 : 503).json({ status: tudoBem ? 'ok' : 'com problema', servicos: Object.fromEntries(pares) });
  });
  return rota;
}
