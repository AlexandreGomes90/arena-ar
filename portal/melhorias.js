// Entre as ondas: duas melhorias, escolha rápida, sem soltar o mouse. Toque ou clique no cartão, tecla 1 ou 2,
// ou, com o mouse preso, um movimento para o lado e um clique
import {$} from '../jogo/base.js?v=24';
import {E} from '../jogo/estado.js?v=24';
import {TX} from './textos.js?v=24';
import {tone} from '../jogo/som.js?v=24';

const D = {
    dano: '<path d="M9 27V13c0-5 2-8 4-10 2 2 4 5 4 10v14zM21 9l6-2M21 15h7M21 21l6 2"/>',
    cadencia: '<path d="M4 8l9 8-9 8M15 8l9 8-9 8"/>',
    recarga: '<path d="M26 13A11 11 0 1 0 27 19M27 5v8h-8"/>',
    critico: '<circle cx="16" cy="16" r="9"/><path d="M16 3v7M16 22v7M3 16h7M22 16h7"/>',
    andar: '<path d="M5 25h9l3-4 8 2c3 1 3 4 2 4H5zM6 21l4-15h7l1 9"/>',
    cura: '<path d="M16 27C6 20 4 15 5 11c2-6 9-5 11 0 2-5 9-6 11 0 1 4-1 9-11 16z"/>',
    colete: '<path d="M16 3l10 4v8c0 7-5 11-10 14C11 26 6 22 6 15V7z"/>',
    granadas: '<path d="M13 7h6v4h-6zM19 7l6 3-1 3"/><circle cx="16" cy="19" r="8"/>',
    chance: '<path d="M16 28V8M8 15l8-8 8 8M6 28h20"/>',
    vida: '<rect x="5" y="5" width="22" height="22" rx="5"/><path d="M16 10v12M10 16h12"/>',
  },
  e = $('escolha');
let l = null,
  pega = null,
  desde = 0,
  i = 0,
  soma = 0;
const marca = k => {
  i = k;
  soma = 0;
  e.querySelectorAll('button').forEach((b, n) => b.setAttribute('aria-pressed', n === k && E.entrada === 'mouse'));
};
export function larga() {
  l = pega = null;
  E.escolha = false;
  e.hidden = true;
}
// Quem ainda está com o dedo no gatilho não pode escolher sem querer
const cedo = () => performance.now() - desde < 450;
export function escolhe(k = i, ja = false) {
  if (!l || (cedo() && !ja) || !l[k]) return;
  const f = pega,
    q = l[k];
  larga();
  tone(620, 1240, 0.16, 'triangle', 0.1);
  f(q);
}
export function oferece(lista, f) {
  l = lista;
  pega = f;
  desde = performance.now();
  E.escolha = true;
  E.firing = false;
  e.innerHTML = `<p>${TX.sobrevive.escolha}</p><div>${l
    .map(({k}, n) => `<button data-e="${n}"><kbd class="m">${n + 1}</kbd><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${D[k]}</svg><b>${TX.sobrevive.melhorias[k][0]}</b><span>${TX.sobrevive.melhorias[k][1]}</span></button>`)
    .join('')}</div>`;
  marca(0);
  e.hidden = false;
}
e.addEventListener('click', q => {
  const b = q.target.closest('button');
  if (b) escolhe(+b.dataset.e);
});
// Movimento do mouse preso: passou de um tanto para o lado, muda o cartão
export function desliza(x) {
  soma = Math.sign(soma) === -Math.sign(x) ? x : soma + x;
  if (Math.abs(soma) > 45) marca(soma > 0 ? 1 : 0);
}
