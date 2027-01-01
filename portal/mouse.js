// Computador: mouse preso na tela, teclado e as teclas da primeira partida. O toque continua em jogo/controles.js.
// Notebook com tela de toque usa os dois: quem manda é o último que mexeu (E.entrada), nunca o que o aparelho diz ter
import {$, clamp} from '../jogo/base.js?v=24';
import {E, P} from '../jogo/estado.js?v=24';
import {armas, kinds} from '../jogo/ajustes.js?v=24';
import {TX} from './textos.js?v=24';
import {icon, say, paused, menus} from '../jogo/interface.js?v=24';
import {pick, reload, shoot} from '../jogo/armas.js?v=24';
import {escolhe, desliza} from './melhorias.js?v=24';
import {inf, use} from '../jogo/granadas.js?v=24';
import {quer, agacha, baixa, pula} from './corpo.js?v=24';

const view = $('view'),
  BASE = 0.0022, // giro por ponto do mouse, em radianos, com sensibilidade 1
  guarda = (k, v) => {
    try {
      if (v === undefined) return localStorage.getItem(k);
      localStorage.setItem(k, v);
    } catch (e) {}
    return null;
  };
export const mouse = {
  sens: clamp(+guarda('visor-mouse') || 1, 0.2, 3),
  ajusta(v) {
    mouse.sens = clamp(+v || 1, 0.2, 3);
    guarda('visor-mouse', mouse.sens);
  },
};
export const preso = () => document.pointerLockElement === view;

// ---- Quem está mandando: mouse ou toque
function troca(m) {
  if (E.entrada === m) return;
  E.entrada = m;
  document.body.classList.toggle('mouse', m === 'mouse');
  limpa();
  if (m === 'toque') solta();
  else if (E.run && !paused()) prende(); // só funciona dentro de um clique; se não der, o próximo clique prende
}
let toqueEm = -1e4; // depois de um toque, o navegador inventa movimento de mouse
addEventListener(
  'pointerdown',
  e => {
    if (e.pointerType !== 'mouse') toqueEm = performance.now();
    troca(e.pointerType === 'mouse' ? 'mouse' : 'toque');
    // Ainda não prendeu nenhuma vez: tenta no clique, sem tirar a mira por arrasto, que é a reserva
    if (e.pointerType === 'mouse' && !e.button && E.run && !paused() && !E.mouse && falhas < 3 && view.contains(e.target)) prende();
  },
  true,
);
addEventListener(
  'pointermove',
  e => {
    if (e.pointerType === 'mouse' && !E.run && performance.now() - toqueEm > 1200) troca('mouse');
  },
  true,
);

// ---- Prender e soltar o mouse
let pedindo = null,
  falhas = 0, // página que não deixa prender o mouse: depois de três tentativas, mira arrastando
  desistiu = false, // saiu para o menu ou pausou com o pedido ainda no ar
  querendo = false; // soltura pedida pelo jogo: não abre a pausa
const pede = () =>
  new Promise(ok => {
    const fim = v => {
        document.removeEventListener('pointerlockchange', a);
        document.removeEventListener('pointerlockerror', b);
        clearTimeout(t);
        ok(v);
      },
      a = () => fim(preso()),
      b = () => fim(false),
      t = setTimeout(() => fim(preso()), 700);
    document.addEventListener('pointerlockchange', a);
    document.addEventListener('pointerlockerror', b);
    try {
      const r = view.requestPointerLock();
      if (r && r.catch) r.catch(b);
    } catch (e) {
      b();
    }
  });
// Logo depois do Esc, o navegador recusa prender de novo por cerca de 1 segundo: por isso insiste
export function prende() {
  desistiu = false;
  if (E.entrada !== 'mouse' || preso()) return Promise.resolve(true);
  if (!view.requestPointerLock) return Promise.resolve((E.mouse = false));
  return (pedindo ??= (async () => {
    let foi = false;
    for (let i = 0; i < 6 && !foi && !desistiu && E.entrada === 'mouse'; i++) {
      if (i) await new Promise(q => setTimeout(q, 300));
      foi = await pede();
    }
    pedindo = null;
    if (foi && desistiu) return solta(), false;
    if (!foi && !desistiu) falhas++;
    if (foi) E.mouse = true; // já prendeu uma vez: aqui o mouse funciona preso
    return foi;
  })());
}
export function solta() {
  if (!preso()) return;
  querendo = true;
  document.exitPointerLock();
}
export const pausa = () => {
  limpa();
  if (!E.run || !$('fim').hidden || !$('panel').hidden) return;
  desistiu = true;
  $('open').onclick();
};
document.addEventListener('pointerlockchange', () => {
  if (preso()) return;
  limpa();
  if (!querendo) pausa(); // Esc, troca de janela ou aviso do sistema
  querendo = false;
});
$('open').addEventListener('click', () => (desistiu = true));
$('exit').addEventListener('click', () => {
  desistiu = true;
  solta();
});
// Fim da missão: o mouse volta para escolher o que fazer, e prende de novo no clique que começa outra
let escolheu = false; // uma escolha por tela de fim: Enter ou toque duplo pulava uma missão
new MutationObserver(() => {
  escolheu = false;
  if (!$('fim').hidden) solta();
}).observe($('fim'), {attributes: true, attributeFilter: ['hidden']});
$('fim').addEventListener(
  'click',
  e => {
    const f = e.target.dataset && e.target.dataset.f;
    if (!f) return;
    if (f === 'i') return void (desistiu = true);
    if (escolheu) return e.stopImmediatePropagation();
    escolheu = true;
    prende();
  },
  true,
);
document.addEventListener('visibilitychange', () => document.hidden && E.entrada === 'mouse' && pausa());

// ---- Mouse
const mira = v => {
  E.aimOn = v;
  $('aim').setAttribute('aria-pressed', v);
};
addEventListener('mousemove', e => {
  if (!preso() || paused()) return;
  // Alguns navegadores soltam um salto enorme de vez em quando: ninguém gira isso em um só aviso
  if (Math.abs(e.movementX) > 500 || Math.abs(e.movementY) > 500) return;
  if (E.escolha) return desliza(e.movementX);
  const k = (BASE * mouse.sens) / (E.zoom || 1);
  P.yaw -= e.movementX * k;
  P.pitch = clamp(P.pitch - e.movementY * k, -1.35, 1.35);
  if (e.movementX || e.movementY) usou('olhar', Math.abs(e.movementX) + Math.abs(e.movementY));
});
addEventListener('mousedown', e => {
  if (!E.run || paused() || E.entrada !== 'mouse') return;
  if (e.button === 1) e.preventDefault(); // sem a rolagem automática
  if (e.button === 2) {
    mira(true);
    return usou('mirar');
  }
  if (e.button) return;
  if (!preso()) {
    if (view.contains(e.target) && E.mouse) prende();
    return;
  }
  if (E.escolha) return escolhe();
  if (P.dead) return;
  menus();
  E.firing = P.trig = true;
  shoot();
  usou('atirar');
});
addEventListener('mouseup', e => {
  if (E.entrada !== 'mouse') return;
  if (e.button === 2) mira(false);
  if (e.button === 0) E.firing = false;
});
// Fora da partida, a roda e as setas rolam só a caixa aberta. No fim dela, a página do portal em volta não pode andar
const cabe = (e, d) => {
  for (; e && e !== document.body && e !== document; e = e.parentNode)
    if (e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY) && (d < 0 ? e.scrollTop > 0 : e.scrollTop + e.clientHeight < e.scrollHeight - 1)) return true;
  return false;
};
const ROLA = {ArrowDown: 40, ArrowUp: -40, PageDown: 300, PageUp: -300, Space: 300, Home: -1e5, End: 1e5};
function rolaCaixa(e) {
  const d = ROLA[e.code],
    a = e.target;
  if (!d || a.type === 'range' || (e.code === 'Space' && /^(BUTTON|INPUT)$/.test(a.tagName))) return; // a tecla é do botão ou da barra
  e.preventDefault();
  const c = ['fim', 'panel', 'start'].map($).find(q => !q.hidden);
  if (c) c.scrollBy(0, d);
}
// Roda: próxima arma liberada. Junta os passinhos do touchpad e espera um pouco entre uma troca e outra
let roda = 0,
  girouEm = 0,
  rodouEm = 0;
const vale = i => !E.car.on || (E.car.libera(i) && (E.car.so === null || E.car.so === i));
export function gira(d) {
  const l = armas().map(Number),
    n = l.length;
  for (let k = 1, i = l.indexOf(E.cur); k < n; k++) {
    const q = l[(((i + d * k) % n) + n) % n];
    if (vale(q)) return pick(q);
  }
}
addEventListener(
  'wheel',
  e => {
    if (!E.run || paused()) {
      if (!e.ctrlKey && !cabe(e.target, e.deltaY)) e.preventDefault();
      return;
    }
    e.preventDefault();
    const t = performance.now();
    if (t - rodouEm > 250) roda = 0;
    rodouEm = t;
    if (e.ctrlKey || P.dead || E.escolha || t - girouEm < 130) return;
    roda += e.deltaMode ? e.deltaY * 40 : e.deltaY;
    if (Math.abs(roda) < 40) return;
    gira(Math.sign(roda));
    roda = 0;
    girouEm = t;
    usou('arma');
  },
  {passive: false},
);

// ---- Teclado: vale o lugar da tecla, não a letra. Em teclado francês, W e A mudam de letra e continuam no mesmo lugar
const ANDA = {KeyW: 'w', ArrowUp: 'w', KeyS: 's', ArrowDown: 's', KeyA: 'a', ArrowLeft: 'a', KeyD: 'd', ArrowRight: 'd'},
  em = {};
function anda() {
  const v = k => Object.keys(ANDA).some(c => ANDA[c] === k && em[c]),
    x = v('d') - v('a'),
    y = v('s') - v('w'),
    l = Math.hypot(x, y) || 1; // na diagonal, a mesma velocidade
  E.mv = {x: x / l, y: y / l};
}
function limpa() {
  quer.corre = false;
  baixa(false);
  ctrl = 0;
  for (const k in em) em[k] = 0;
  E.mv = {x: 0, y: 0};
  E.firing = false;
  E.aim = null;
  if (E.aimOn) mira(false);
}
// Agachar: toque curto na tecla troca e fica; segurar vale enquanto segura
let desde = 0,
  ctrl = 0; // Ctrl apertado para agachar
const AGACHA = ['KeyC', 'ControlLeft', 'ControlRight'];
// Ctrl+W fecha a aba, e página nenhuma pode impedir. Com o Ctrl apertado, o navegador pelo menos pergunta antes de sair
addEventListener('beforeunload', e => {
  if (!ctrl || !E.run || paused()) return;
  e.preventDefault();
  e.returnValue = '';
});
// Em tela cheia, alguns navegadores deixam o jogo ficar com essas teclas
document.addEventListener('fullscreenchange', () => {
  try {
    if (document.fullscreenElement && navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['KeyW', 'KeyT', 'KeyN']).catch(() => {});
  } catch (e) {}
});
addEventListener('blur', () => E.entrada === 'mouse' && limpa());
addEventListener('keydown', e => {
  if (e.metaKey || e.altKey || (e.ctrlKey && !ctrl && !AGACHA.includes(e.code))) return; // atalhos do navegador
  if (!$('fim').hidden && E.run && (e.code === 'Enter' || e.code === 'NumpadEnter')) {
    if (e.repeat) return e.preventDefault(); // Enter que já vinha apertado não escolhe
    const b = $('fim').querySelector('.main');
    if (b && document.activeElement !== b) b.click();
    return;
  }
  if (!E.run || paused()) return rolaCaixa(e);
  const c = e.code;
  if (ANDA[c] || c === 'Space' || ctrl) e.preventDefault(); // a página do portal não pode rolar, e Ctrl com letra não pode abrir nada do navegador
  if (e.repeat) return;
  if (E.escolha && /^(Digit[12]|Numpad[12]|Enter)$/.test(c)) return escolhe(c === 'Enter' ? undefined : c.at(-1) - 1);
  if (ANDA[c]) {
    em[c] = 1;
    anda();
    usou('andar');
  } else if (c === 'Escape') {
    if (!preso()) pausa(); // preso, quem solta é o navegador, e a pausa vem daí
  } else if (c === 'KeyP') preso() ? document.exitPointerLock() : pausa();
  else if (P.dead) return;
  else if (c === 'ShiftLeft' || c === 'ShiftRight') {
    quer.corre = true;
    usou('correr');
  } else if (AGACHA.includes(c)) {
    if (c !== 'KeyC') ctrl = 1;
    desde = quer.baixo ? 0 : performance.now();
    agacha();
    usou('agachar');
  } else if (c === 'Space') {
    pula();
    usou('pular');
  } else if (c === 'KeyR') {
    reload();
    usou('recarregar');
  } else if (c === 'KeyQ') {
    if (vale(E.prev2)) pick(E.prev2);
  } else if (/^Digit[1-6]$/.test(c)) pick(c[5] - 1);
  else if (c === 'KeyG') {
    // Segurar mostra onde cai; soltar lança
    if (!inf() && P.stock[E.gk] < 1) return say(TX.acabou);
    E.extra = 0;
    E.aim = E.gk;
    usou('granada');
  } else if (c === 'KeyT') {
    const l = kinds();
    E.gk = l[(l.indexOf(E.gk) + 1) % l.length];
    $('gren').innerHTML = icon(E.gk) + '<span></span>';
    usou('tipo');
  }
});
addEventListener('keyup', e => {
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') quer.corre = false;
  if (AGACHA.includes(e.code)) {
    if (e.code !== 'KeyC') ctrl = 0;
    if (desde && performance.now() - desde > 260) agacha(false);
    desde = 0;
  }
  if (em[e.code]) {
    em[e.code] = 0;
    anda();
  }
  if (e.code === 'KeyG' && E.aim) {
    use(E.aim);
    E.aim = null;
  }
});

// ---- Teclas na primeira partida: cada uma some quando é usada
const T = (...t) => t.map(k => `<kbd>${k}</kbd>`).join(''),
  bicho = l =>
    `<svg viewBox="0 0 24 30" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="2" width="18" height="26" rx="9"/><path d="M12 2v10M3 12h18"/>${l}</svg>`,
  cheio = 'fill="#ffc23d" stroke="none"';
export const TECLAS = [
  ['olhar', bicho('')],
  ['atirar', bicho(`<path d="M11 3.2A8 8 0 0 0 4 11h7z" ${cheio}/>`)],
  ['mirar', bicho(`<path d="M13 3.2A8 8 0 0 1 20 11h-7z" ${cheio}/>`)],
  ['andar', '<span class="wasd">' + T('W') + '<br>' + T('A', 'S', 'D') + '</span>'],
  ['correr', T('Shift')],
  ['agachar', T('C')],
  ['pular', T(TX.espaco)],
  ['recarregar', T('R')],
  ['arma', bicho(`<rect x="10" y="5" width="4" height="8" rx="2" ${cheio}/>`)],
  ['granada', T('G')],
  ['tipo', T('T')],
  ['pausa', T('Esc')],
];
const CORPO = ['correr', 'agachar', 'pular']; // estas a aula da primeira missão ensina, uma por vez (portal/corpo.js)
export const listaTeclas = (tudo = true) => TECLAS.filter(([k]) => tudo || !CORPO.includes(k)).map(([k, d]) => `<div data-k="${k}"><i>${d}</i>${TX.teclas[k]}</div>`).join('');
const aula = {on: false, falta: null, olhou: 0};
export function ensina() {
  if (E.entrada !== 'mouse' || guarda('visor-teclas')) return;
  aula.on = true;
  aula.olhou = 0;
  aula.falta = new Set(TECLAS.map(t => t[0]));
  $('teclas').innerHTML = listaTeclas(false);
  $('teclas').hidden = false;
}
function usou(k, n = 0) {
  if (!aula.on) return;
  if (k === 'olhar' && (aula.olhou += n) < 400) return;
  if (!aula.falta.delete(k)) return;
  const e = $('teclas').querySelector(`[data-k=${k}]`);
  if (e) e.classList.add('ok');
  // Sabendo o básico, o quadro sai da frente. As teclas continuam na pausa
  if (['olhar', 'atirar', 'andar', 'recarregar'].every(q => !aula.falta.has(q))) fecha();
}
function fecha() {
  aula.on = false;
  guarda('visor-teclas', 1);
  setTimeout(() => ($('teclas').hidden = true), 1200);
}

// Antes do primeiro movimento, só um palpite para as dicas do menu
troca(matchMedia('(hover:hover) and (pointer:fine)').matches ? 'mouse' : 'toque');
