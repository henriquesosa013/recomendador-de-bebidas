// Lê os arquivos prontos de data/processado.
import { readFile } from 'node:fs/promises';

export async function lerJson(nome) {
  return JSON.parse(await readFile(new URL(`../../data/processado/${nome}`, import.meta.url), 'utf8'));
}

// Preparos escritos à mão. Sem o arquivo, só as receitas fora do padrão ficam sem preparo.
export async function lerPreparos() {
  try {
    return await lerJson('preparos.json');
  } catch (erro) {
    if (erro.code === 'ENOENT') return {};
    throw erro;
  }
}
