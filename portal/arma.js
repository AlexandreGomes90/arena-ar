// Arma recém-liberada: a tela de fim de missão oferece levá-la na próxima, com um toque. Sem isso, a pessoa ganhava a arma e seguia com a mesma
import {$} from '../jogo/base.js?v=24';
import {E, liga} from '../jogo/estado.js?v=24';
import {ARM} from '../jogo/ajustes.js?v=24';
import {thumbs} from '../jogo/modelos.js?v=24';
import {pick} from '../jogo/armas.js?v=24';
import {TX} from './textos.js?v=24';

let leva = null; // a escolhida. Vale na próxima partida em que ela puder ser usada
const A = TX.armaNova;
// l: armas liberadas agora. soRifle: a próxima missão tem munição contada e só aceita o rifle
E.car.carta = (l, soRifle) =>
  l.length
    ? `<div class="nova">${l.map(i => `<button data-a="${i}" aria-pressed="false">${thumbs[i] ? `<img src="${thumbs[i]}" alt="">` : ''}<b>${ARM[i].n}</b><span>${A.usar}</span></button>`).join('')}${soRifle ? `<small>${A.depois}</small>` : ''}</div>`
    : '';
$('fim').addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const i = +b.dataset.a;
  leva = leva === i ? null : i;
  for (const q of $('fim').querySelectorAll('[data-a]')) {
    const on = +q.dataset.a === leva;
    q.setAttribute('aria-pressed', on);
    q.lastElementChild.textContent = on ? A.vai : A.usar;
  }
});
export function entrega() {
  if (leva === null || E.car.so !== null || !E.car.libera(leva)) return;
  pick(leva);
  leva = null;
}
