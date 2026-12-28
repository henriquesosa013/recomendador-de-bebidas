import { readFile } from 'node:fs/promises';
import { parse } from 'csv-parse/sync';
import { converterIngredientes } from './ingredientes.js';

export const ARQUIVO_CSV = new URL('../../data/bruto/cocktails_recipe.csv', import.meta.url);

export async function lerLinhasDoCsv() {
  return parse(await readFile(ARQUIVO_CSV, 'utf8'), { columns: true, bom: true });
}

// Remove linhas idênticas e dá um id a cada receita. O id é a posição no CSV,
// que não muda: a mesma bebida mantém o id quando aumentarmos a amostra.
export function prepararReceitas(linhas) {
  const vistas = new Set();
  const receitas = [];

  linhas.forEach((linha, indice) => {
    const chave = JSON.stringify(linha);
    if (vistas.has(chave)) return;
    vistas.add(chave);
    receitas.push({
      id: indice + 1,
      titulo: linha.title.trim(),
      copo: linha.glass.trim(),
      guarnicao: linha.garnish.trim(),
      preparo: linha.recipe.trim(),
      ingredientes: converterIngredientes(linha.ingredients),
    });
  });

  return receitas;
}
