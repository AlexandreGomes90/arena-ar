// Um contra um: sala, presença e eventos
import {$, V, LINK} from './base.js?v=23';
import {E, P, things, bots, liga} from './estado.js?v=23';
import {DEF, FORM, C, ARM} from './ajustes.js?v=23';
import {scene} from './cena.js?v=23';
import {tone, panTo} from './som.js?v=23';
import {say, paused} from './interface.js?v=23';
import {line, bang} from './efeitos.js?v=23';
import {net, num, LOCAL, sendCfg} from './rede.js?v=23';
import {inHand, bodyRig, openEye} from './reconhecimento.js?v=23';
import {hurtMe} from './dano.js?v=23';
import {boom, smoke} from './granadas.js?v=23';
import {rest, ai} from './inimigos.js?v=23';
import {gshow} from './controles.js?v=23';
import {form} from './painel.js?v=23';
import {wheelArms} from './modelos.js?v=23';
import {pick} from './armas.js?v=23';

export function spawn() {
  const f = E.foe && net.foe ? E.foe.p : V(0, 0, (net.me || 'a') < (net.foe || 'b') ? -9 : 9);
  return [...E.WP].sort((a, b) => Math.hypot(b[0] - f.x, b[1] - f.z) - Math.hypot(a[0] - f.x, a[1] - f.z))[
    (Math.random() * 2) | 0
  ];
}
function hear(e) {
  if (!e || typeof e !== 'object') return;
  if (!E.run && e.t !== 'c') return;
  if (e.t === 'h') {
    const d = num(e.d, 0, 200);
    if (!d) return;
    if (e.b && !P.dead && !(P.safe > 0)) {
      const f = V(-Math.sin(P.yaw), 0, -Math.cos(P.yaw));
      boom(P.p.clone().addScaledVector(f, 1.6).setY(0.6), 0, 1.2, 'ex');
    }
    hurtMe(d);
  } else if (e.t === 's') {
    const w = ARM[num(e.w, 0, ARM.length - 1) | 0] || ARM[2],
      see = E.foe && !E.foe.dead;
    if (see)
      line(
        E.foe.c.clone(),
        P.p.clone().add(V((Math.random() - 0.5) * 0.5, -0.15, (Math.random() - 0.5) * 0.5)),
        0xffffff,
      );
    bang(ARM.indexOf(w), 0.55, see ? panTo(E.foe.c) : 0, see ? E.foe.d || 0 : 0);
  } else if (e.t === 'g') {
    tone(900, 500, 0.25, 'square', 0.09);
    if (!P.dead) say('Granada!', 0.9);
  } else if (e.t === 'f') {
    if (P.dead || P.safe > 0) return;
    P.blind = P.blindMax = C.flDur;
    P.blindK = 1;
    tone(5000, 300, 0.35, '', 0.4, 0, true);
    tone(3200, 3000, 0.7, 'sine', 0.05);
  } else if (e.t === 'u') {
    if (!E.foe) return;
    E.foe.smoke = performance.now() + C.fuDur * 1000;
    const s = smoke(E.foe.at ? E.foe.c : P.p);
    s.on = 1;
    s.R = Math.min(C.fuRaio, 1.1);
  } else if (e.t === 'k') {
    net.fake = performance.now() + C.deDur * 1000;
  } else if (e.t === 'c' && e.c && typeof e.c === 'object') {
    for (const [, ...rows] of FORM)
      for (const [k, , a, b] of rows) {
        const v = e.c[k];
        if (LOCAL.includes(k) || typeof v !== typeof DEF[k]) continue;
        C[k] = typeof v === 'number' ? (num(v, a, b) ?? C[k]) : v;
      }
    if (!$('panel').hidden) form();
  }
}
const lobby = () => {
  const o = net.others || [];
  $('sala').hidden = $('lob').hidden = !E.duel;
  $('sala').firstElementChild.hidden = !!sala.code;
  $('sai').hidden = !sala.code;
  $('inv').hidden = !sala.host || !sala.up || sala.waiting || !!o.length;
  const espera = Date.now() - sala.at;
  $('lob').textContent =
    sala.msg ||
    (!sala.code
      ? 'Um cria a sala e o outro entra com o código.'
      : !sala.up && !o.length
        ? espera > 12000
          ? 'Ainda procurando o servidor. Confira a internet deste celular.'
          : 'Conectando ao servidor.'
        : !o.length
          ? sala.host
            ? 'Sala ' + sala.code + (sala.waiting ? '. Esperando o rival voltar.' : '. Esperando o outro celular.')
            : sala.full
              ? 'A sala ' + sala.code + ' já tem dois jogadores.'
              : 'Procurando a sala ' +
                sala.code +
                '.' +
                (espera > 8000 ? ' Confira o código e deixe o jogo aberto na tela do outro celular.' : '')
          : 'Conectados' +
            (sala.direct ? '' : ' pela internet') +
            '. ' +
            (o[0].presence.m === 'ar'
              ? 'Ele já entrou. Toque em Jogar com a câmera.'
              : 'Nos dois, toquem em Jogar com a câmera.'));
};
function onPeers({peers}) {
  const me = peers.find(p => p.sameTab);
  net.me = me && me.peer;
  if (!E.duel || !me) return;
  const all = (net.others = peers.filter(
    p => !p.sameTab && p.kind === 'viewer' && p.presence && p.presence.du === 1,
  ));
  const mine = E.run && net.ready ? E.mode : '',
    ok = all.filter(p => p.presence.m === mine && (!p.presence.f || p.presence.f === net.me));
  let f = mine
    ? ok.find(p => p.peer === net.foe) ||
      ok.find(p => p.presence.f === net.me) ||
      [...ok].sort((a, b) => (a.peer < b.peer ? -1 : 1))[0]
    : null;
  if ((f ? f.peer : null) !== net.foe) {
    net.foe = f ? f.peer : null;
    net.out = [];
    things
      .filter(o => o.rem)
      .forEach(o => {
        scene.remove(o.g);
        things.splice(things.indexOf(o), 1);
      });
    if (f) {
      const ev = Array.isArray(f.presence.ev) ? f.presence.ev : [];
      net.seen =
        f.presence.f === net.me ? 0 : ev.reduce((m, e) => Math.max(m, num(e && e.i, 0, 1e9) || 0), 0);
      E.foe.fresh = true;
      P.hp = 100;
      if (E.mode === 'sala') {
        const w = net.me < net.foe ? 1 : -1;
        P.p.set(4.1 * w, 1.6, 3.5 * w);
        P.yaw = Math.atan2(w * 4.1, w * 3.5);
        P.pitch = -0.05;
      }
      say('Rival na partida. Valendo', 2);
      if (net.me < net.foe) sendCfg();
    } else if (E.run) say('O rival saiu', 2);
  }
  if (f) {
    const q = f.presence;
    E.foe.hp = num(q.hp, 0, 100) ?? 100;
    E.foe.down = !!q.d;
    E.foe.held = q.o !== 0;
    const x = num(q.x, 0, 999) || 0;
    if (x > P.kills) {
      say('Rival eliminado');
      tone(300, 900, 0.2, 'triangle', 0.15);
    }
    P.kills = x;
    if (q.f === net.me) {
      const ak = num(q.ak, 0, 1e9) || 0;
      net.out = net.out.filter(e => e.i > ak);
    }
    for (const e of Array.isArray(q.ev) ? q.ev.slice(0, 80) : []) {
      const i = num(e && e.i, 0, 1e9);
      if (!i || i <= net.seen) continue;
      net.seen = i;
      hear(e);
    }
  }
  lobby();
}
export function netTick(t) {
  if (!E.duel || !net.room || t - net.sent < 50) return;
  net.sent = t;
  const on = E.run && net.ready;
  net.room
    .presence(
      on
        ? {
            du: 1,
            m: E.mode,
            f: net.foe,
            hp: Math.ceil(P.hp),
            o: !paused() && inHand() ? 1 : 0,
            d: P.dead || P.safe > 0 ? 1 : 0,
            x: P.deaths,
            ak: net.seen,
            ev: net.out,
          }
        : {du: 1, m: null, f: null, p: null, ev: null},
    )
    .catch(() => {});
  if (on && !net.foe && E.cal === null && t - (net.nag || 0) > 4000) {
    net.nag = t;
    const o = (net.others || [])[0];
    say(
      o && o.presence.m && o.presence.m !== E.mode
        ? 'O outro celular está em outro modo'
        : 'Esperando o outro celular',
      3.8,
    );
  }
}
export function setDuel(on) {
  E.duel = on;
  if (on) openEye();
  $('hud').classList.toggle('duel', on);
  gshow();
  wheelArms();
  if (on && ARM[E.cur].gl) pick(2);
  $('vb').setAttribute('aria-pressed', !on && !E.car.want);
  $('vc').setAttribute('aria-pressed', !on && E.car.want);
  $('car').hidden = on || !E.car.want;
  $('tips').hidden = !on && E.car.want;
  $('loc').hidden = on || E.car.want;
  $('vp').setAttribute('aria-pressed', on);
  $('intro').hidden = $('go').hidden = on;
  ai.forEach(rest);
  if (on && !E.foe) {
    const el = document.createElement('div');
    el.className = 'tag';
    el.innerHTML = '<i><b></b></i><span></span>';
    $('tags').append(el);
    E.foe = {
      net: 1,
      n: 'Rival',
      g: bodyRig(),
      c: V(),
      at: 0,
      vis: false,
      smoke: 0,
      down: false,
      p: V(),
      yaw: 0,
      hp: 100,
      dead: 1,
      el,
      st: '',
    };
    E.foe.g.visible = false;
  }
  bots.splice(0, 9, ...(on ? [E.foe] : ai));
  net.foe = null;
  net.out = [];
  if (!on) {
    leave();
    liga.place();
  }
  lobby();
}
// Sala por código: a conexão em si fica em sala.js
export const sala = {
  code: '',
  host: false,
  msg: '',
  up: false,
  link: null,
  mine: {},
  other: null,
  full: false,
  waiting: false,
  at: 0,
  direct: false,
};
const upd = () => {
  const me = {peer: sala.host ? 'a' : 'b', sameTab: true, kind: 'viewer', presence: sala.mine};
  onPeers({
    peers: sala.other
      ? [me, {peer: sala.host ? 'b' : 'a', sameTab: false, kind: 'viewer', presence: sala.other}]
      : [me],
  });
  lobby();
};
function leave(m) {
  const l = sala.link;
  Object.assign(sala, {
    code: '',
    up: false,
    host: false,
    link: null,
    other: null,
    full: false,
    waiting: false,
    direct: false,
    msg: m || '',
  });
  net.room = null;
  if (l) l.close();
  if (net.foe || (net.others || []).length)
    onPeers({peers: [{peer: 'a', sameTab: true, kind: 'viewer', presence: {}}]});
  lobby();
}
export function enter(code, host) {
  leave();
  if (!window.mqtt || !window.Sala || !crypto.subtle)
    return leave('A conexão não carregou. Recarregue a página.');
  Object.assign(sala, {code, host, mine: {du: 1}, at: Date.now()});
  net.room = {
    presence: async q => {
      for (const k in q) q[k] === null ? delete sala.mine[k] : (sala.mine[k] = q[k]);
      if (sala.link) sala.link.send(sala.mine);
    },
  };
  const l = (sala.link = Sala({
    code,
    host,
    onState: d => {
      if (sala.link !== l) return;
      sala.other = d;
      upd();
    },
    onStatus: x => {
      if (sala.link !== l) return;
      if (x.error) return leave('A conexão não abriu neste navegador. Use o Safari ou o Chrome.');
      sala.up = x.online;
      sala.full = x.full;
      sala.waiting = x.waiting;
      sala.direct = x.direct;
      lobby();
    },
  }));
  l.send(sala.mine); // a primeira presença não depende do próximo quadro 3D
  lobby();
}
const novo = () => String((crypto.getRandomValues(new Uint32Array(1))[0] % 900000) + 100000);
$('sai').onclick = () => leave();
$('mk').onclick = () => enter(novo(), true);
$('in').onclick = () => {
  const c = $('cod').value.replace(/\D/g, '');
  $('cod').blur();
  if (c.length !== 6) {
    sala.msg = 'O código tem 6 números.';
    return lobby();
  }
  enter(c, false);
};
$('cod').addEventListener('keydown', e => {
  if (e.key === 'Enter') $('in').click();
});
$('inv').onclick = async () => {
  const u = LINK + '#' + sala.code;
  try {
    await navigator.clipboard.writeText(u);
    $('inv').textContent = 'Convite copiado';
  } catch (e) {
    $('inv').textContent = u;
  }
  setTimeout(() => ($('inv').textContent = 'Copiar convite'), 4000);
};
