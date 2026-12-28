// RAG: a busca escolhe as bebidas e a LLM explica, usando só os dados recebidos.
import { conferirContradicoes } from '../utils/contradicoes.js';
import { conferirTexto } from '../utils/descricao.js';
import { montarReceita } from '../utils/receita-pt.js';
import { ehSobreBebida } from './assunto.js';
import { buscarBebidas } from './busca.js';
import { conversar } from './ollama.js';

const QUANTIDADE = 3;
const MAX_TENTATIVAS = 3;

const SISTEMA = `Você é um bartender e responde em português do Brasil.
Você recebe fatos já verificados de uma bebida. Em "motivo", escreva uma única frase curta, de até 25 palavras, que dê vontade de beber.
- Comece pelo que está em "Destaque" e diga de qual ingrediente isso vem.
- Depois de cada sensação vem o ingrediente que a causa. Não atribua a outro ingrediente.
- Use só os fatos recebidos. Não invente sabores e não diga o que a bebida não é.`;

const ESQUEMA_MOTIVO = {
  type: 'object',
  properties: { motivo: { type: 'string' } },
  required: ['motivo'],
};

// Bebidas de fora da base, para mostrar o estilo esperado.
const EXEMPLOS = [
  {
    bebida: {
      docura: 'doce', forca: 'médio', cumpre: ['doce', 'refrescante'],
      sensacoes: ['refrescante', 'frutada', 'ácida'],
      origens: { doçura: ['açúcar'], frutada: ['maracujá'], ácida: ['maracujá'] },
      ingredientesPt: ['vodca', 'maracujá', 'açúcar'],
    },
    motivo: 'Doce e refrescante na medida, com o maracujá trazendo fruta e uma acidez que pede mais um gole.',
  },
  {
    bebida: {
      docura: 'nada doce', forca: 'forte', cumpre: ['forte'],
      sensacoes: ['forte', 'herbal'],
      origens: { forte: ['rum envelhecido'], herbal: ['licor de ervas'] },
      ingredientesPt: ['rum envelhecido', 'licor de ervas'],
    },
    motivo: 'O rum envelhecido chega forte e sem rodeios, e o licor de ervas deixa um final herbal para beber devagar.',
  },
];

function descreverFatos({ docura, forca, sensacoes, origens, ingredientesPt, cumpre }) {
  const comOrigem = (texto, nomes = []) => (nomes.length > 0 ? `${texto} (${nomes.join(', ')})` : texto);
  return [
    `Destaque: ${(cumpre.length > 0 ? cumpre : sensacoes.slice(0, 2)).join(', ')}`,
    // Como no enriquecimento: "nada doce" fazia o modelo escrever "doce".
    `Doçura: ${docura === 'nada doce' ? 'seca, sem doçura' : comOrigem(docura, origens.doçura)}`,
    `Teor alcoólico: ${forca}`,
    `Sensações: ${sensacoes.map((sensacao) => comOrigem(sensacao, origens[sensacao])).join('; ')}`,
    `Ingredientes: ${ingredientesPt.join(', ')}`,
  ].join('\n');
}

// Lê a resposta da LLM. Devolve o motivo ou lança erro se ele não passar na conferência.
export function validarMotivo(textoJson, bebida) {
  const motivo = conferirTexto(JSON.parse(textoJson)?.motivo, bebida);
  conferirContradicoes(motivo, bebida);
  return motivo;
}

// Texto simples feito pelo código, para quando a LLM não acerta: a API sempre responde.
export function motivoPadrao({ docura, forca, sensacoes, ingredientesPt }) {
  return (
    `Bebida ${docura}, de teor alcoólico ${forca}. Sensações: ${sensacoes.join(', ')}. ` +
    `Leva ${ingredientesPt.join(', ')}.`
  );
}

// O que falta quem diz é o código: a LLM errava ou escondia. Ex.: "não é forte".
export function avisarFalta(falta) {
  if (falta.length === 0) return '';
  const partes = falta.map((nome) => {
    const sensacao = nome.replace('sem ser ', '');
    const verbo = ['café', 'chocolate', 'teor médio'].includes(sensacao) ? 'tem' : 'é';
    return `${nome === sensacao ? 'não ' : ''}${verbo} ${sensacao}`;
  });
  return ` Só um aviso: ${partes.join(' e ')}.`;
}

// Uma bebida por vez: com as três juntas, o modelo repetia a mesma frase.
async function explicar(bebida) {
  for (let tentativa = 1; tentativa <= MAX_TENTATIVAS; tentativa++) {
    const resposta = await conversar({
      sistema: SISTEMA,
      exemplos: EXEMPLOS.map(({ bebida: exemplo, motivo }) => ({
        pedido: descreverFatos(exemplo),
        resposta: { motivo },
      })),
      usuario: descreverFatos(bebida),
      esquema: ESQUEMA_MOTIVO,
      semente: tentativa,
      maxTokens: 150,
    });
    try {
      return { motivo: validarMotivo(resposta, bebida), motivoEscritoPor: 'llm' };
    } catch {
      // Texto reprovado: tentamos de novo com outra semente.
    }
  }
  return { motivo: motivoPadrao(bebida), motivoEscritoPor: 'codigo' };
}

export async function recomendar(bebidas, pedido) {
  const { preferencias, resultados, ...sinais } = await buscarBebidas(bebidas, pedido, QUANTIDADE);

  // Quem pede sem álcool pode ter um motivo sério: melhor não sugerir nada do que sugerir errado.
  if (preferencias.semAlcool) {
    return { pedido, aviso: 'Ainda não temos bebidas sem álcool.', recomendacoes: [] };
  }

  if (!(await ehSobreBebida(pedido, sinais))) {
    return { pedido, aviso: 'Não encontrei uma bebida para esse pedido. Tente descrever um sabor ou uma sensação.', recomendacoes: [] };
  }

  const recomendacoes = [];
  for (const bebida of resultados) {
    const { motivo, motivoEscritoPor } = await explicar(bebida);
    recomendacoes.push({
      id: bebida.id,
      titulo: bebida.titulo,
      copo: bebida.copo,
      motivo: motivo + avisarFalta(bebida.falta),
      motivoEscritoPor,
      docura: bebida.docura,
      forca: bebida.forca,
      sensacoes: bebida.sensacoes,
      ingredientes: bebida.ingredientesPt,
      receita: montarReceita(bebida),
      nota: Number(bebida.nota.toFixed(3)),
    });
  }
  return { pedido, recomendacoes };
}
