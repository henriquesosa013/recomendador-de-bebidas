// Os nomes das preferências conferidas na busca. São escritos e lidos só aqui: quem mudar
// um texto não precisa procurar quem depende dele.
export const nomeSemSer = (sensacao) => `sem ser ${sensacao}`;
export const nomeLeva = (destilados) => `leva ${destilados.join(' ou ')}`;
// Para quem tem o destilado, mas menos do que uma dose.
export const nomeDose = (destilados) => `leva uma dose de ${destilados.join(' ou ')}`;
export const nomeNaoLeva = (destilado) => `não leva ${destilado}`;

export const falaDeDestilado = (nome) => /^(não )?leva /.test(nome);

// "Cremosa" e "cremoso" têm a mesma raiz. Sem o "teor", "teor alcoólico médio" também é achado.
export const raizDe = (nome) => nome.replace(/^(teor|leva) /, '').replace(/[ao]$/, '');

// Diz o que faltou: "forte" → "não é forte", "sem ser leve" → "é leve", "leva gin" → "não leva gin".
export function dizerFalta(nome) {
  if (nome.startsWith('não leva ')) return nome.replace('não ', '');
  if (nome.startsWith('leva uma dose ')) return nome.replace('uma dose', 'só um pouco');
  if (nome.startsWith('leva ')) return `não ${nome}`;
  const sensacao = nome.replace('sem ser ', '');
  const verbo = ['café', 'chocolate', 'teor médio'].includes(sensacao) ? 'tem' : 'é';
  return `${nome === sensacao ? 'não ' : ''}${verbo} ${sensacao}`;
}
