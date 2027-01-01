// Começar, trocar de modo e sair
import * as T from 'three';
import {createCareer} from '../carreira.js?v=24';
import {$} from './base.js?v=24';
import {E, smokes, P, things, fx, xr, liga} from './estado.js?v=24';
import {C, ARM, mags, paiol, refill} from './ajustes.js?v=24';
import {HX, HZ, H, R, scene, sun, L, B, room, roomB, arG, floor} from './cena.js?v=24';
import {tone} from './som.js?v=24';
import {say, stow, menus} from './interface.js?v=24';
import {parts} from './efeitos.js?v=24';
import {traz, LUG, mostra, vai, ambiente, furos} from './lugares.js?v=24';
import {net} from './rede.js?v=24';
import {pick} from './armas.js?v=24';
import {aviso, campo, semMoveis} from './ambiente.js?v=24';
import {limpaItens, campoItens, poe} from './itens.js?v=24';
import {ponto, poePonto, tiraPonto} from './ponto.js?v=24';
import {rest, call, sai, despe, ai, zeraAbrigo} from './inimigos.js?v=24';
import {size, stopXR} from './camera.js?v=24';
import {limpaPessoas} from './pessoas.js?v=24';
import {aquece, termina, pronto} from './aquece.js?v=24';
import {save} from './painel.js?v=24';
import {spawn} from './duelo.js?v=24';

export const home = () => {
  zeraAbrigo();
  if (E.duel && E.mode === 'sala') {
    const s = spawn();
    P.p.set(s[0], 1.6, s[1]);
    P.yaw = Math.atan2(s[0], s[1]);
    P.pitch = -0.05;
  } else if (E.mode === 'ar') {
    if (!xr.on) P.p.set(0, C.altura, 0);
  } else if (E.lugar) {
    P.p.set(E.lugar.h.ini[0], 1.62, E.lugar.h.ini[1]);
    P.yaw = E.lugar.h.ini[2];
    P.pitch = -0.03;
  } else {
    P.p.set(0, 1.6, 3.6);
    P.yaw = 0;
    P.pitch = -0.08;
  }
};
E.car = createCareer({
  $,
  P,
  say: (...a) => say(...a),
  canto: t => !!liga.canto && liga.canto(t),
  tone: (...a) => tone(...a),
  spawn: t => call(t),
  sai,
  // Munição contada: n é o total de balas, com o pente cheio dentro da conta. null volta ao normal
  municao: {
    conta: n => {
      ARM.forEach((a, i) => (mags[i] = a.m));
      paiol.n = n === null ? null : n - ARM[2].m;
    },
    resta: () => mags[2] + (paiol.n || 0),
    caixa: () => poe('municao'),
    temCaixa: () => !!campoItens.item && campoItens.item.k === 'municao',
    voando: () => P.stock.ex > 0 || things.some(o => o.k === 'ex' || o.k === 'mi'),
  },
  ponto: Object.assign(Object.create(ponto), {poe: () => poePonto(), tira: tiraPonto}),
  limite: () => {
    const n = liga.teto ?? (xr.on ? campo.perfil.limite : 9); // liga.teto: só para teste
    if (!n) aviso();
    return n;
  },
  clear: () => {
    E.firing = false;
    menus();
    for (const b of ai)
      if (!b.dead) {
        b.hp = 0;
        b.dead = 3;
        b.mira = 0;
      }
  },
  begin: async () => {
    if (E.semCamera && alvoLocal() !== (E.lugar && E.lugar.nome)) return outroLocal();
    if (E.mode === 'sala' && alvoLocal() !== (E.lugar && E.lugar.nome)) {
      await vai(alvoLocal());
      $('fim').hidden = true;
      setMode('sala');
      ambiente(true);
      return;
    }
    clean();
    $('fim').hidden = true;
    home();
    place();
  },
  exit: () => sair(),
  lugar: () => C.local,
  mod: E.mod,
  despe: () => despe(true),
  enche: refill,
});
E.car.want = true;
// Tela cheia: o Android permite pelo toque; no iPhone, só abrindo pelo ícone na Tela de Início
// A tela não apaga no meio do jogo
let acesa = null;
export const manterAcesa = () => {
  const pol = E.semCamera && document.featurePolicy;
  if (pol && !pol.allowsFeature('screen-wake-lock')) return; // o quadro do portal pode proibir, e cada pedido vira erro no console
  if (navigator.wakeLock && !document.hidden && (!acesa || acesa.released))
    navigator.wakeLock
      .request('screen')
      .then(l => (acesa = l))
      .catch(() => {});
};
document.addEventListener('visibilitychange', () => E.run && manterAcesa());
export function full() {
  manterAcesa();
  const d = document.documentElement;
  if (d.requestFullscreen && !document.fullscreenElement)
    d.requestFullscreen({navigationUI: 'hide'})
      .then(
        () =>
          screen.orientation &&
          screen.orientation.lock &&
          screen.orientation.lock('landscape').catch(() => {}),
      )
      .catch(() => {});
}
export function stopCam() {
  stopXR();
  semMoveis();
  limpaPessoas();
  if (E.semCamera) return;
  if (E.stream) E.stream.getTracks().forEach(t => t.stop());
  E.stream = null;
  $('video').srcObject = null;
  $('video').hidden = true;
}
export function clean() {
  stow();
  things.splice(0).forEach(o => scene.remove(o.g));
  smokes.splice(0).forEach(o => scene.remove(o.g));
  fx.splice(0).forEach(f => scene.remove(f.o));
  parts.splice(0).forEach(q => scene.remove(q.m));
  ARM.forEach((a, i) => (mags[i] = a.m));
  Object.assign(P, {hp: 100, rel: 0, relF: 0, relOk: 0, dead: 0, blind: 0, last: 0, kills: 0, deaths: 0});
  $('hurt').style.opacity = 0;
  limpaItens();
  refill();
}
export const place = () => {
  if (E.duel) return;
  despe();
  ai.forEach(b => {
    rest(b);
    b.wait = 0.4 + ai.indexOf(b) * 0.9;
  });
  $('hud').classList.toggle('ms', E.car.want);
  if (E.run && !E.abrindo) {
    if (E.car.want) {
      E.car.start();
      if (!E.car.libera(E.cur) || E.car.so !== null) pick(2);
      if (liga.comecou) liga.comecou();
    } else E.car.stop();
    refill();
    E.firing = false;
    aquece();
    termina();
  }
};
const roomWP = E.WP;
// No portal, a próxima missão pode ser em outro local: uma tela só, com a barra andando, até estar tudo pronto.
// A partida só começa depois: antes, o preparo rodava escondido e a tela congelava no fim
export async function outroLocal() {
  if (E.abrindo) return;
  E.abrindo = true;
  try {
    await vai(alvoLocal());
    setMode('sala');
    await pronto();
  } finally {
    E.abrindo = false;
  }
  $('fim').hidden = true;
  place();
  ambiente(true);
  $('espera').hidden = true;
  if (liga.abriu) liga.abriu();
}
export const alvoLocal = () => (E.car.want ? E.car.local() : C.local);
export function menuLoc() {
  $('loc').innerHTML = Object.entries(LUG)
    .map(([k, n]) => `<button data-l="${k}" aria-pressed="${C.local === k}">${n}</button>`)
    .join('');
}
$('loc').addEventListener('click', e => {
  const k = e.target.dataset && e.target.dataset.l;
  if (!k) return;
  C.local = k;
  save();
  menuLoc();
  previa();
});
// O local escolhido aparece ao fundo do menu
export async function previa() {
  if (E.run || E.duel) return;
  const n = alvoLocal();
  try {
    const p = await traz(n);
    if (E.run || E.duel || alvoLocal() !== n) return;
    E.lugar = p;
    setMode('sala');
    // Adianta o preparo da placa de vídeo enquanto a pessoa ainda está no menu
    setTimeout(() => E.run || E.duel || E.lugar !== p || aquece(), 300);
  } catch (e) {
    console.warn(e);
  }
}
export function setMode(m) {
  E.mode = m;
  const ar = m === 'ar';
  room.forEach(o => (o.visible = !ar));
  floor.visible = ar;
  arG.visible = ar;
  scene.background = ar ? null : new T.Color(0x113b3a);
  R.setClearColor(0, ar ? 0 : 1);
  $('hud').classList.toggle('ar', ar);
  clean();
  furos.forEach(m => (m.visible = false));
  if (!ar) {
    const p = E.duel ? null : E.lugar;
    mostra(p);
    room.forEach(o => (o.visible = !p));
    sun.castShadow = !p;
    if (p) {
      B.splice(0, 999, ...p.B);
      Object.assign(L, {x0: p.L[0], x1: p.L[1], z0: p.L[2], z1: p.L[3], top: p.L[4]});
      E.WP = p.WP;
    } else {
      R.toneMappingExposure = 1.05;
      B.splice(0, 999, ...roomB);
      Object.assign(L, {x0: -HX, x1: HX, z0: -HZ, z1: HZ, top: H});
      E.WP = roomWP;
    }
    place();
  } else {
    mostra(null);
    sun.castShadow = true;
    sun.position.set(-4, 6, 3);
    R.toneMappingExposure = 1.05;
  }
  home();
  size();
}
const sair = () => {
  ambiente(false);
  E.car.stop();
  E.car.menu();
  $('panel').hidden = true;
  $('fim').hidden = true;
  E.run = false;
  net.ready = false;
  E.cal = null;
  E.aimOn = false;
  $('aim').setAttribute('aria-pressed', false);
  $('scope').hidden = true;
  stopCam();
  setMode('sala');
  $('hud').hidden = true;
  $('start').hidden = false;
  previa();
};
$('exit').onclick = sair;
liga.place = place;
liga.setMode = setMode;
