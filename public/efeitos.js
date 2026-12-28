// Efeitos da versão neutra: o líquido balança com o mouse, e escrever enche os copos.
const semMovimento = matchMedia('(prefers-reduced-motion: reduce)');
const pagina = document.body;
const campo = document.querySelector('#pedido');
const palavra = document.querySelector('.liquida');
const prateleira = document.querySelector('#prateleira');
const copos = [...prateleira.querySelectorAll('.copo')];

const LETRAS_PARA_ENCHER = 28;
const ALCANCE_PX = 190;
const VAZIO = 52; // quanto o líquido desce (%) no copo parado: sobra um fundinho
const CHEIO = 4;

// ---- Nível: sobe com o que foi escrito e com a proximidade do mouse
let mouseX = null;

function atualizarNiveis() {
  const buscando = pagina.dataset.estado === 'buscando' || pagina.dataset.estado === 'pronto';
  const escrito = buscando ? 1 : Math.min(1, campo.value.trim().length / LETRAS_PARA_ENCHER);
  palavra.style.setProperty('--nivel', `${(0.84 - 0.87 * escrito).toFixed(2)}em`);

  copos.forEach((copo, i) => {
    // Os copos enchem um depois do outro, da esquerda para a direita.
    const porTexto = Math.min(1, Math.max(0, escrito * copos.length - i));
    const { left, width } = copo.getBoundingClientRect();
    const perto = mouseX === null ? 0 : Math.max(0, 1 - Math.abs(mouseX - left - width / 2) / ALCANCE_PX);
    const nivel = Math.max(porTexto, perto);
    copo.querySelector('.liquido').style.transform = `translateY(${VAZIO - (VAZIO - CHEIO) * nivel}%)`;
  });
}

// ---- Balanço: cada copo é uma mola que perde força até parar
const MOLA = 0.045;
const ATRITO = 0.965;
const PASSO_MS = 1000 / 60; // passo fixo: balança igual em telas de 60 ou 144 Hz
const ATRASO_SERVIR_MS = 300;
const INCLINACAO_MAXIMA = 11;
const molas = new Map();
let quadro = null;
let ultimoPasso = 0;

function avancar(mola) {
  mola.velocidade = (mola.velocidade - mola.angulo * MOLA) * ATRITO;
  mola.angulo = Math.max(-INCLINACAO_MAXIMA, Math.min(INCLINACAO_MAXIMA, mola.angulo + mola.velocidade));
}

function animar(agora) {
  // Se a aba ficou parada, não tenta recuperar o tempo todo de uma vez.
  const passos = Math.min(4, Math.floor((agora - ultimoPasso) / PASSO_MS));
  if (passos > 0) ultimoPasso = passos === 4 ? agora : ultimoPasso + passos * PASSO_MS;
  for (const [balanco, mola] of molas) {
    for (let i = 0; i < passos; i++) avancar(mola);
    const parou = Math.abs(mola.angulo) < 0.05 && Math.abs(mola.velocidade) < 0.05;
    if (parou || !balanco.isConnected) {
      balanco.removeAttribute('transform');
      molas.delete(balanco);
    } else {
      balanco.setAttribute('transform', `rotate(${mola.angulo.toFixed(2)} 100 ${balanco.dataset.eixo})`);
    }
  }
  quadro = molas.size > 0 ? requestAnimationFrame(animar) : null;
}

function empurrar(copo, forca) {
  const balanco = copo?.querySelector('.balanco');
  if (!balanco || semMovimento.matches) return;
  const mola = molas.get(balanco) ?? { angulo: 0, velocidade: 0 };
  mola.velocidade = Math.max(-2.5, Math.min(2.5, mola.velocidade + forca));
  molas.set(balanco, mola);
  if (quadro === null) {
    ultimoPasso = performance.now();
    quadro = requestAnimationFrame(animar);
  }
}

// Só mouse: no toque, arrastar o dedo é rolar a página.
document.querySelector('main').addEventListener('pointermove', (evento) => {
  if (evento.pointerType !== 'mouse') return;
  empurrar(evento.target.closest('.copo, .figura'), evento.movementX * 0.16);
});
document.querySelector('main').addEventListener('pointerdown', (evento) => {
  empurrar(evento.target.closest('.copo, .figura'), 2);
});

prateleira.addEventListener('pointermove', (evento) => {
  if (evento.pointerType !== 'mouse' || semMovimento.matches) return;
  mouseX = evento.clientX;
  atualizarNiveis();
});
prateleira.addEventListener('pointerleave', () => {
  mouseX = null;
  atualizarNiveis();
});
campo.addEventListener('input', atualizarNiveis);

// Os drinks chegam balançando, como quem acabou de ser servido.
new MutationObserver(() => {
  atualizarNiveis();
  if (pagina.dataset.estado !== 'pronto') return;
  setTimeout(() => {
    document.querySelectorAll('.drink .copo').forEach((copo, i) => empurrar(copo, i % 2 ? -1.6 : 1.6));
  }, ATRASO_SERVIR_MS);
}).observe(pagina, { attributes: true, attributeFilter: ['data-estado'] });

// Espera um quadro para o líquido subir do zero na abertura.
requestAnimationFrame(() => requestAnimationFrame(atualizarNiveis));
