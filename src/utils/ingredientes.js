// Converte o texto da coluna "ingredients", que é uma lista do Python:
//   "[['4.5 cl', 'Dry Gin'], ['1 dash', \"Angostura's Bitters\"]]"
// em objetos: [{ quantidade: '4.5 cl', nome: 'Dry Gin' }, ...]
//
// Trocar ' por " e usar JSON.parse quebraria em nomes com apóstrofo, e eval
// executaria código vindo de um arquivo baixado. Por isso lemos caractere a caractere.

const ESCAPES = { n: '\n', t: '\t', r: '\r', '\\': '\\', "'": "'", '"': '"' };
const DIGITOS_HEX = { x: 2, u: 4, U: 8 };

function lerListaPython(texto) {
  let pos = 0;

  function falhar(motivo) {
    throw new Error(`${motivo} na posição ${pos}`);
  }

  function pularEspacos() {
    while (/\s/.test(texto[pos] ?? '')) pos++;
  }

  function lerTexto() {
    const aspas = texto[pos++];
    let resultado = '';
    while (texto[pos] !== aspas) {
      if (pos >= texto.length) falhar('Texto sem aspas de fechamento');
      if (texto[pos] !== '\\') {
        resultado += texto[pos++];
        continue;
      }
      const codigo = texto[pos + 1];
      pos += 2;
      if (codigo in ESCAPES) {
        resultado += ESCAPES[codigo];
      } else if (codigo in DIGITOS_HEX) {
        const hex = texto.slice(pos, pos + DIGITOS_HEX[codigo]);
        if (hex.length !== DIGITOS_HEX[codigo] || !/^[\da-f]+$/i.test(hex)) {
          falhar('Escape inválido');
        }
        resultado += String.fromCodePoint(parseInt(hex, 16));
        pos += hex.length;
      } else {
        falhar('Escape desconhecido');
      }
    }
    pos++;
    return resultado;
  }

  function lerLista() {
    const itens = [];
    pos++;
    pularEspacos();
    while (texto[pos] !== ']') {
      itens.push(lerValor());
      pularEspacos();
      if (texto[pos] === ',') {
        pos++;
        pularEspacos();
      } else if (texto[pos] !== ']') {
        falhar('Esperava "," ou "]"');
      }
    }
    pos++;
    return itens;
  }

  function lerValor() {
    pularEspacos();
    if (texto[pos] === '[') return lerLista();
    if (texto[pos] === "'" || texto[pos] === '"') return lerTexto();
    if (texto.startsWith('None', pos)) {
      pos += 4;
      return null;
    }
    return falhar('Valor inesperado');
  }

  const valor = lerValor();
  pularEspacos();
  if (pos !== texto.length) falhar('Sobrou texto');
  return valor;
}

export function converterIngredientes(texto) {
  const lista = lerListaPython(texto);
  if (!Array.isArray(lista) || lista.length === 0) {
    throw new Error('A lista de ingredientes está vazia ou não é uma lista');
  }

  return lista.map((item, indice) => {
    if (!Array.isArray(item) || item.length !== 2) {
      throw new Error(`Ingrediente ${indice + 1} não é um par [quantidade, nome]`);
    }
    const [quantidade, nome] = item;
    if (typeof nome !== 'string' || nome.trim() === '') {
      throw new Error(`Ingrediente ${indice + 1} está sem nome`);
    }
    if (quantidade !== null && typeof quantidade !== 'string') {
      throw new Error(`Ingrediente ${indice + 1} tem quantidade inválida`);
    }
    return { quantidade: quantidade?.trim() || null, nome: nome.trim() };
  });
}
