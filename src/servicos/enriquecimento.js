// O código calcula o perfil da bebida; a LLM só transforma os fatos em texto.
import { conversar } from './ollama.js';
import { ESQUEMA_DESCRICAO, validarDescricao } from '../utils/descricao.js';
import { calcularOcasiao } from '../utils/ocasiao.js';
import { calcularPerfil } from '../utils/perfil.js';

const MAX_TENTATIVAS = 10;

const SISTEMA = `Você escreve descrições curtas de bebidas em português do Brasil.
Você recebe fatos já verificados. Escreva 1 ou 2 frases sobre como é a sensação de beber.
- Diga a doçura e as principais sensações com naturalidade.
- Depois de cada sensação vem o ingrediente que a causa. Nunca atribua uma sensação a outro ingrediente.
- Cite só ingredientes da lista. Não acrescente nenhum outro sabor ou textura.
- Não explique o preparo e não cite marcas.`;

// Bebidas de fora da amostra, já resolvidas, para mostrar o estilo esperado.
const EXEMPLOS = [
  {
    perfil: {
      docura: 'nada doce',
      sensacoes: ['forte', 'herbal'],
      origens: { doçura: [], forte: ['uísque'], herbal: ['vermute seco'] },
      ingredientesPt: ['uísque', 'vermute seco', 'bitter aromático'],
    },
    descricao: 'Seca e forte, com o uísque em primeiro plano e um final herbal de vermute. Para beber devagar.',
  },
  {
    perfil: {
      docura: 'muito doce',
      sensacoes: ['quente', 'cremosa', 'chocolate'],
      origens: { doçura: ['chocolate', 'açúcar'], quente: [], cremosa: ['leite'], chocolate: ['chocolate'] },
      ingredientesPt: ['rum', 'leite', 'chocolate', 'açúcar'],
    },
    descricao: 'Quente, cremosa e muito doce, com bastante chocolate e um fundo de rum. Reconfortante como uma sobremesa.',
  },
  {
    perfil: {
      docura: 'pouco doce',
      sensacoes: ['borbulhante', 'amarga', 'refrescante', 'cítrica'],
      origens: { doçura: ['água tônica'], borbulhante: ['água tônica'], amarga: ['água tônica'], refrescante: [], cítrica: ['limão'] },
      ingredientesPt: ['gin', 'água tônica', 'limão'],
    },
    descricao: 'Refrescante e cheia de bolhas, pouco doce, com o amargor da tônica e um toque de limão que limpa o paladar.',
  },
  {
    perfil: {
      docura: 'doce',
      sensacoes: ['refrescante', 'frutada', 'ácida'],
      origens: { doçura: ['açúcar'], refrescante: [], frutada: ['morango'], ácida: ['limão'] },
      ingredientesPt: ['rum', 'morango', 'limão', 'açúcar'],
    },
    descricao: 'Doce e suculenta, com sabor de morango e a acidez do limão para equilibrar. Refrescante e fácil de beber.',
  },
];

function montarPedido({ docura, sensacoes, origens, ingredientesPt }) {
  const comOrigem = (texto, nomes) => (nomes.length > 0 ? `${texto}: ${nomes.join(', ')}` : texto);
  // "nada doce" fazia o modelo escrever "doce"; "seca" não deixa essa dúvida.
  const linhaDocura = docura === 'nada doce' ? 'seca, sem doçura' : comOrigem(docura, origens.doçura);
  return [
    `Doçura: ${linhaDocura}`,
    'Sensações:',
    ...sensacoes.map((sensacao) => `- ${comOrigem(sensacao, origens[sensacao])}`),
    `Ingredientes: ${ingredientesPt.join(', ')}`,
  ].join('\n');
}

export async function enriquecerBebida(bebida) {
  const { desconhecidos, ...perfil } = calcularPerfil(bebida);
  if (desconhecidos.length > 0) {
    return { erro: `fora do cadastro: ${desconhecidos.join(', ')}` };
  }

  const motivos = [];
  for (let tentativa = 1; tentativa <= MAX_TENTATIVAS; tentativa++) {
    const resposta = await conversar({
      sistema: SISTEMA,
      exemplos: EXEMPLOS.map(({ perfil: exemplo, descricao }) => ({
        pedido: montarPedido(exemplo),
        resposta: { descricao },
      })),
      usuario: montarPedido(perfil),
      esquema: ESQUEMA_DESCRICAO,
      semente: tentativa, // muda a cada tentativa, senão a resposta seria a mesma
    });
    try {
      return { ...perfil, ocasiao: calcularOcasiao(perfil), descricao: validarDescricao(resposta, perfil) };
    } catch (erro) {
      motivos.push(erro.message);
      console.log(`    tentativa ${tentativa} rejeitada: ${erro.message}\n      ${resposta}`);
    }
  }
  return { erro: motivos.at(-1) };
}
