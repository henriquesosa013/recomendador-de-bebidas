// Formato e validação da descrição escrita pela LLM.
const MIN_TAMANHO = 40;
const MAX_TAMANHO = 400;

export const ESQUEMA_DESCRICAO = {
  type: 'object',
  properties: { descricao: { type: 'string' } },
  required: ['descricao'],
};

// Se o texto citar algo da esquerda, a bebida precisa ter algo da direita
// entre as sensações ou os ingredientes. É o que barra "pimenta" num Mojito.
const PRECISA_DE_PROVA = [
  [/\bquentes?\b/, /quente/],
  [/refresc/, /refrescante/],
  [/borbulh|bolhas|espumante|efervesc|com gás/, /borbulhante/],
  [/cremos|\bcreme\b|\bleite\b/, /cremosa|creme|leite/],
  [/piment\w*|picant\w*|ardid\w*|ardência/, /picante|piment/],
  [/leite condensado|caramelo/, /condensado|caramelo/],
  [/gengibre/, /gengibre/],
  [/hortelã|\bmenta|mentolad/, /hortelã|menta/],
  [/manjericão/, /manjericão/],
  [/defumad|turfad/, /defumada/],
  [/\bcafé/, /café/],
  [/chocolate|cacau/, /chocolate|cacau/],
  [/abacaxi/, /abacaxi/],
  [/\bcoco\b/, /coco/],
  [/tropica/, /tropical/],
  [/canela/, /canela|especiarias/],
  [/baunilha/, /baunilha/],
  [/morango/, /morango|frutas vermelhas/],
  [/framboesa/, /framboesa|frutas vermelhas/],
  [/laranja/, /laranja/],
  [/limão/, /limão/],
  [/\bmel\b/, /\bmel\b/],
  [/amarg/, /amarg|bitter|café/],
  [/salgad/, /salgada|\bsal\b/],
];

// Palavras que ligam a frase a uma sensação do perfil.
const PALAVRA_DA_SENSACAO = [
  [/doçura|\bdoces?/, 'doçura'], [/acidez|ácid[ao]s?/, 'ácida'], [/cítric[ao]s?/, 'cítrica'],
  [/picância|picantes?/, 'picante'], [/amargor|amargura|amarg[ao]s?/, 'amarga'],
  [/salgad[ao]s?/, 'salgada'], [/defumad[ao]s?/, 'defumada'], [/cremosidade|cremos[ao]s?/, 'cremosa'],
  [/mentolad[ao]s?/, 'mentolada'], [/herba(?:l|is)|herbáce[ao]s?/, 'herbal'],
  [/aveludad[ao]s?/, 'aveludada'], [/frutad[ao]s?/, 'frutada'], [/bolhas/, 'borbulhante'],
];
// Erros de português que o modelo repete, palavras em inglês e restos de JSON.
const TEXTO_RUIM = /\bfora (doce|do comum)|\bfortes? doce|\b(dash|blend|mix of)\b|[{}]/;
const PALAVRAS_GENERICAS = ['licor', 'xarope', 'vinho', 'água', 'suco', 'fruta', 'frutas', 'creme'];

function foiCitado(ingrediente, trecho) {
  if (trecho.includes(ingrediente)) return true;
  const palavras = ingrediente.split(/[\s-]+/).filter((p) => p.length > 2 && !PALAVRAS_GENERICAS.includes(p));
  return palavras.some((palavra) => trecho.split(/\s+/).includes(palavra));
}

// Pega ligações erradas, como "acidez da clara de ovo": o cadastro diz que a acidez
// vem do limão. Só confere o formato "<sensação> de/do/da <ingrediente>".
function conferirLigacoes(texto, origens, ingredientesPt) {
  for (const [palavra, sensacao] of PALAVRA_DA_SENSACAO) {
    const ligacao = new RegExp(`(?:${palavra.source})\\s+d[aeo]s?\\s+([^,.;]+?)(?=[,.;]|\\s(?:e|com|que|para)\\s|$)`, 'g');
    for (const [frase, trecho] of texto.matchAll(ligacao)) {
      const citados = ingredientesPt.filter((ingrediente) => foiCitado(ingrediente, trecho));
      const certos = origens[sensacao] ?? [];
      const nomeJaDiz = citados.some((ingrediente) => palavra.test(ingrediente) || (sensacao === 'amarga' && /bitter/.test(ingrediente)));
      if (citados.length > 0 && !nomeJaDiz && !citados.some((c) => certos.includes(c))) {
        throw new Error(`ligação errada: "${frase}"`);
      }
    }
  }
}

export function validarDescricao(textoJson, perfil) {
  let descricao;
  try {
    descricao = JSON.parse(textoJson)?.descricao;
  } catch {
    throw new Error('a resposta não é um JSON válido');
  }
  return conferirTexto(descricao, perfil);
}

// Confere um texto da LLM contra os fatos da bebida. Devolve o texto limpo ou lança erro.
export function conferirTexto(descricao, { docura, sensacoes, origens, ingredientesPt }) {
  const texto = typeof descricao === 'string' ? descricao.trim() : '';
  if (texto.length < MIN_TAMANHO || texto.length > MAX_TAMANHO) {
    throw new Error(`tamanho inválido: ${texto.length} caracteres`);
  }

  // "Ideal para um dia quente" fala do clima, não da temperatura da bebida.
  const minusculo = texto.toLowerCase().replace(/\b(dia|noite|tarde|clima|tempo)s? (mais |bem |muito )?quentes?\b/g, '$1');
  const provas = [...sensacoes, ...ingredientesPt].join(' | ');
  for (const [citado, prova] of PRECISA_DE_PROVA) {
    const achado = minusculo.match(citado);
    if (achado && !prova.test(provas)) throw new Error(`citou "${achado[0]}", que a bebida não tem`);
  }
  conferirLigacoes(minusculo, origens, ingredientesPt);
  const ruim = minusculo.match(TEXTO_RUIM);
  if (ruim) throw new Error(`texto ruim: "${ruim[0]}"`);
  // "Doce do açúcar" explica de onde vem; "doce e refrescante" diz que a bebida é doce.
  if (docura === 'pouco doce' && /^(muito )?doce\b|\b(e|bem) doce\b(?! d[aeo]s? )/.test(minusculo)) {
    throw new Error('chamou de doce uma bebida pouco doce');
  }
  if (docura === 'nada doce' && /\b(doce|adocicad\w*|doçura)\b/.test(minusculo.replace(/(nada|não é|sem ser) doce|sem (?:qualquer |nenhuma )?doçura/g, ''))) {
    throw new Error('chamou de doce uma bebida nada doce');
  }
  if (['doce', 'muito doce'].includes(docura) && /\bsec[ao]s?\b/.test(minusculo.replace(/(vermute|jerez) seco/g, ''))) {
    throw new Error('chamou de seca uma bebida doce');
  }
  return texto;
}
