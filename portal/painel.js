// Pausa da versão do portal, no lugar do painel de testes
import {$} from '../jogo/base.js?v=24';
import {E} from '../jogo/estado.js?v=24';
import {C, refill} from '../jogo/ajustes.js?v=24';
import {TX} from './textos.js?v=24';
import {drop} from '../jogo/controles.js?v=24';
import {mouse, prende, solta, listaTeclas} from './mouse.js?v=24';
import {toque, ajusta} from './toque.js?v=24';

const OPCOES = [
  ['escuro'],
  ['revidam', 1],
  ['infinito', 1],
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
$('form').addEventListener('input', e => {
  const t = e.target.dataset.t;
  if (t) {
    ajusta(t, e.target.type === 'checkbox' ? e.target.checked : e.target.value);
    if (e.target.type === 'range') $('o-' + t).textContent = TX.numero(toque[t]);
    return;
  }
  if (e.target.id !== 'c-sens') return;
  mouse.ajusta(e.target.value);
  $('o-sens').textContent = TX.numero(mouse.sens);
});
$('open').onclick = () => {
  drop();
  solta();
  $('form').innerHTML = OPCOES.filter(o => !o[1] || !E.car.on)
    .map(([k]) => `<label class="row" for="c-${k}">${TX.opcoes[k]}<input type="checkbox" id="c-${k}" data-k="${k}" ${C[k] ? 'checked' : ''}></label>`)
    .join('');
  if (E.entrada === 'mouse')
    $('form').innerHTML +=
      `<div class="row"><label for="c-sens">${TX.sensibilidade}</label><output id="o-sens">${TX.numero(mouse.sens)}</output><input type="range" id="c-sens" min="0.2" max="3" step="0.1" value="${mouse.sens}"></div>` +
      `<div class="lista">${listaTeclas()}</div>`;
  else
    $('form').innerHTML =
      [['sens', 0.3, 3], ['mira', 0.3, 3], ['botoes', 0.8, 1.25]]
        .map(([k, a, b]) => `<div class="row"><label for="t-${k}">${TX.toques[k]}</label><output id="o-${k}">${TX.numero(toque[k])}</output><input type="range" id="t-${k}" data-t="${k}" min="${a}" max="${b}" step="${k === 'botoes' ? 0.05 : 0.1}" value="${toque[k]}"></div>`)
        .join('') +
      ['ajuda', 'auto'].map(k => `<label class="row" for="t-${k}">${TX.toques[k]}<input type="checkbox" id="t-${k}" data-t="${k}" ${toque[k] ? 'checked' : ''}></label>`).join('') +
      $('form').innerHTML;
  $('close').textContent = TX.voltar;
  $('panel').hidden = false;
};
// Com mouse, só volta quando ele prende de novo: o navegador pode recusar por um instante depois do Esc
$('close').onclick = async () => {
  if (E.entrada === 'mouse' && E.mouse) {
    $('close').textContent = TX.indo;
    if (!(await prende())) return void ($('close').textContent = TX.clique);
  }
  $('panel').hidden = true;
};
