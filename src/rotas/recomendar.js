import { Router } from 'express';

const MIN_CARACTERES = 3;
const MAX_CARACTERES = 300;

export function criarRotaRecomendar(recomendar) {
  const rota = Router();

  rota.post('/recomendar', async (req, res) => {
    const pedido = typeof req.body?.pedido === 'string' ? req.body.pedido.trim() : '';
    if (pedido.length < MIN_CARACTERES || pedido.length > MAX_CARACTERES) {
      return res.status(400).json({
        erro: `Envie "pedido" como texto, de ${MIN_CARACTERES} a ${MAX_CARACTERES} caracteres.`,
      });
    }
    // Se der erro, o Express 5 envia sozinho para o tratamento de erros em app.js.
    return res.json(await recomendar(pedido));
  });

  return rota;
}
