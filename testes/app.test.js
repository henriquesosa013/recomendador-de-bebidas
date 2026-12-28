// Roda o public/app.js com uma página de mentira: só o que ele usa do navegador.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const TITULO = 'Que drink combina?';
const esperar = () => new Promise((pronto) => setTimeout(pronto, 5));

function criarElemento() {
  const ouvintes = {};
  return {
    dataset: {}, style: { setProperty() {} }, filhos: [], value: '', textContent: '',
    append(...itens) { this.filhos.push(...itens); },
    prepend(...itens) { this.filhos.unshift(...itens); },
    replaceChildren(...itens) { this.filhos = itens; },
    after() {}, setAttribute() {}, focus() {},
    addEventListener(nome, funcao) { ouvintes[nome] = funcao; },
    disparar(nome) { ouvintes[nome]({ preventDefault() {} }); },
  };
}

let numero = 0;
async function abrirPagina(responder) {
  const elementos = {};
  const pegar = (seletor) => (elementos[seletor] ??= criarElemento());
  const location = { pathname: '/azul.html', search: '' };
  const mudarEndereco = (_, __, url) => { location.search = url.includes('?') ? url.slice(url.indexOf('?')) : ''; };
  const chamadas = [];
  Object.assign(globalThis, {
    document: { title: TITULO, body: criarElemento(), querySelector: pegar, createElement: criarElemento },
    window: { addEventListener() {} },
    location,
    history: { pushState: mudarEndereco, replaceState: mudarEndereco },
    scrollTo() {},
    fetch: async (url, opcoes) => {
      chamadas.push(opcoes);
      return responder(chamadas.length, opcoes);
    },
  });
  await import(`../public/app.js?pagina=${numero++}`); // o número faz o módulo rodar de novo
  return {
    chamadas, location,
    estado: () => document.body.dataset.estado,
    recado: () => pegar('#recado').textContent,
    async pesquisar(texto) {
      pegar('#pedido').value = texto;
      pegar('#formulario').disparar('submit');
      await esperar();
    },
  };
}

const responderCom = (corpo) => ({ ok: true, json: async () => corpo });
const AVISO = { aviso: 'Ainda não temos bebidas sem álcool.', recomendacoes: [] };

test('resposta 200 que não dá para ler mostra erro e não fica guardada', async () => {
  const pagina = await abrirPagina((vez) =>
    vez === 1 ? { ok: true, json: async () => { throw new TypeError('terminated'); } } : responderCom(AVISO));
  await pagina.pesquisar('sem álcool');
  assert.equal(pagina.estado(), 'erro');
  assert.match(pagina.recado(), /incompleta/);
  await pagina.pesquisar('sem álcool');
  assert.equal(pagina.estado(), 'aviso');
  assert.equal(pagina.chamadas.length, 2);
});

test('só guarda resposta com aviso ou recomendações', async () => {
  const pagina = await abrirPagina((vez) => responderCom(vez === 1 ? {} : AVISO));
  await pagina.pesquisar('sem álcool');
  assert.equal(pagina.estado(), 'erro');
  await pagina.pesquisar('sem álcool');
  await pagina.pesquisar('sem álcool');
  assert.equal(pagina.estado(), 'aviso');
  assert.equal(pagina.chamadas.length, 2); // a terceira veio da memória
});

test('erro da API sem corpo legível continua com a mensagem padrão', async () => {
  const pagina = await abrirPagina(() => ({ ok: false, json: async () => { throw new SyntaxError('html'); } }));
  await pagina.pesquisar('azedo');
  assert.equal(pagina.recado(), 'O servidor não respondeu como esperado.');
});

test('leitura cancelada não vira mensagem de erro', async () => {
  const pagina = await abrirPagina(() => ({
    ok: true, json: async () => { throw new DOMException('cancelada', 'AbortError'); },
  }));
  await pagina.pesquisar('azedo');
  assert.equal(pagina.estado(), 'buscando');
});

test('texto curto cancela a busca e volta título e endereço', async () => {
  let entregar;
  const pagina = await abrirPagina(() => new Promise((pronto) => { entregar = pronto; }));
  await pagina.pesquisar('defumado e forte');
  assert.equal(pagina.location.search, '?pedido=defumado+e+forte');
  await pagina.pesquisar('ab');
  assert.equal(pagina.chamadas[0].signal.aborted, true);
  assert.equal(document.title, TITULO);
  assert.equal(pagina.location.search, '');

  entregar(responderCom(AVISO)); // chegou tarde: não pode trocar a tela
  await esperar();
  assert.equal(pagina.estado(), 'inicio');
});
