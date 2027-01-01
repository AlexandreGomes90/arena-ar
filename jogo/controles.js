// Toque, rodas, direcional e teclado
import {$, clamp} from './base.js?v=24';
import {E, P, liga} from './estado.js?v=24';
import {TX} from './textos.js?v=24';
import {C, G, ARM, kinds, armas, mags} from './ajustes.js?v=24';
import {tone} from './som.js?v=24';
import {icon, wheel, say, paused, menus} from './interface.js?v=24';
import {pick, reload, shoot, naFaixa, ativa} from './armas.js?v=24';
import {inf, lob, use} from './granadas.js?v=24';

export function gshow() {
  if (!kinds().includes(E.gk)) E.gk = 'ex';
  wheel(
    $('wheel'),
    G.filter(g => kinds().includes(g[0])).map(g => ({
      k: g[0],
      t: E.duel && g[0] === 'de' ? 'Isca' : g[1],
      i: g[4],
    })),
  );
  $('gren').innerHTML = icon(E.gk) + '<span></span>';
}
$('aim').onclick = () => {
  menus();
  E.aimOn = !E.aimOn;
  $('aim').setAttribute('aria-pressed', E.aimOn);
  tone(700, 900, 0.05, 'sine', 0.05);
};
const turn = (dx, dy, e) => {
  const k = 0.0052;
  if (E.mode === 'ar' || (liga.gira && liga.gira(dx, dy, e))) return;
  P.yaw -= dx * k;
  P.pitch = clamp(P.pitch - dy * k, -1.35, 1.35);
};
function drag(el, on, move, off) {
  const ids = {};
  el.addEventListener('pointerdown', e => {
    if (!E.run || (E.semCamera && e.button > 0)) return;
    if (E.mouse && e.pointerType === 'mouse' && el === $('view')) return; // no portal, quem cuida do mouse é portal/mouse.js
    e.preventDefault();
    ids[e.pointerId] = [e.clientX, e.clientY];
    try {
      el.setPointerCapture(e.pointerId);
    } catch (x) {}
    on && on(e);
  });
  el.addEventListener('pointermove', e => {
    const l = ids[e.pointerId];
    if (!l) return;
    move(e.clientX - l[0], e.clientY - l[1], e);
    ids[e.pointerId] = [e.clientX, e.clientY];
  });
  for (const n of ['pointerup', 'pointercancel'])
    el.addEventListener(n, e => {
      if (!ids[e.pointerId]) return;
      delete ids[e.pointerId];
      off && off(e, n === 'pointercancel');
    });
}
// Toque na tela: atira; com granada na mão, segurar mira e soltar lança
// No portal, vale a hora do toque, não a hora em que o jogo o recebeu: num aparelho lento, o toque rápido virava longo e o tiro sumia
const hora = e => (E.semCamera ? e.timeStamp : performance.now());
const tch = {},
  stretch = dy => {
    if (E.mode === 'ar') E.extra = clamp(E.extra - dy * 0.03, -C.alcance, C.alcance);
  };
export function hold(k) {
  if (P.dead) return;
  if (!inf() && P.stock[k] < 1) {
    say(TX.acabou);
    return;
  }
  E.nade = k;
  E.aim = null;
  E.extra = 0;
  tone(420, 640, 0.09, 'sine', 0.09);
  say(k === 'mi' ? TX.segureMina : TX.segureGranada, 1.8);
}
drag(
  $('view'),
  e => {
    const t = (tch[e.pointerId] = {m: 0, at: hora(e)});
    if (menus() || P.dead) {
      t.skip = 1;
      return;
    }
    if (E.aim && !E.nade) {
      t.skip = 1;
      return;
    }
    if (E.nade) {
      if (!E.aim) {
        E.aim = E.nade;
        E.extra = 0;
        t.throw = 1;
      }
      return;
    }
    if (E.semCamera && e.pointerType !== 'mouse') return void (t.skip = 1); // no portal, quem atira é o botão
    if (E.mode === 'ar') {
      t.fire = 1;
      E.firing = P.trig = true;
      shoot();
    } else
      t.w = setTimeout(() => {
        if (t.m < 9 && !E.nade) {
          t.fire = 1;
          E.firing = P.trig = true;
          shoot();
        }
      }, 150);
  },
  (dx, dy, e) => {
    const t = tch[e.pointerId];
    if (t) t.m += Math.abs(dx) + Math.abs(dy);
    if (t && t.throw) stretch(dy);
    turn(dx, dy, e);
  },
  (e, lost) => {
    const t = tch[e.pointerId];
    delete tch[e.pointerId];
    if (!t || t.skip) return;
    clearTimeout(t.w);
    if (t.throw) {
      if (E.aim && !lost && use(E.aim)) E.nade = null;
      E.aim = null;
      return;
    }
    if (t.fire) {
      E.firing = false;
      return;
    }
    if (!lost && t.m < 9 && hora(e) - t.at < 260) {
      P.trig = true;
      shoot();
    }
  },
);
// Rodas: tocar e escolher, ou segurar o botão e deslizar na direção do item
// demora: ms com o dedo parado até abrir. firme: arrastar não abre antes dessa hora
function wheelUI(btn, el, keys, choose, tap, antes, demora = 260, firme = false) {
  const mark = k => el.querySelectorAll('svg>g').forEach(g => g.classList.toggle('on', g.dataset.g === k)),
    dir = (x, y, min) => {
      const K = keys();
      return Math.hypot(x, y) < min
        ? null
        : K[Math.round(((Math.atan2(x, -y) / Math.PI / 2 + 1) % 1) * K.length) % K.length];
    };
  let o = null,
    k = null,
    to = 0;
  const mostra = () => {
      menus();
      el.hidden = false;
      mark((k = null));
    },
    open = () => {
      if (!o) return;
      o.open = true;
      mostra();
    };
  drag(
    btn,
    e => {
      clearTimeout(to);
      if (antes && antes()) return (o = null);
      const was = !el.hidden;
      menus();
      o = P.dead || was ? null : {x: e.clientX, y: e.clientY, t: performance.now()};
      if (o) to = setTimeout(open, demora);
    },
    (a, b, e) => {
      if (!o) return;
      const x = e.clientX - o.x,
        y = e.clientY - o.y;
      if (!o.open && !firme && Math.hypot(x, y) > 24) {
        clearTimeout(to);
        open();
      }
      if (o.open) mark((k = dir(x, y, 26)));
    },
    (e, lost) => {
      clearTimeout(to);
      const q = o;
      o = null;
      if (!q) return;
      if (lost) {
        el.hidden = true;
        return;
      }
      if (!q.open) return tap(mostra);
      // Deslize rápido só abre a roda. Do canto da tela o dedo vai sempre para o mesmo lado, e escolhia sempre a mesma arma
      if (k !== null && performance.now() - q.t > demora + 190) {
        el.hidden = true;
        choose(k);
      } else if (firme) to = setTimeout(() => (el.hidden = true), 2500); // sem escolha, sai sozinha
      mark((k = null));
    },
  );
  const at = e => {
    const r = el.getBoundingClientRect();
    return dir(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2, r.width * 0.17);
  };
  let q = null;
  drag(
    el,
    e => mark((q = at(e))),
    (a, b, e) => mark((q = at(e))),
    (e, l) => {
      el.hidden = true;
      if (q !== null && !l) choose(q);
    },
  );
}
wheelUI(
  $('gren'),
  $('wheel'),
  kinds,
  k => {
    E.gk = k;
    $('gren').innerHTML = icon(k) + '<span></span>';
    tone(420, 640, 0.09, 'sine', 0.09);
  },
  () => lob(E.gk),
  null,
  // No portal, na pressa da luta o dedo demora ou escorrega no botão: isso ainda é lançar, não trocar de granada
  E.semCamera ? 420 : 260,
  E.semCamera,
);
// Portal: um toque no quadro volta para a arma anterior, sem parar para abrir a roda no meio da luta. Recarregar tem botão próprio
const serve = i => !E.car.on || (E.car.libera(i) && (E.car.so === null || E.car.so === i)),
  troca = () => {
    const i = [E.prev2, 2, 1, 0, 3, 4, 5].find(i => i !== E.cur && serve(i));
    if (i === undefined) reload();
    else pick(i);
  };
wheelUI(
  $('wep'),
  $('arms'),
  armas,
  k => pick(+k),
  // Pente cheio não tem o que recarregar: o toque abre a roda
  abre => E.semCamera ? troca() : (P.rel || mags[E.cur] < ARM[E.cur].m ? reload() : abre()),
  // Recarga ativa: o acerto conta quando o dedo encosta. O erro só conta quando solta, para segurar e trocar de arma continuar livre
  () => !E.semCamera && naFaixa() && (ativa(), true),
);
function cancelAim() {
  E.aim = null;
}
{
  const s = $('stick');
  s.style.pointerEvents = 'auto';
  s.style.touchAction = 'none';
  const at = e => {
    const r = s.getBoundingClientRect();
    const raio = E.semCamera ? r.width * 0.43 : 46; // no portal, o direcional muda de tamanho com a tela
    let x = (e.clientX - r.left - r.width / 2) / raio,
      y = (e.clientY - r.top - r.height / 2) / raio;
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    E.mv = l < 0.15 ? {x: 0, y: 0} : {x, y};
    $('knob').style.transform = `translate(${x * raio * 0.87}px,${y * raio * 0.87}px)`;
  };
  drag(
    s,
    at,
    (a, b, e) => at(e),
    () => {
      E.mv = {x: 0, y: 0};
      $('knob').style.transform = '';
    },
  );
}
const keys = {};
const kb = () => (E.mv = {x: (keys.d ? 1 : 0) - (keys.a ? 1 : 0), y: (keys.s ? 1 : 0) - (keys.w ? 1 : 0)});
addEventListener('keydown', e => {
  if (E.semCamera) return; // no portal, o teclado está em portal/mouse.js
  if (!E.run || paused() || e.repeat) return;
  const k = e.key.toLowerCase();
  if ('wasd'.includes(k)) {
    keys[k] = 1;
    kb();
  } else if (k === ' ') {
    e.preventDefault();
    E.firing = P.trig = true;
    shoot();
  } else if ('12345'.includes(k) && !P.dead) {
    E.extra = 0;
    E.aim = G[k - 1][0];
  } else if (k === 'r') reload();
  else if (k === 'q') pick(E.prev2);
});
addEventListener('keyup', e => {
  if (E.semCamera) return;
  const k = e.key.toLowerCase();
  if (keys[k]) {
    keys[k] = 0;
    kb();
  }
  if (k === ' ') E.firing = false;
  if ('12345'.includes(k) && E.aim === G[k - 1][0]) {
    use(E.aim);
    cancelAim();
  }
});
export const drop = () => {
  for (const k in keys) keys[k] = 0;
  E.mv = {x: 0, y: 0};
  E.firing = false;
  cancelAim();
  menus();
  $('knob').style.transform = '';
  if (liga.soltaToque) liga.soltaToque();
};
addEventListener('blur', drop);
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault());
