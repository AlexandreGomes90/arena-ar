// Liga os botões do começo e inicia o jogo
import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {$, LINK} from './base.js?v=23';
import {E, smokes, P, things, bots, xr, liga} from './estado.js?v=23';
import {C, G, ARM, S, mags, paiol, TIPO} from './ajustes.js?v=23';
import {R, cam, scene, L, B} from './cena.js?v=23';
import {fp} from './carga.js?v=23';
import {ac, sound, gravados, toca} from './som.js?v=23';
import {fly} from './colisao.js?v=23';
import {say} from './interface.js?v=23';
import {parts, jolt, blast, bang} from './efeitos.js?v=23';
import {thumbs, wheelArms} from './modelos.js?v=23';
import {locais, vai, ambiente, furos} from './lugares.js?v=23';
import {net} from './rede.js?v=23';
import {ori, inHand, olho, openEye, found, boxHit} from './reconhecimento.js?v=23';
import {hurtMe, hurtBot} from './dano.js?v=23';
import {pick, shoot, reload} from './armas.js?v=23';
import {luz, campo, readEnv, aviso, regua, moveis, sabe, fita} from './ambiente.js?v=23';
import {cartoes, pessoas, fotografa} from './pessoas.js?v=23';
import {boom, target, launch, use} from './granadas.js?v=23';
import {wake, call, ai} from './inimigos.js?v=23';
import {size, ritmo, startXR} from './camera.js?v=23';
import {gshow, hold, drop} from './controles.js?v=23';
import './painel.js?v=23';
import {setDuel, sala, enter} from './duelo.js?v=23';
import {full, stopCam, place, alvoLocal, menuLoc, previa, setMode} from './fluxo.js?v=23';
import {scan, begin, startXRgame, measure, calUI, sozinho} from './calibracao.js?v=23';
import {med, aquece, pronto, falta} from './aquece.js?v=23';
import {poe, campoItens} from './itens.js?v=23';
import {ponto, poePonto, ferePonto} from './ponto.js?v=23';
import {turma, setTurma, entra} from './turma.js?v=23';
import {step, hud, draw, frame} from './quadro.js?v=23';

// As outras armas chegam em segundo plano; depois, as miniaturas passam a ser delas
(async () => {
  for (const a of ARM) await fp.load(a.id);
  while (!window.arenaOk) await new Promise(q => setTimeout(q, 60));
  for (const b of ai) if (TIPO[b.tipo].arma !== b.g.weapon) b.g.arm(TIPO[b.tipo].arma);
  aquece();
  const Q = new T.WebGLRenderer({antialias: true, alpha: true});
  Q.setSize(208, 80);
  Q.toneMapping = T.ACESFilmicToneMapping;
  const e = new T.PMREMGenerator(Q).fromScene(new RoomEnvironment(), 0.04).texture;
  ARM.forEach((a, i) => (thumbs[i] = fp.thumb(Q, a.id, e)));
  Q.dispose();
  Q.forceContextLoss();
  wheelArms();
  $('wep').querySelector('img').src = thumbs[E.cur];
})().catch(e => console.warn(e));
size();
gshow();
pick(E.cur);
const warn = (t, link) => {
  $('warn').hidden = !t;
  $('warnt').textContent = t || '';
  $('link').hidden = !link;
};
const NOAPP =
  'A câmera ou o sensor de movimento não foi liberado. Abra este endereço direto no Safari (ou no Chrome, no Android), não dentro de outro aplicativo, e aceite os pedidos. ' +
  LINK;
$('link').onclick = async () => {
  try {
    await navigator.clipboard.writeText(LINK);
    $('link').textContent = 'Endereço copiado';
  } catch (e) {
    $('link').textContent = 'Copie o endereço acima';
  }
};
let perms = null,
  asked = false;
const st = {};
const readState = async () => {
  if (!perms) return;
  for (const k of ['camera', 'motion'])
    try {
      st[k] = await perms.state(k);
    } catch (e) {}
  if (st.camera === 'unavailable' || st.motion === 'unavailable') warn(NOAPP, true);
};
if (window.claude && claude.use)
  claude
    .use('permissions')
    .then(p => {
      perms = p;
      return readState();
    })
    .catch(() => {});
$('tip').hidden = !/iPhone|iPod/.test(navigator.userAgent) || navigator.standalone === true;
$('go').disabled = false;
$('go').onclick = async () => {
  if (E.turma && !liga.turmaPode()) return;
  full();
  sound();
  if (!E.duel) await vai(alvoLocal());
  setMode('sala');
  if (!E.duel) await pronto();
  ambiente(true);
  E.cal = null;
  $('hud').classList.remove('cal');
  $('cal').hidden = true;
  $('start').hidden = true;
  $('hud').hidden = false;
  E.run = true;
  net.ready = true;
  place();
  if (!E.car.on && !E.turma) say('Toque na tela para atirar', 2.4);
};
$('ar').textContent = 'Jogar com a câmera';
$('ar').disabled = false;
$('ar').onclick = async () => {
  if (E.turma && !liga.turmaPode()) return;
  // No iPhone, o pedido de movimento precisa sair direto do toque
  const granted = k => st[k] === 'granted';
  let mo = null;
  const direct = !perms || asked || (granted('camera') && granted('motion'));
  if (direct) {
    const D = [window.DeviceOrientationEvent, window.DeviceMotionEvent].find(x => x && x.requestPermission);
    try {
      mo = D ? D.requestPermission().catch(() => 'negado') : Promise.resolve('granted');
    } catch (e) {
      mo = Promise.resolve('negado');
    }
  }
  full();
  sound();
  warn('');
  $('ar').disabled = true;
  $('ar').textContent = 'Abrindo a câmera';
  const back = (t, l) => {
    stopCam();
    $('ar').disabled = false;
    $('ar').textContent = 'Jogar com a câmera';
    warn(t, l);
  };
  if (!direct) {
    let ok = true;
    try {
      const q = await perms.request(['camera', 'motion']);
      if (q === false) ok = false;
    } catch (e) {
      ok = false;
    }
    asked = true;
    await readState();
    if (st.camera === 'unavailable' || st.motion === 'unavailable') return back(NOAPP, true);
    return back(
      ok
        ? 'Permissão respondida. Toque de novo em Jogar com a câmera.'
        : 'Libere câmera e movimento quando a página pedir e toque de novo.',
    );
  }
  await mo; // recusado ou não, quem decide é a chegada dos eventos logo abaixo
  const xe = E.duel ? 'duelo' : await startXR();
  if (!xe) {
    $('ar').disabled = false;
    $('ar').textContent = 'Jogar com a câmera';
    $('start').hidden = true;
    $('hud').hidden = false;
    E.run = true;
    E.duel ? begin() : scan();
    return;
  }

  xr.err = xe;
  $('ar').textContent = 'Abrindo a câmera';
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return back(NOAPP, true);
  try {
    E.stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: {ideal: 'environment'},
        width: {ideal: E.duel ? 1920 : 1280},
        height: {ideal: E.duel ? 1080 : 720},
      },
    });
  } catch (e) {
    return back(e.name === 'NotFoundError' ? 'Este aparelho não tem câmera disponível.' : NOAPP, true);
  }
  const v = $('video');
  v.srcObject = E.stream;
  v.hidden = false;
  try {
    await v.play();
  } catch (e) {}
  ori.e = null;
  E.fresh = true;
  for (let i = 0; i < 15 && !ori.e; i++) await new Promise(q => setTimeout(q, 100));
  if (!ori.e)
    return back(
      'A câmera abriu, mas o sensor de movimento não respondeu. Feche a aba, abra de novo e aceite o pedido de movimento. ' +
        NOAPP,
      true,
    );
  $('ar').disabled = false;
  $('ar').textContent = 'Jogar com a câmera';
  setMode('ar');
  $('start').hidden = true;
  $('hud').hidden = false;
  E.run = true;
  if (E.duel) return begin();
  measure();
  calUI('O rastreio de posição não abriu (' + xr.err + '). Dá para jogar parado, só girando.');
};
$('vg').onclick = () => {
  if (E.turma) return;
  E.car.want = false;
  setDuel(false);
  setTurma(true);
  $('loc').hidden = false;
  previa();
};
$('vb').onclick = () => {
  setTurma(false);
  E.car.want = false;
  setDuel(false);
  previa();
};
$('vc').onclick = () => {
  setTurma(false);
  E.car.want = true;
  setDuel(false);
  E.car.menu();
  previa();
};
E.car.muda = previa;
menuLoc();
setDuel(false);
if (!/^#\d{6}$/.test(location.hash)) previa();
$('vp').onclick = () => {
  if (E.duel) return;
  setTurma(false);
  setDuel(true);
};
if (/^#\d{6}$/.test(location.hash)) {
  setDuel(true);
  enter(location.hash.slice(1), false);
  history.replaceState(null, '', LINK);
}
if (/^#g\d{6}$/.test(location.hash)) {
  const c = location.hash.slice(2);
  history.replaceState(null, '', LINK);
  $('vg').onclick();
  $('tcod').value = c;
  if (turma.nome) entra(c);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) drop();
  else {
    ac && ac.resume();
    if (E.stream)
      $('video')
        .play()
        .catch(() => {});
  }
});
window.arena = {
  R,
  med,
  falta,
  aviso,
  regua,
  sozinho,
  moveis,
  sabe,
  fita,
  cartoes,
  pessoas,
  fotografa,
  liga,
  turma,
  liga,
  som: {gravados, toca, bang},
  furos,
  get lugar() {
    return E.lugar;
  },
  vai,
  locais,
  ritmo,
  mover(x, y) {
    E.mv = {x, y};
  },
  car: E.car,
  campo,
  luz,
  wake,
  call,
  TIPO,
  ai,
  get duel() {
    return E.duel;
  },
  jolt,
  blast,
  get zoom() {
    return E.zoom;
  },
  set aimOn(v) {
    E.aimOn = v;
  },
  fp,
  inHand,
  sala,
  olho,
  openEye,
  found,
  begin,
  boxHit,
  net,
  launch,
  target,
  fly,
  setMode,
  setDuel,
  get foe() {
    return E.foe;
  },
  get aimNow() {
    return E.aim;
  },
  hold,
  get nade() {
    return E.nade;
  },
  xr,
  mags,
  ARM,
  pick,
  reload,
  hurtMe,
  hurtBot,
  poe,
  itens: campoItens,
  paiol,
  ponto,
  poePonto,
  ferePonto,
  G,
  get cur() {
    return E.cur;
  },
  readEnv,
  startXRgame,
  boom,
  parts,
  L,
  B,
  cam,
  ori,
  get cal() {
    return E.cal;
  },
  get WP() {
    return E.WP;
  },
  P,
  S,
  bots,
  things,
  smokes,
  step,
  draw,
  scene,
  hud,
  use,
  shoot,
  get C() {
    return C;
  },
  set(k, v) {
    C[k] = v;
  },
  aim(k) {
    E.aim = k;
  },
};
window.arenaOk = 1;
requestAnimationFrame(frame);
