// Escolhe receitas variadas para a base, sem usar a LLM.
import { buscarNoCadastro } from '../cadastro/ingredientes.js';

const MAX_INGREDIENTES = 7;
// Medidas de festa ou de preparo à parte, que distorcem a conta do perfil.
const MEDIDA_GRANDE = /pint|cupful|bottle/i;
const SEM_ALCOOL = /non-?alcoholic|alcohol-free|mocktail|virgin/i;

// "Mai Tai (Difford's recipe)" e "Mai Tai Cocktail" são a mesma bebida.
export function tituloBase(titulo) {
  return titulo.toLowerCase().replace(/\s*\([^)]*\)?/g, '').replace(/\s+cocktail$/, '').trim();
}

// Os bitters não contam: são só gotas, e não fazem uma bebida ser alcoólica.
function temAlcool({ ingredientes }) {
  return ingredientes.some(({ nome }) => {
    const tipo = buscarNoCadastro(nome);
    return tipo !== null && tipo.alcool > 0 && !tipo.nome.startsWith('bitter');
  });
}

// Diz por que a receita fica de fora, ou null se ela serve.
export function motivoDeExclusao(receita, perfil) {
  if (SEM_ALCOOL.test(receita.titulo)) return 'sem álcool';
  if (perfil.desconhecidos.length > 0) return 'ingrediente fora do cadastro';
  if (!temAlcool(receita)) return 'sem álcool';
  return null;
}

const grupoDe = ({ perfil }) => [perfil.docura, perfil.forca, perfil.sensacoes[0]].join(' | ');
const ingredientesDe = ({ perfil }) => [...perfil.ingredientesPt].sort().join(' + ');
// Embaralha sempre do mesmo jeito: rodar de novo escolhe as mesmas bebidas.
const embaralhar = ({ receita }) => (receita.id * 7919) % 10007;

// Completa a lista pegando uma bebida de cada grupo por rodada, para os perfis raros
// também entrarem. Pula nomes repetidos e receitas com os mesmos ingredientes.
export function completarSelecao(fixas, candidatas, quantidade) {
  const escolhidas = [...fixas];
  const titulos = new Set(fixas.map(({ receita }) => tituloBase(receita.titulo)));
  const combinacoes = new Set(fixas.map(ingredientesDe));

  const grupos = new Map();
  const simples = candidatas.filter(
    ({ receita, perfil }) =>
      receita.ingredientes.length <= MAX_INGREDIENTES &&
      perfil.sensacoes.length > 0 && // sem sensação, a busca não teria como achar
      !receita.ingredientes.some(({ quantidade }) => MEDIDA_GRANDE.test(quantidade ?? '')),
  );
  for (const candidata of simples.sort((a, b) => embaralhar(a) - embaralhar(b))) {
    const grupo = grupoDe(candidata);
    if (!grupos.has(grupo)) grupos.set(grupo, []);
    grupos.get(grupo).push(candidata);
  }

  const ehNova = (candidata) =>
    !titulos.has(tituloBase(candidata.receita.titulo)) && !combinacoes.has(ingredientesDe(candidata));

  let filas = [...grupos.values()];
  while (escolhidas.length < quantidade && filas.length > 0) {
    for (const fila of filas) {
      if (escolhidas.length >= quantidade) break;
      while (fila.length > 0) {
        const candidata = fila.shift();
        if (!ehNova(candidata)) continue;
        escolhidas.push(candidata);
        titulos.add(tituloBase(candidata.receita.titulo));
        combinacoes.add(ingredientesDe(candidata));
        break;
      }
    }
    filas = filas.filter((fila) => fila.length > 0);
  }
  return escolhidas;
}
