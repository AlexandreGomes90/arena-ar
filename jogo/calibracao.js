// Leitura do ambiente e medição manual
import * as T from 'three';
import {$, V, clamp} from './base.js?v=21';
import {E, P, xr} from './estado.js?v=21';
import {C} from './ajustes.js?v=21';
import {L, B, arG, lineM} from './cena.js?v=21';
import {tone} from './som.js?v=21';
import {say} from './interface.js?v=21';
import {net} from './rede.js?v=21';
import {ori} from './reconhecimento.js?v=21';
import {campo, seenYaw, cloud, readEnv, regua, acerta, postura, senta, semMoveis} from './ambiente.js?v=21';
import {ground} from './granadas.js?v=21';
import {rest, ai} from './inimigos.js?v=21';
import {size} from './camera.js?v=21';
import {aquece, falta} from './aquece.js?v=21';
import {drop} from './controles.js?v=21';
import {home, clean, place} from './fluxo.js?v=21';

function grid() {
  const w = [];
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 6; j++) {
      const x = L.x0 + 0.5 + ((L.x1 - L.x0 - 1) * i) / 5,
        z = L.z0 + 0.5 + ((L.z1 - L.z0 - 1) * j) / 5;
      if (
        Math.hypot(x - P.p.x, z - P.p.z) > 1.9 &&
        !B.some(b => x > b[0] - 0.3 && x < b[3] + 0.3 && z > b[2] - 0.3 && z < b[5] + 0.3)
      )
        w.push([x, z]);
    }
  E.WP = w.length
    ? w
    : [
        [0, L.z0 + 0.4],
        [L.x1 - 0.4, 0],
      ];
  E.WP.sort((a, b) => Math.atan2(a[0], -a[1]) - Math.atan2(b[0], -b[1]));
}
// A leitura não é uma etapa: a partida começa sozinha assim que há espaço para um inimigo, e o jogo continua lendo enquanto a pessoa se move.
// Sem espaço em 9 segundos, começa do mesmo jeito, e os inimigos chegam quando o lugar aparecer
let lendo = 0;
export function sozinho(dt) {
  if (E.cal !== 'ler' || falta()) return;
  if (xr.st !== 'LIMITED') lendo += dt;
  seenYaw.add(Math.floor(((((P.yaw / Math.PI / 2) % 1) + 1) % 1) * 12));
  // Tempo de dizer se está sentado à mesa. Quem já escolheu, ou não tem mesa por perto, espera menos
  const espera = postura.escolheu ? 2 : postura.suspeita ? 7 : 3.5;
  if ((lendo > espera && campo.perfil.limite && seenYaw.size >= 3) || lendo > 9) startXRgame();
}
// Em pé ou sentado à mesa: muda a altura do chão, a distância e o tamanho dos inimigos
export function pose() {
  for (const b of document.querySelectorAll('[data-pose]')) b.setAttribute('aria-pressed', String((b.dataset.pose === '1') === postura.sentado));
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-pose]');
  if (!b) return;
  senta(b.dataset.pose === '1');
  lendo = 0;
  pose();
});
export function scan() {
  drop();
  clean();
  xr.pts.clear();
  Object.assign(regua, {k: 1, chao: 0, y: [], mesa: 0, mudou: false, negado: false});
  Object.assign(postura, {sentado: false, escolheu: false, suspeita: false});
  campo.sentado = false;
  semMoveis();
  campo.reset();
  seenYaw.clear();
  B.length = 0;
  arG.clear();
  Object.assign(L, {x0: -2.5, x1: 2.5, z0: -2.5, z1: 2.5, top: 2.6});
  ai.forEach(rest);
  E.cal = 'ler';
  $('hud').classList.add('cal');
  $('cal').hidden = false;
  $('calh').textContent = 'Gire devagar';
  $('calp').textContent = 'Em pé, com o celular na altura de jogo. Fique longe de rua, escada e piscina.';
  lendo = 0;
  $('pose').hidden = false;
  pose();
  $('calskip').hidden = true;
  $('calok').className = 'main';
  $('calok').textContent = 'Começar já';
  aquece();
}
// Enquanto o preparo não termina, o botão diz quanto falta
export const preparo = () => {
  const n = falta(),
    t = n ? `Preparando ${Math.round((1 - n / aquece.total) * 100)}%` : 'Começar já';
  if (E.cal === 'ler' && $('calok').textContent !== t) $('calok').textContent = t;
};
export function begin() {
  drop();
  clean();
  B.length = 0;
  arG.clear();
  cloud.visible = false;
  E.cal = null;
  $('cal').hidden = true;
  $('hud').classList.remove('cal');
  E.foe.at = 0;
  E.foe.vis = false;
  E.foe.smoke = 0;
  P.safe = 0;
  P.gcool = 0;
  net.ready = true;
  size();
  aquece();
  say('Aponte a câmera para o rival', 2.6);
}
export function startXRgame() {
  acerta(true);
  regua.t0 = performance.now();
  E.cal = null;
  $('pose').hidden = true;
  $('cal').hidden = true;
  $('hud').classList.remove('cal');
  cloud.visible = C.leitura;
  readEnv(true); // última leitura já com a escala acertada
  campo.base = [P.p.x, P.p.z];
  place();
  if (!E.car.on) say('Eles vêm de todos os lados', 2.2);
}
// Medição manual, só quando o rastreio não abre. Aponta para o encontro da parede com o chão; a altura do celular dá a distância
const CAL = [
  [
    'Parede da frente',
    'Medir é opcional: sem isso, a área é de 5 por 5 metros. Para medir, aponte o círculo para onde a parede encontra o chão.',
  ],
  ['Parede da direita', 'Vire para a direita e aponte para a base dessa parede.'],
  ['Parede de trás', 'Vire de novo para a direita e aponte para a base da parede de trás.'],
  ['Parede da esquerda', 'Mais uma vez para a direita e aponte para a base da última parede.'],
  ['Móveis', 'Aponte para a base de um móvel e marque. Os adversários desviam dele e se escondem atrás.'],
];
function outline() {
  arG.clear();
  const p = [
    [L.x0, L.z0],
    [L.x1, L.z0],
    [L.x1, L.z1],
    [L.x0, L.z1],
    [L.x0, L.z0],
  ].map(a => V(a[0], 0.02, a[1]));
  arG.add(new T.Line(new T.BufferGeometry().setFromPoints(p), lineM));
  for (const b of B) {
    const w = b[3] - b[0],
      h = b[4] - b[1],
      d = b[5] - b[2],
      g = new T.BoxGeometry(w, h, d),
      o = new T.Mesh(g, new T.MeshBasicMaterial({colorWrite: false}));
    o.renderOrder = -1;
    o.position.set((b[0] + b[3]) / 2, h / 2, (b[2] + b[5]) / 2);
    const e = new T.LineSegments(new T.EdgesGeometry(g), lineM);
    e.position.copy(o.position);
    arG.add(o, e);
  }
}
export function measure() {
  drop();
  clean();
  home();
  ai.forEach(rest);
  B.length = 0;
  Object.assign(L, {x0: -2.5, x1: 2.5, z0: -2.5, z1: 2.5, top: 2.6});
  arG.clear();
  E.cal = 0;
  $('flash').style.opacity = 0;
  $('hud').classList.add('cal');
  $('cal').hidden = false;
  calUI();
}
export function calUI(t) {
  $('calskip').hidden = false;
  $('calh').textContent = CAL[E.cal][0];
  $('calp').textContent = t || CAL[E.cal][1];
  $('calok').className = E.cal === 0 ? '' : 'main';
  $('calskip').className = E.cal === 0 ? 'main' : '';
  $('calok').textContent = E.cal === 4 ? 'Marcar móvel' : 'Marcar parede';
  $('calskip').textContent =
    E.cal === 4
      ? B.length
        ? `Começar com ${B.length} ${B.length > 1 ? 'móveis' : 'móvel'}`
        : 'Começar sem móveis'
      : E.cal
        ? 'Sem parede aqui'
        : 'Começar já';
}
function play() {
  E.cal = null;
  $('cal').hidden = true;
  $('hud').classList.remove('cal');
  E.WP = [];
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++) {
      const x = L.x0 + 0.5 + ((L.x1 - L.x0 - 1) * i) / 4,
        z = L.z0 + 0.5 + ((L.z1 - L.z0 - 1) * j) / 4;
      if (
        Math.hypot(x, z) > 1.25 &&
        !B.some(b => x > b[0] - 0.3 && x < b[3] + 0.3 && z > b[2] - 0.3 && z < b[5] + 0.3)
      )
        E.WP.push([x, z]);
    }
  if (!E.WP.length) E.WP = [[0, L.z0 + 0.4]];
  E.WP.sort((a, b) => Math.atan2(a[0], -a[1]) - Math.atan2(b[0], -b[1]));
  place();
  if (!E.car.on) say('Gire o corpo: eles vêm de todos os lados', 2.4);
}
$('calok').onclick = () => {
  if (E.cal === 'ler' || E.cal === 'par') return startXRgame();
  const p = ground();
  if (!p) {
    calUI('Aponte mais para baixo, até o círculo amarelo aparecer no chão.');
    return;
  }
  if (E.cal === 4) {
    const w = 0.45,
      x = p.x,
      z = p.z;
    const l = Math.hypot(x, z);
    if (l < 0.9) {
      calUI('Esse ponto está perto demais de você.');
      return;
    }
    const cx = x + (x / l) * w * 0.6,
      cz = z + (z / l) * w * 0.6;
    B.push([cx - w, 0, cz - w, cx + w, 0.85, cz + w]);
    outline();
    tone(500, 800, 0.1, 'sine', 0.1);
    calUI();
    return;
  }
  const f = v => clamp(v, 1.8, 6.5);
  if (E.cal === 0) {
    const a = Math.atan2(-p.x, -p.z);
    ori.off -= a;
    L.z0 = -f(Math.hypot(p.x, p.z));
  } else {
    const ang = Math.atan2(p.x, -p.z),
      want = [0, Math.PI / 2, Math.PI, -Math.PI / 2][E.cal];
    let q = ang - want;
    q = Math.atan2(Math.sin(q), Math.cos(q));
    if (Math.abs(q) > 0.75) {
      calUI('Essa não parece ser a parede certa. ' + CAL[E.cal][1]);
      return;
    }
    if (E.cal === 1) L.x1 = f(p.x);
    if (E.cal === 2) L.z1 = f(p.z);
    if (E.cal === 3) L.x0 = -f(-p.x);
  }
  tone(500, 800, 0.1, 'sine', 0.1);
  E.cal++;
  outline();
  calUI();
};
$('calskip').onclick = () => {
  if (E.cal === 'ler' || E.cal === 'par') return;
  if (E.cal === 4) play();
  else if (E.cal === 0) {
    ori.off -= P.yaw;
    P.yaw = 0;
    outline();
    play();
  } else {
    E.cal++;
    outline();
    calUI();
  }
};
$('redo').onclick = () => {
  $('panel').hidden = true;
  if (xr.on) {
    XR8.XrController.recenter();
    scan();
  } else measure();
};
