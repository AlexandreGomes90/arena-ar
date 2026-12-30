// Pausa da versão do portal, no lugar do painel de testes
import {$} from '../jogo/base.js?v=24';
import {E} from '../jogo/estado.js?v=24';
import {C, refill} from '../jogo/ajustes.js?v=24';
import {drop} from '../jogo/controles.js?v=24';
import {mouse, prende, solta, listaTeclas} from './mouse.js?v=24';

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
$('form').addEventListener('input', e => {
  if (e.target.id !== 'c-sens') return;
  mouse.ajusta(e.target.value);
  $('o-sens').textContent = nota(mouse.sens);
});
const nota = v => v.toFixed(1).replace('.', ',');
$('open').onclick = () => {
  drop();
  solta();
  $('form').innerHTML = OPCOES.filter(o => !o[2] || !E.car.on)
    .map(([k, n]) => `<label class="row" for="c-${k}">${n}<input type="checkbox" id="c-${k}" data-k="${k}" ${C[k] ? 'checked' : ''}></label>`)
    .join('');
  if (E.entrada === 'mouse')
    $('form').innerHTML +=
      `<div class="row"><label for="c-sens">Sensibilidade do mouse</label><output id="o-sens">${nota(mouse.sens)}</output><input type="range" id="c-sens" min="0.2" max="3" step="0.1" value="${mouse.sens}"></div>` +
      `<div class="lista">${listaTeclas()}</div>`;
  $('close').textContent = 'Voltar ao jogo';
  $('panel').hidden = false;
};
// Com mouse, só volta quando ele prende de novo: o navegador pode recusar por um instante depois do Esc
$('close').onclick = async () => {
  if (E.entrada === 'mouse' && E.mouse) {
    $('close').textContent = 'Voltando';
    if (!(await prende())) return void ($('close').textContent = 'Clique de novo para voltar');
  }
  $('panel').hidden = true;
};
