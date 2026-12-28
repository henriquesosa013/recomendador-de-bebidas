// Decide se o pedido é sobre bebida, para "quero uma pizza" não receber drinks.
import { conversar } from './ollama.js';

// Medido com "npm run calibrar": abaixo disso, nenhum pedido válido apareceu.
// Acima, os grupos se misturam ("quero uma pizza" passa de "me surpreenda"), e a LLM desempata.
export const CORTE_SEMELHANCA = 0.46;

const SISTEMA = `Você decide se a frase digitada em um app de drinks pode ser um pedido de bebida.
Responda bebida=true se a pessoa descreve um sabor, uma sensação, um clima, uma ocasião ou um estilo para beber algo, mesmo de forma vaga.
Responda bebida=false se ela pede comida, outro produto, serviço ou informação.`;

const ESQUEMA = {
  type: 'object',
  properties: { bebida: { type: 'boolean' } },
  required: ['bebida'],
};

const EXEMPLOS = [
  ['algo levinho', true],
  ['quero uma lasanha', false],
  ['pra curtir a noite', true],
  ['shampoo de maçã', false],
  ['horário do ônibus', false],
  ['pudim de leite', false],
  ['surpresa', true],
].map(([pedido, bebida]) => ({ pedido, resposta: { bebida } }));

async function perguntarParaLlm(pedido) {
  const resposta = await conversar({
    sistema: SISTEMA, exemplos: EXEMPLOS, usuario: pedido, esquema: ESQUEMA, maxTokens: 20,
  });
  try {
    return JSON.parse(resposta).bebida !== false;
  } catch {
    return true; // resposta quebrada: melhor recomendar do que recusar um pedido válido
  }
}

export async function ehSobreBebida(pedido, { citouNome, maiorSemelhanca }) {
  if (citouNome) return true;
  if (maiorSemelhanca < CORTE_SEMELHANCA) return false;
  return perguntarParaLlm(pedido);
}
