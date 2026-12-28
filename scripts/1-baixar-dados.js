// Etapa 1: baixa o dataset (só na primeira vez) e mostra um resumo.
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { converterIngredientes } from '../src/utils/ingredientes.js';
import { ARQUIVO_CSV, lerLinhasDoCsv } from '../src/utils/receitas.js';

const URL_CSV =
  'https://huggingface.co/datasets/erwanlc/cocktails_recipe/resolve/main/cocktails_recipe.csv';
const COLUNAS = ['title', 'glass', 'garnish', 'recipe', 'ingredients'];

async function baixarSeNecessario() {
  if (existsSync(ARQUIVO_CSV)) {
    console.log('CSV já existe em data/bruto/, não vou baixar de novo.');
    return;
  }
  console.log('Baixando o dataset...');
  const resposta = await fetch(URL_CSV);
  if (!resposta.ok) throw new Error(`Falha no download: HTTP ${resposta.status}`);
  const conteudo = Buffer.from(await resposta.arrayBuffer());
  await mkdir(new URL('.', ARQUIVO_CSV), { recursive: true });
  await writeFile(ARQUIVO_CSV, conteudo);
}

function mostrarResumo(receitas) {
  console.log(`\nTotal de receitas: ${receitas.length}`);

  console.log('\nCampos vazios:');
  for (const coluna of COLUNAS) {
    const vazios = receitas.filter((receita) => receita[coluna].trim() === '').length;
    console.log(`  ${coluna}: ${vazios}`);
  }

  const semAlcool = receitas.filter((r) => r.title.toLowerCase().includes('(non-alcoholic)'));
  console.log(`\nCom "(Non-alcoholic)" no title: ${semAlcool.length}`);

  const titulosUnicos = new Set(receitas.map((r) => r.title.trim().toLowerCase()));
  console.log(`Títulos repetidos: ${receitas.length - titulosUnicos.size}`);

  const falhas = [];
  for (const receita of receitas) {
    try {
      converterIngredientes(receita.ingredients);
    } catch (erro) {
      falhas.push(`${receita.title}: ${erro.message}`);
    }
  }
  console.log(`\nIngredientes convertidos: ${receitas.length - falhas.length}`);
  console.log(`Ingredientes com falha: ${falhas.length}`);
  for (const falha of falhas.slice(0, 10)) console.log(`  - ${falha}`);
  if (falhas.length > 10) console.log(`  ... e mais ${falhas.length - 10}`);
}

await baixarSeNecessario();

const receitas = await lerLinhasDoCsv();
const colunasFaltando = COLUNAS.filter((coluna) => !(coluna in (receitas[0] ?? {})));
if (colunasFaltando.length > 0) {
  throw new Error(`Colunas ausentes no CSV: ${colunasFaltando.join(', ')}`);
}

mostrarResumo(receitas);
