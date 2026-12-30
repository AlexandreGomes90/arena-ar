// Pausa da versão do portal, no lugar do painel de testes
import {$} from '../jogo/base.js?v=24';
import {E} from '../jogo/estado.js?v=24';
import {C, refill} from '../jogo/ajustes.js?v=24';
import {drop} from '../jogo/controles.js?v=24';

const OPCOES = [
  ['escuro', 'Clarão escuro em vez de branco'],
  ['revidam', 'Adversários atiram de volta', 1],
  ['infinito', 'Granadas sem limite', 1],
]; // o 1 marca o que só vale no treino livre
export const save = () => {
  try {
    localStorage.setItem('arena-ajustes', JSON.stringify(C));
  } catch (e) {}
};
$('form').addEventListener('change', e => {
  const k = e.target.dataset.k;
  if (!k) return;
  C[k] = e.target.checked;
  if (k === 'infinito') refill();
  save();
});
$('open').onclick = () => {
  drop();
  $('form').innerHTML = OPCOES.filter(o => !o[2] || !E.car.on)
    .map(([k, n]) => `<label class="row" for="c-${k}">${n}<input type="checkbox" id="c-${k}" data-k="${k}" ${C[k] ? 'checked' : ''}></label>`)
    .join('');
  $('panel').hidden = false;
};
$('close').onclick = () => ($('panel').hidden = true);
