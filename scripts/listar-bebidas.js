// Lista as bebidas da base só com título e receita original, para preencher testes/gabarito.json.
// Não mostra perfil, sensações nem notas: quem julga não pode ver a resposta do sistema.
import { readFile, writeFile } from 'node:fs/promises';

const PASTA = new URL('../data/processado/', import.meta.url);
const bebidas = JSON.parse(await readFile(new URL('bebidas.json', PASTA), 'utf8'));

const linhas = bebidas
  .sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'))
  .map(({ titulo, ingredientes }) => {
    const receita = ingredientes.map(({ quantidade, nome }) => [quantidade, nome].filter(Boolean).join(' '));
    return `${titulo}\n  ${receita.join('; ')}`;
  });

await writeFile(new URL('lista-para-gabarito.txt', PASTA), `${linhas.join('\n\n')}\n`);
console.log(`${linhas.length} bebidas em data/processado/lista-para-gabarito.txt`);
