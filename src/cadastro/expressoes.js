// Expressões que a pessoa pode escrever e o que elas pedem.
// "sim" vale para a expressão normal; "nao" vale quando ela é negada ("não muito doce").
// "zero" vale quando a negação é total ("nada doce"). Sem ele, a negação total usa o "nao".
// "menos" vale quando a negação só fala de quantidade ("não muito gin"). Sem ele, usa o "nao".
//
// docura e forca  valores aceitos do perfil
// quente          true = servida quente, false = servida gelada
// quer e evita    sensações que a bebida deve ter ou não ter
// leva e naoLeva  destilados que a bebida deve ter ou não ter
const DOCE = { docura: ['doce', 'muito doce'] };
const POUCO_DOCE = { docura: ['nada doce', 'pouco doce'] };
const NADA_DOCE = { docura: ['nada doce'] };
const FORTE = { forca: ['forte'] };
const NAO_FORTE = { forca: ['fraco', 'médio'] };
const FRACA = { forca: ['fraco'] };
const NAO_FRACA = { forca: ['médio', 'forte'] };
const DIA_QUENTE = { quente: false, quer: ['refrescante'] };

const sensacao = (nome, termos) => ({ termos, sim: { quer: [nome] }, nao: { evita: [nome] } });
// "Um pouco de gin" ainda pede gin. "Menos gin" não pede nem recusa.
const destilado = (nome, termos) => ({
  termos: [...termos, ...termos.map((termo) => `pouco ${termo}`)],
  sim: { leva: [nome] }, nao: { naoLeva: [nome] }, menos: {},
});

export const CONCEITOS = [
  { termos: ['doce', 'docinho', 'adocicado', 'doçura', 'açúcar'], sim: DOCE, nao: POUCO_DOCE, zero: NADA_DOCE },
  { termos: ['seco'], sim: NADA_DOCE, nao: DOCE },
  // "alcoólico" sozinho não conta: todas as bebidas são.
  { termos: ['forte', 'potente', 'muito álcool', 'mais álcool', 'bastante álcool', 'bem alcoólico', 'muito alcoólico'], sim: FORTE, nao: NAO_FORTE },
  { termos: ['suave', 'menos álcool'], sim: NAO_FORTE, nao: FORTE },
  { termos: ['leve', 'levinho', 'fraco', 'fraquinho', 'pouco álcool', 'pouco alcoólico', 'pouquíssimo álcool'], sim: FRACA, nao: NAO_FRACA },
  { termos: ['quase sem álcool', 'quase nada álcool', 'quase zero álcool', 'quase nada alcoólico', 'quase não alcoólico', 'quase sem nada álcool'], sim: FRACA },
  { termos: ['baixo teor álcool', 'baixo teor alcoólico', 'teor alcoólico baixo'], sim: FRACA },
  { termos: ['baixo teor açúcar'], sim: POUCO_DOCE },
  // "Leve toque de limão" fala do sabor: reconhecer a expressão impede que "leve" vire força.
  { termos: ['leve toque', 'toque leve'], sim: {} },
  // Melhor errar para o lado do aviso: quem pede isso pode ter um motivo sério.
  { termos: ['sem álcool', 'zero álcool', 'nada álcool', 'nenhum álcool', 'não alcoólico', 'nada alcoólico'], sim: { semAlcool: true } },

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

  destilado('uísque', ['uísque', 'whisky', 'whiskey', 'bourbon', 'scotch']),
  destilado('gin', ['gin']),
  destilado('rum', ['rum']),
  destilado('vodka', ['vodka', 'vodca']),
  destilado('tequila', ['tequila']),
  destilado('mezcal', ['mezcal']),
  destilado('cachaça', ['cachaça', 'pinga']),
  destilado('conhaque', ['conhaque', 'cognac', 'brandy']),
  destilado('calvados', ['calvados']),
  destilado('pisco', ['pisco']),
  destilado('grappa', ['grappa', 'grapa']),
];

export const NEGACOES_DE_QUANTIDADE = [
  'pouco', 'menos', 'nada muito', 'não muito', 'não tão', 'nem muito', 'nem tão', 'sem muito', 'não quero muito',
  'quase sem', 'quase nada', 'quase zero',
];
export const NEGACOES = [
  'sem', 'não', 'nada', 'nem', 'nunca', 'nunca bebo', 'não quero', 'não gosto', 'não gosto muito', 'não curto', 'não suporto',
  'não bebo', 'não tomo', 'não posso', 'não posso beber', 'não posso tomar', 'não leva', 'não leve', 'não tem',
  'não tenha', 'não pode ter', 'odeio', 'detesto', 'evito', 'evitar', 'exceto', 'tudo menos', 'qualquer menos',
  'alérgico', 'alergia', 'intolerante', 'intolerância',
];
export const NEGACOES_TOTAIS = ['sem', 'nada', 'zero', 'nenhum'];
