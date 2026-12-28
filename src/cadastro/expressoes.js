// Expressões que a pessoa pode escrever e o que elas pedem.
// "sim" vale para a expressão normal; "nao" vale quando ela é negada ("sem doçura").
//
// docura e forca  valores aceitos do perfil
// quente          true = servida quente, false = servida gelada
// quer e evita    sensações que a bebida deve ter ou não ter
const DOCE = { docura: ['doce', 'muito doce'] };
const POUCO_DOCE = { docura: ['nada doce', 'pouco doce'] };
const FORTE = { forca: ['forte'] };
const FRACA = { forca: ['fraco', 'médio'] };
const DIA_QUENTE = { quente: false, quer: ['refrescante'] };

const sensacao = (nome, termos) => ({ termos, sim: { quer: [nome] }, nao: { evita: [nome] } });

export const CONCEITOS = [
  { termos: ['doce', 'docinho', 'adocicado', 'doçura', 'açúcar'], sim: DOCE, nao: POUCO_DOCE },
  { termos: ['seco'], sim: { docura: ['nada doce'] }, nao: DOCE },
  // "alcoólico" sozinho não conta: todas as bebidas são.
  { termos: ['forte', 'potente', 'muito álcool', 'mais álcool', 'bastante álcool', 'bem alcoólico', 'muito alcoólico'], sim: FORTE, nao: FRACA },
  { termos: ['leve', 'fraco', 'suave', 'pouco álcool', 'menos álcool'], sim: FRACA, nao: FORTE },
  { termos: ['sem álcool', 'zero álcool', 'não alcoólico'], sim: { semAlcool: true } },

  { termos: ['quente', 'quentinho', 'noite fria', 'dia frio', 'inverno'], sim: { quente: true }, nao: { quente: false } },
  { termos: ['gelado', 'geladinho', 'frio'], sim: { quente: false }, nao: { quente: true } },
  { termos: ['dia quente', 'noite quente', 'dia calor', 'calor', 'verão', 'praia', 'piscina'], sim: DIA_QUENTE },

  { termos: ['sobremesa'], sim: { ...DOCE, quer: ['cremosa'] } },
  sensacao('refrescante', ['refrescante', 'fresco', 'fresquinho']),
  sensacao('cremosa', ['cremoso', 'creme', 'cremosidade']),
  sensacao('picante', ['picante', 'apimentado', 'ardido', 'pimenta', 'gengibre']),
  sensacao('amarga', ['amargo', 'amarguinho', 'amargor']),
  sensacao('ácida', ['ácido', 'azedo', 'azedinho', 'acidez']),
  sensacao('cítrica', ['cítrico', 'limão', 'laranja']),
  sensacao('frutada', ['frutado', 'fruta', 'frutas vermelhas']),
  sensacao('tropical', ['tropical', 'abacaxi', 'coco']),
  sensacao('café', ['café', 'acordar', 'acordado']),
  sensacao('chocolate', ['chocolate', 'cacau']),
  sensacao('mentolada', ['menta', 'hortelã', 'mentolado']),
  sensacao('defumada', ['defumado', 'turfado']),
  sensacao('salgada', ['salgado', 'salgadinho']),
  sensacao('herbal', ['herbal', 'ervas', 'manjericão']),
  sensacao('especiada', ['especiado', 'especiarias', 'canela', 'cravo']),
  sensacao('borbulhante', ['borbulhante', 'gás', 'bolhas', 'bolhinhas', 'espumante']),
];

export const NEGACOES = [
  'sem', 'não', 'nada', 'nem', 'pouco', 'menos', 'nada muito', 'não muito', 'não tão',
  'sem muito', 'não quero', 'não gosto', 'odeio',
];
