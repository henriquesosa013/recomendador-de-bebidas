// Etapa 3: o código calcula o perfil de cada bebida e a LLM escreve a descrição. Salva a cada bebida, então
// pode parar com Ctrl+C e rodar de novo para continuar.
// Para refazer tudo, apague data/processado/bebidas.json.
import { existsSync } from 'node:fs';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { enriquecerBebida } from '../src/servicos/enriquecimento.js';
import { calcularOcasiao } from '../src/utils/ocasiao.js';

const AMOSTRA = new URL('../data/processado/amostra.json', import.meta.url);
const SAIDA = new URL('../data/processado/bebidas.json', import.meta.url);
const TEMPORARIO = new URL('../data/processado/bebidas.json.tmp', import.meta.url);

async function salvar(bebidas) {
  // Grava em outro arquivo e renomeia: parar no meio não corrompe o progresso.
  await writeFile(TEMPORARIO, JSON.stringify(bebidas, null, 2));
  await rename(TEMPORARIO, SAIDA);
}

const amostra = JSON.parse(await readFile(AMOSTRA, 'utf8'));
const salvas = existsSync(SAIDA) ? JSON.parse(await readFile(SAIDA, 'utf8')) : [];
// A ocasião é só regra, sem LLM, então é recalculada também nas que já estavam prontas.
const prontas = salvas.map((bebida) => ({ ...bebida, ocasiao: calcularOcasiao(bebida) }));
const idsProntos = new Set(prontas.map((bebida) => bebida.id));
const pendentes = amostra.filter((bebida) => !idsProntos.has(bebida.id));
console.log(`${amostra.length - pendentes.length} prontas, ${pendentes.length} pendentes.`);
if (prontas.length > 0) await salvar(prontas);

const falhas = [];
for (const [indice, bebida] of pendentes.entries()) {
  const inicio = performance.now();
  console.log(`[${indice + 1}/${pendentes.length}] ${bebida.titulo}`);

  // Se o Ollama cair, o erro interrompe o script; o que já foi salvo continua valendo.
  const analise = await enriquecerBebida(bebida);
  if (analise.erro) {
    console.log(`    não salva: ${analise.erro}`);
    falhas.push(bebida.titulo);
    continue;
  }

  prontas.push({ ...bebida, ...analise });
  await salvar(prontas);
  const segundos = ((performance.now() - inicio) / 1000).toFixed(1);
  console.log(`    ${analise.docura} | ${analise.sensacoes.join(', ')} (${segundos}s)`);
  console.log(`    ${analise.descricao}`);
}

console.log(`\n${prontas.length} bebidas em data/processado/bebidas.json`);
if (falhas.length > 0) {
  console.log(`Falharam (veja o motivo acima): ${falhas.join(', ')}`);
  process.exitCode = 1;
}
