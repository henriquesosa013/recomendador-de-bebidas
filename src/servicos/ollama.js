// Única parte do projeto que conversa com o Ollama.
const URL_OLLAMA = process.env.OLLAMA_URL ?? 'http://localhost:11434';
const MODELO_CHAT = process.env.MODELO_CHAT ?? 'qwen2.5:3b';
export const MODELO_EMBEDDING = process.env.MODELO_EMBEDDING ?? 'bge-m3';
// A primeira chamada carrega o modelo na memória e pode passar de 1 minuto.
const TEMPO_LIMITE_MS = 300_000;
const MANTER_CARREGADO = '30m';

// Tipo próprio para a API saber que o problema foi no Ollama e responder 503.
export class ErroOllama extends Error {}

async function chamarOllama(caminho, corpo) {
  let resposta;
  try {
    resposta = await fetch(`${URL_OLLAMA}${caminho}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    });
  } catch (erro) {
    throw new ErroOllama(`Não consegui falar com o Ollama em ${URL_OLLAMA}. Ele está aberto?`, {
      cause: erro,
    });
  }
  if (!resposta.ok) {
    throw new ErroOllama(`Ollama respondeu HTTP ${resposta.status}: ${await resposta.text()}`);
  }
  return resposta.json();
}

// "esquema" é um JSON Schema: o Ollama obriga o modelo a responder nesse formato.
// Devolve o texto da resposta; quem chama faz o JSON.parse e valida.
// Os exemplos entram como se fossem uma conversa anterior.
export async function conversar({ sistema, exemplos = [], usuario, esquema, semente = 1, maxTokens = 400 }) {
  const { message } = await chamarOllama('/api/chat', {
    model: MODELO_CHAT,
    stream: false,
    keep_alive: MANTER_CARREGADO,
    format: esquema,
    // Temperatura baixa: queremos respostas consistentes, não criativas.
    options: { temperature: 0.2, seed: semente, num_predict: maxTokens },
    messages: [
      { role: 'system', content: sistema },
      ...exemplos.flatMap(({ pedido, resposta }) => [
        { role: 'user', content: pedido },
        { role: 'assistant', content: JSON.stringify(resposta) },
      ]),
      { role: 'user', content: usuario },
    ],
  });
  return message.content;
}

// Recebe uma lista de textos e devolve um vetor para cada um, na mesma ordem.
export async function gerarEmbeddings(textos) {
  const { embeddings } = await chamarOllama('/api/embed', {
    model: MODELO_EMBEDDING,
    input: textos,
    keep_alive: MANTER_CARREGADO,
  });
  if (embeddings?.length !== textos.length) {
    throw new ErroOllama(`Ollama devolveu ${embeddings?.length ?? 0} vetores para ${textos.length} textos`);
  }
  return embeddings;
}

// Lança erro se o Ollama não responder ou se faltar algum modelo. Não carrega nada na memória.
export async function conferirOllama() {
  const resposta = await fetch(`${URL_OLLAMA}/api/tags`, { signal: AbortSignal.timeout(5000) });
  if (!resposta.ok) throw new ErroOllama(`Ollama respondeu HTTP ${resposta.status}`);
  const instalados = (await resposta.json()).models.map(({ name }) => name);
  for (const modelo of [MODELO_CHAT, MODELO_EMBEDDING]) {
    if (!instalados.includes(modelo) && !instalados.includes(`${modelo}:latest`)) {
      throw new ErroOllama(`Falta o modelo ${modelo}. Rode: ollama pull ${modelo}`);
    }
  }
}

// Carrega os dois modelos na memória, para o primeiro pedido não esperar por isso.
export async function aquecerModelos() {
  await gerarEmbeddings(['aquecer']);
  await chamarOllama('/api/chat', { model: MODELO_CHAT, messages: [], stream: false, keep_alive: MANTER_CARREGADO });
}
