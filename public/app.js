import { corDaBebida, desenharCopo, tipoDoCopo } from './desenho.js';

const MIN_CARACTERES = 3;
const AVISO_DEMORA_MS = 12000;
const DOCURAS = ['nada doce', 'pouco doce', 'doce', 'muito doce'];
const FORCAS = ['fraco', 'médio', 'forte'];

const pagina = document.body;
const formulario = document.querySelector('#formulario');
const campo = document.querySelector('#pedido');
const recado = document.querySelector('#recado');
const exemplos = document.querySelector('#exemplos');
const resultados = document.querySelector('#resultados');

const TITULO = document.title;
const voltar = criar('button', 'voltar', 'Voltar ao início');
voltar.type = 'button';
recado.after(voltar);

document.querySelector('#prateleira').innerHTML =
  ['coupe', 'alto', 'martini', 'baixo', 'flute', 'taca', 'caneca'].map((tipo) => desenharCopo(tipo)).join('');

// textContent, e não innerHTML: o motivo é escrito pela LLM.
function criar(etiqueta, classe, texto) {
  const elemento = document.createElement(etiqueta);
  if (classe) elemento.className = classe;
  if (texto) elemento.textContent = texto;
  return elemento;
}

function criarMedida(nome, valor, escala) {
  const linha = criar('div', 'medida');
  const pontos = criar('span', 'pontos');
  pontos.setAttribute('aria-hidden', 'true');
  escala.forEach((_, i) => pontos.append(criar('i', i <= escala.indexOf(valor) ? 'cheio' : '')));
  const descricao = criar('dd', '', valor);
  descricao.prepend(pontos);
  linha.append(criar('dt', '', nome), descricao);
  return linha;
}

function criarLinha(nome, itens) {
  const linha = criar('div', 'linha');
  linha.append(criar('dt', '', nome), criar('dd', '', itens.join(', ')));
  return linha;
}

function criarReceita({ ingredientes, preparo }) {
  const receita = criar('div', 'receita');
  const lista = criar('ul');
  for (const { quantidade, nome, original } of ingredientes) {
    const item = criar('li');
    const descricao = criar('span', '', nome);
    if (original) descricao.append(criar('small', '', original));
    item.append(criar('b', '', quantidade), descricao);
    lista.append(item);
  }
  receita.append(criar('h3', '', 'Receita'), lista);
  if (preparo.length > 0) {
    const passos = criar('ol');
    passos.append(...preparo.map((passo) => criar('li', '', passo)));
    receita.append(criar('h3', '', 'Preparo'), passos);
  }
  return receita;
}

function criarDrink(drink) {
  const artigo = criar('article', 'drink');
  const cor = corDaBebida(drink);
  artigo.style.setProperty('--cor-drink', cor); // usada pela versão colorida
  const figura = criar('div', 'figura');
  figura.innerHTML = desenharCopo(tipoDoCopo(drink.copo), { cor, sensacoes: drink.sensacoes });

  const texto = criar('div', 'texto');
  const ficha = criar('dl', 'ficha');
  ficha.append(
    criarMedida('Doçura', drink.docura, DOCURAS),
    criarMedida('Álcool', drink.forca, FORCAS),
    criarLinha('Sensações', drink.sensacoes),
  );
  texto.append(criar('h2', '', drink.titulo), criar('p', 'motivo', drink.motivo), ficha, criarReceita(drink.receita));
  artigo.append(figura, texto);
  return artigo;
}

function mudarEstado(estado, mensagem = '') {
  pagina.dataset.estado = estado;
  recado.textContent = mensagem;
}

async function pedirDrinks(pedido, signal) {
  const resposta = await fetch('/recomendar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pedido }),
    signal,
  });
  const corpo = await resposta.json().catch((erro) => {
    if (erro.name === 'AbortError') throw erro;
    if (resposta.ok) throw new Error('A resposta chegou incompleta. Tente de novo.');
    return {};
  });
  if (!resposta.ok) throw new Error(corpo.erro ?? 'O servidor não respondeu como esperado.');
  return corpo;
}

let buscaAtual = null;
const respostas = new Map(); // voltar e avançar no navegador não precisam chamar a LLM de novo

function mostrarInicio() {
  buscaAtual?.abort();
  buscaAtual = null;
  campo.value = '';
  document.title = TITULO;
  resultados.replaceChildren();
  mudarEstado('inicio');
}

async function buscar(pedido) {
  buscaAtual?.abort(); // um pedido novo substitui o anterior
  if (pedido.length < MIN_CARACTERES) {
    buscaAtual = null;
    document.title = TITULO;
    history.replaceState(null, '', location.pathname);
    mudarEstado('inicio', 'Escreva pelo menos uma palavra, como “azedo” ou “cremoso”.');
    resultados.replaceChildren();
    campo.focus();
    return;
  }

  const busca = new AbortController();
  buscaAtual = busca;
  resultados.replaceChildren();
  document.title = `${pedido} | ${TITULO}`;
  mudarEstado('buscando', 'Escolhendo três drinks e escrevendo o motivo de cada um.');
  const demora = setTimeout(() => {
    recado.textContent = 'Ainda escrevendo. A primeira busca demora mais, porque os modelos estão carregando.';
  }, AVISO_DEMORA_MS);

  try {
    const resposta = respostas.get(pedido) ?? (await pedirDrinks(pedido, busca.signal));
    if (busca !== buscaAtual) return;
    const { aviso, recomendacoes } = resposta;
    if (aviso || Array.isArray(recomendacoes)) respostas.set(pedido, resposta);
    if (aviso) return mudarEstado('aviso', aviso);
    resultados.append(...recomendacoes.map(criarDrink));
    pagina.style.setProperty('--cor-drink', corDaBebida(recomendacoes[0]));
    mudarEstado('pronto', `Drinks para “${pedido}”.`);
  } catch (erro) {
    if (busca !== buscaAtual || erro.name === 'AbortError') return;
    const semConexao = erro instanceof TypeError;
    mudarEstado('erro', semConexao ? 'Não consegui falar com a API. Veja se ela está rodando e tente de novo.' : erro.message);
  } finally {
    clearTimeout(demora);
  }
}

// Cada pesquisa tem o seu endereço (?pedido=...), então dá para voltar, atualizar e salvar o link.
const pedidoDoEndereco = () => new URLSearchParams(location.search).get('pedido')?.trim() ?? '';

function pesquisar(pedido) {
  if (pedido.length >= MIN_CARACTERES && pedido !== pedidoDoEndereco()) {
    history.pushState(null, '', `?${new URLSearchParams({ pedido })}`);
  }
  buscar(pedido);
}

function abrirEndereco() {
  const pedido = pedidoDoEndereco();
  if (!pedido) return mostrarInicio();
  campo.value = pedido;
  buscar(pedido);
}

window.addEventListener('popstate', abrirEndereco);
voltar.addEventListener('click', () => {
  history.pushState(null, '', location.pathname);
  mostrarInicio();
  scrollTo(0, 0);
  campo.focus();
});

formulario.addEventListener('submit', (evento) => {
  evento.preventDefault();
  pesquisar(campo.value.trim());
});

exemplos.addEventListener('click', (evento) => {
  const botao = evento.target.closest('button');
  if (!botao) return;
  campo.value = botao.textContent;
  pesquisar(campo.value);
});

if (pedidoDoEndereco()) abrirEndereco();
