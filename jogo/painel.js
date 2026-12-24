// Painel de ajustes
import {$, fmt} from './base.js?v=21';
import {E, P, xr} from './estado.js?v=21';
import {DEF, FORM, C, G, S, refill} from './ajustes.js?v=21';
import {sendCfg} from './rede.js?v=21';
import {olho} from './reconhecimento.js?v=21';
import {ambienteTexto, readEnv, postura} from './ambiente.js?v=21';
import {size} from './camera.js?v=21';
import {drop} from './controles.js?v=21';

export function form() {
  $('form').innerHTML = FORM.map(
    ([t, ...r]) =>
      `<h3>${t}</h3>` +
      r
        .map(([k, n, a, b, s, u]) =>
          a === undefined
            ? `<label class="row" for="c-${k}">${n}<input type="checkbox" id="c-${k}" data-k="${k}" ${C[k] ? 'checked' : ''}></label>`
            : `<div class="row"><label for="c-${k}">${n}</label><output id="o-${k}">${fmt(C[k], u)}</output><input type="range" id="c-${k}" data-k="${k}" data-u="${u}" min="${a}" max="${b}" step="${s}" value="${C[k]}"></div>`,
        )
        .join(''),
  ).join('');
}
function report() {
  $('stats').textContent =
    E.car.resumo() +
    ' ' +
    G.map(g => {
      const s = S[g[0]];
      return `${g[1]}: usos ${s.uso}, adversários afetados ${s.efeito}, abates ${s.abate}`;
    }).join('. ') +
    '.' +
    (xr.on ? ' ' + ambienteTexto() : '') +
    (olho.ms ? ` Reconhecimento: ${Math.round(olho.ms)} ms por imagem.` : '');
  $('out').value =
    'Arena AR, sala de testes\n' +
    FORM.map(
      ([t, ...r]) =>
        t +
        ': ' +
        r
          .map(
            ([k, n, , , , u]) =>
              n.toLowerCase() + ' ' + (typeof C[k] === 'boolean' ? (C[k] ? 'sim' : 'não') : fmt(C[k], u)),
          )
          .join('; '),
    ).join('\n') +
    `\nPlacar: ${P.kills} abates, ${P.deaths} quedas\n` +
    $('stats').textContent;
}
export const save = () => {
  try {
    localStorage.setItem('arena-ajustes', JSON.stringify(C));
  } catch (e) {}
  report();
};
$('form').addEventListener('input', e => {
  const i = e.target,
    k = i.dataset.k;
  if (!k) return;
  C[k] = i.type === 'checkbox' ? i.checked : +i.value;
  if (i.type === 'range') $('o-' + k).textContent = fmt(C[k], i.dataset.u);
  if (k === 'lente') size();
  if (k === 'altura' && E.mode === 'ar' && !xr.on) P.p.y = C.altura;
  if (k === 'leitura') readEnv(true);
  if (k === 'infinito') refill();
  save();
  sendCfg();
});
$('open').onclick = () => {
  drop();
  form();
  report();
  $('redo').hidden = E.mode !== 'ar' || E.duel;
  $('postura').hidden = !xr.on || E.duel;
  for (const b of $('postura').children) b.setAttribute('aria-pressed', String((b.dataset.pose === '1') === postura.sentado));
  $('panel').hidden = false;
  $('panel').scrollTop = 0;
};
$('close').onclick = () => ($('panel').hidden = true);
$('reset').onclick = () => {
  Object.assign(C, DEF, {local: C.local});
  refill();
  form();
  save();
  size();
  sendCfg();
  if (E.mode === 'ar' && !xr.on) P.p.y = C.altura;
};
$('copy').onclick = async () => {
  let ok = false;
  try {
    await navigator.clipboard.writeText($('out').value);
    ok = true;
  } catch (e) {
    $('out').focus();
    $('out').select();
  }
  $('copy').textContent = ok ? 'Copiado' : 'Selecione o texto abaixo e copie';
  setTimeout(() => ($('copy').textContent = 'Copiar valores e resultado'), 2500);
};
