// Peças da tela usadas por todos: avisos, rodas e pausa
import {$} from './base.js?v=24';
import {E} from './estado.js?v=24';
import {TX} from './textos.js?v=24';
import {G} from './ajustes.js?v=24';

export const icon = k =>
  `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${G.find(g => g[0] === k)[4]}</svg>`;
export function wheel(el, items) {
  const at = (r, a) => [138 + r * Math.sin(a), 138 - r * Math.cos(a)].map(v => v.toFixed(1)).join(' '),
    w = (Math.PI * 2) / items.length,
    d = 0.025;
  el.innerHTML =
    `<svg viewBox="0 0 276 276">` +
    items
      .map((g, i) => {
        const a = i * w - w / 2 + d,
          b = i * w + w / 2 - d,
          m = at(93, i * w)
            .split(' ')
            .map(Number);
        return (
          `<g data-g="${g.k}"><path class="s" d="M${at(134, a)}A134 134 0 0 1 ${at(134, b)}L${at(50, b)}A50 50 0 0 0 ${at(50, a)}Z"/>` +
          (g.img
            ? `<image href="${g.img}" x="${m[0] - 39}" y="${m[1] - 28}" width="78" height="32"/><text x="${m[0]}" y="${m[1] + 17}">${g.t}</text><text class="d" x="${m[0]}" y="${m[1] + 32}">${g.d}</text>`
            : `<g transform="translate(${m[0] - 17} ${m[1] - 26}) scale(1.06)" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${g.i}</g><text x="${m[0]}" y="${m[1] + 25}">${g.t}</text>`) +
          `</g>`
        );
      })
      .join('') +
    `<circle class="c" cx="138" cy="138" r="44"/><text class="c" x="138" y="143">${TX.fechar}</text></svg>`;
}
export const say = (t, s = 1.4) => {
  $('msg').textContent = t;
  $('msg').style.opacity = 1;
  clearTimeout(say.t);
  say.t = setTimeout(() => ($('msg').style.opacity = 0), s * 1000);
};
// Tela de carregamento. No portal, com barra: f vai de 0 a 1 e nunca volta atrás no mesmo carregamento
let cheio = 0;
export function carga(t, f) {
  const e = $('espera');
  if (!E.semCamera) return void (e.textContent = t);
  if (!e.firstElementChild) e.innerHTML = '<div><span></span><i><b></b></i><em></em></div>';
  cheio = f ? Math.max(cheio, Math.min(1, f)) : 0;
  const [s, i, n] = e.firstElementChild.children;
  if (s.textContent !== t) s.textContent = t;
  i.firstElementChild.style.transform = `scaleX(${Math.max(0.02, cheio).toFixed(3)})`;
  n.textContent = Math.round(cheio * 100) + '%';
}
export const carregado = () => cheio;
export let last = {};
export const put = (i, v) => {
  if (last[i] !== v) $(i).textContent = last[i] = v;
};
const upright = matchMedia('(orientation:portrait) and (pointer:coarse)');
export const paused = () => upright.matches || !$('panel').hidden || !$('fim').hidden || document.hidden || (!!E.turma && E.cal === null && !E.turma.jogando);
export function stow() {
  E.nade = null;
  E.aim = null;
}
export const menus = () => {
  const o = !$('arms').hidden || !$('wheel').hidden;
  $('arms').hidden = $('wheel').hidden = true;
  return o;
};
