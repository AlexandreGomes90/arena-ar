// Chegada, movimento e tiro dos inimigos
import * as T from 'three';
import {ADD} from '../fp/fp.js?v=17';
import {PERTO} from '../campo.js?v=17';
import {$, V, clamp, eye, rnd} from './base.js?v=17';
import {E, P, things, bots, xr} from './estado.js?v=17';
import {C, ARM, S, TIPO, DUEL0} from './ajustes.js?v=17';
import {scene, cam, proj} from './cena.js?v=17';
import {tone, panTo, toca} from './som.js?v=17';
import {clear, sees, push} from './colisao.js?v=17';
import {tracer, bang, part, smokeT} from './efeitos.js?v=17';
import {kit} from './modelos.js?v=17';
import {stepFoe} from './reconhecimento.js?v=17';
import {hurtMe} from './dano.js?v=17';
import {aviso, luz, campo, corB} from './ambiente.js?v=17';

for (const tipo of ['assalto', 'invasor', 'atirador', 'chefe']) {
  const t = TIPO[tipo],
    el = document.createElement('div');
  el.className = 'tag';
  el.innerHTML = '<i><b></b></i><span></span>';
  $('tags').append(el);
  const g = kit({cor: t.cor, luz: t.luz, k: t.k || 1});
  scene.add(g);
  await g.arm('AR_3');
  g.visible = false;
  bots.push({
    tipo,
    n: t.n,
    hk: t.k || 1,
    g,
    p: V(),
    v: V(),
    yaw: Math.PI,
    hp: t.hp,
    max: t.hp,
    dead: 1,
    off: true,
    blind: 0,
    see: 0,
    cool: 1,
    el,
    st: '',
  });
}
// Distância de combate: na câmera, cada tipo ocupa uma parte do espaço que o lugar tem. Sem câmera, vale a faixa fixa
function alcanceDe(t) {
  if (!xr.on) return t.faixa;
  const {perto: p, alcance: a} = campo.perfil,
    k = Math.max(0, a - p);
  return [p + k * t.zona[0], p + k * t.zona[1]];
}
// Chegada: em lugar pequeno, sempre do ponto mais fundo; em lugar aberto, ora de longe, ora na distância de combate
function chegada(t) {
  const [a, b] = alcanceDe(t);
  if (!xr.on) return (a + b) / 2;
  const q = campo.perfil;
  return q.tipo === 'pequeno' || (q.tipo === 'aberto' && Math.random() < 0.4)
    ? q.alcance
    : a + Math.random() * (b - a);
}
// Lugar de entrada: chão livre, na distância do tipo e, se der, fora da visão, para ninguém surgir do nada na frente do jogador
function entry(b) {
  const t = TIPO[b.tipo],
    alvo = chegada(t),
    colado = xr.on ? campo.perfil.perto - 0.1 : 1.9,
    f = V(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)),
    q = E.WP.map(w => {
      const x = w[0] - P.p.x,
        z = w[1] - P.p.z,
        d = Math.hypot(x, z) || 1,
        c = (x * f.x + z * f.z) / d,
        near = bots.some(o => o !== b && !o.dead && Math.hypot(o.p.x - w[0], o.p.z - w[1]) < 1);
      return {
        w,
        s:
          Math.abs(d - alvo) * (xr.on ? 1.1 : 0.6) +
          (c > 0.72 ? 1.6 : c > -0.3 ? 0 : 0.9) +
          (near ? 5 : 0) +
          (d < colado ? 4 : 0) +
          (E.lugar && E.mode === 'sala'
            ? (clear(V(w[0], 1.5, w[1]), P.p) ? 2.6 : 0) + (d < 4.5 ? 5 : 0) + (d > 11 ? 1.5 : 0)
            : 0) +
          Math.random(),
      };
    }).sort((a, c) => a.s - c.s)[0];
  return q && q.w;
}
export function wake(b, at) {
  const t = TIPO[b.tipo],
    w = at || entry(b);
  if (!w) {
    if (xr.on) aviso();
    return null;
  }
  b.fora = false;
  b.ruim = 0;
  const D = E.car.on ? E.car.nivel : E.turma ? E.turma.nivel : DUEL0;
  Object.assign(b, {
    off: false,
    dead: 0,
    max: t.hp * (b.tipo === 'chefe' ? 1 : D.hp),
    blind: 0,
    see: 0,
    cool: 1 + Math.random(),
    lure: null,
    go: null,
    gt: 0,
    born: 0.5,
    mira: 0,
    rest: 0,
    escudo: false,
    vis: -9,
    esc: 0,
  });
  b.hp = b.max;
  b.p.set(w[0], 0, w[1]);
  b.v.set(0, 0, 0);
  b.yaw = Math.atan2(-(P.p.x - w[0]), -(P.p.z - w[1]));
  b.g.rotation.x = 0;
  b.g.position.copy(b.p);
  b.g.rotation.y = b.yaw;
  b.g.fade(0);
  b.g.lit = -1;
  for (let i = 0; i < 5; i++)
    part(
      V(b.p.x, 0.2 + i * 0.3, b.p.z).add(rnd(0.4)),
      V(0, 0.25, 0),
      0xffffff,
      0.55,
      0.8 + Math.random() * 0.4,
      {sprite: 1, map: smokeT[i % 2], g: -0.1, grow: 0.8, op: 0.5},
    );
  tone(420, 160, 0.22, 'triangle', 0.06, panTo(b.p));
  return b;
}
export const rest = b => {
  b.off = true;
  b.dead = 1;
  b.g.visible = false;
  b.el.style.display = 'none';
};
export const call = tipo => {
  if (xr.on && xr.st === 'LIMITED') return null;
  const b =
    ai.find(o => o.tipo === tipo && o.off) || (tipo !== 'chefe' && ai.find(o => o.tipo !== 'chefe' && o.off));
  return b ? wake(b) : null;
};
// Abrigo: depois de atirar, o inimigo pode se esconder e voltar. Caminho bloqueado por peça vale menos
function cob(b, w) {
  const v = clear(V(w[0], 1.5, w[1]), P.p),
    anda = clear(V(b.p.x, 0.45, b.p.z), V(w[0], 0.45, w[1]));
  return (b.esc > 0 ? (v ? 3.2 : -1.6) : v ? 0 : 1.3) + (anda ? 0 : 2.4);
}
function goal(b) {
  const t = TIPO[b.tipo],
    [f0, f1] = alcanceDe(t),
    min = xr.on ? campo.perfil.perto - 0.1 : 1.8,
    A = Math.atan2(b.p.x - P.p.x, b.p.z - P.p.z);
  let best = null,
    bs = 1e9;
  for (const w of E.WP) {
    const x = w[0] - P.p.x,
      z = w[1] - P.p.z,
      d = Math.hypot(x, z),
      m = Math.hypot(w[0] - b.p.x, w[1] - b.p.z);
    if (m < 0.5 || d < min) continue;
    let a = Math.abs(Math.atan2(x, z) - A);
    if (a > Math.PI) a = Math.PI * 2 - a;
    const out = d < f0 ? f0 - d : d > f1 ? d - f1 : 0,
      s =
        out * 2 +
        a * 0.9 +
        m * 0.15 +
        Math.random() * 1.4 +
        (E.mode === 'sala' ? cob(b, w) : 0) +
        (bots.some(o => o !== b && !o.dead && o.go && Math.hypot(o.go.x - w[0], o.go.z - w[1]) < 0.9)
          ? 2
          : 0);
    if (s < bs) {
      bs = s;
      best = w;
    }
  }
  return best ? V(best[0], 0, best[1]) : null;
}
// Tiro do inimigo: sai da arma dele, e a chance de acertar depende do nível, da distância e de o jogador ter saído do lugar
function enemyShot(b, t, D, sure) {
  const m = b.g.muzzle(V()),
    d = m.distanceTo(P.p),
    moved = b.lock ? Math.hypot(P.p.x - b.lock.x, P.p.z - b.lock.z) : 0,
    p = sure ? (moved > 0.35 ? 0 : 1) : D.hit * clamp(1.25 - d * 0.07, 0.6, 1.1) * (moved > 0.3 ? 0.5 : 1),
    hit = Math.random() < p,
    e = P.p.clone();
  b.g.fire();
  if (!hit)
    e.add(
      V(
        (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.6),
        (Math.random() - 0.4) * 0.5,
        (Math.random() - 0.5) * 0.6,
      ),
    );
  tracer(m, e, TIPO[b.tipo].luz);
  const pan = panTo(b.p),
    w = ARM.findIndex(a => a.id === t.arma);
  bang(w, clamp(0.5 - d * 0.045, 0.16, 0.45), pan, d);
  if (hit) hurtMe(t.dano * D.dano, b.p);
  else tone(3200, 900, 0.07, '', 0.05, -pan, true);
}
export function stepBots(dt) {
  if (E.duel) {
    for (const b of bots) stepFoe(b, dt);
    return;
  }
  const D = E.car.on ? E.car.nivel : E.turma ? E.turma.nivel : DUEL0,
    lost = xr.on && xr.st === 'LIMITED';
  let vivos = 0;
  for (const b of bots) if (!b.off && !b.dead) vivos++;
  if (E.car.on) E.car.step(dt, vivos);
  for (const b of bots) {
    if (b.off) {
      b.g.visible = false;
      continue;
    }
    const t = TIPO[b.tipo];
    b.g.visible = true;
    if (b.dead) {
      b.dead -= dt;
      const f = clamp((3 - b.dead) / 0.55, 0, 1);
      b.g.step(dt, 0, {dead: f});
      b.g.rotation.x = f * f * 1.42;
      b.g.position.y = 0.1 * f;
      b.g.fade(clamp(b.dead / 0.7 - 1, 0, 1));
      if (b.dead <= 0.7) {
        rest(b);
        if (!E.car.on) b.wait = 1.2;
      }
      continue;
    }
    if (b.born > 0) {
      b.born -= dt;
      b.g.fade(clamp(1 - b.born / 0.5, 0, 1));
    }
    b.blind = Math.max(0, b.blind - dt);
    b.cool -= dt;
    b.gt -= dt;
    if (b.esc > 0) {
      b.esc -= dt;
      if (b.esc <= 0) b.gt = 0;
    }
    let look = P.p,
      sp = t.v * D.vel,
      go = b.go,
      low = 0;
    const d = things.find(o => o.on > 0 && !o.rem && o.p.distanceTo(b.p) < C.deRaio),
      dist = Math.hypot(b.p.x - P.p.x, b.p.z - P.p.z),
      ve = !P.dead && !lost && !b.fora && sees(eye(b), P.p);
    b.st = '';
    if (b.blind) {
      b.st = 'Cego';
      sp *= 0.3;
      b.see = 0;
      b.mira = 0;
      b.rest = 0;
      low = 0.5;
    } else if (d) {
      b.st = 'Enganado';
      if (b.lure !== d) {
        b.lure = d;
        S.de.efeito++;
      }
      look = d.p;
      go = d.p.distanceTo(b.p) > 1.1 ? d.p : null;
      b.see = 0;
      b.mira = 0;
      if (b.cool < 0) {
        b.cool = 0.9;
        b.g.fire();
        tracer(b.g.muzzle(V()), V(d.p.x, 1.2, d.p.z), t.luz);
        tone(700, 200, 0.09, 'sawtooth', 0.035, panTo(b.p));
      }
    } else if (ve) {
      b.see += dt;
      if (inf_fire() && b.see > D.react && b.born <= 0) {
        if (b.tipo === 'atirador') {
          // Atirador: a linha avisa; um passo para o lado antes do disparo evita o dano
          if (!b.mira && b.cool < 0) {
            b.mira = 1.25;
            b.lock = P.p.clone();
            tone(1500, 1900, 0.18, 'sine', 0.06, panTo(b.p));
          }
          if (b.mira) {
            b.mira -= dt;
            go = null;
            sp = 0;
            low = 0.35;
            if (b.mira > 0.3 && xr.on === false && E.mode === 'ar') b.lock = null;
            laser(b);
            if (b.mira <= 0) {
              b.mira = 0;
              enemyShot(b, t, D, Math.random() < D.hit * 2.6);
              b.cool = rndR(t.pausa);
            }
          }
        } else {
          if (b.cool < 0 && !b.rest) {
            b.rest = t.tiros;
            b.next = 0;
            b.lock = P.p.clone();
          }
          if (b.rest) {
            sp *= 0.45;
            b.next -= dt;
            if (b.next <= 0) {
              b.next = t.tiros > 4 ? 0.09 : 0.12;
              enemyShot(b, t, D);
              if (!--b.rest) {
                b.cool = rndR(t.pausa);
                b.gt = 0;
                if (E.lugar && E.mode === 'sala' && b.tipo !== 'chefe' && Math.random() < 0.5)
                  b.esc = 1.4 + Math.random() * 1.4;
              }
            }
          }
        }
      }
    } else {
      const f = clear(eye(b), P.p) && !P.dead;
      if (f && !lost && b.see > 0) S.fu.efeito++;
      b.see = 0;
      b.mira = 0;
      b.rest = 0;
    }
    if (!d && (b.gt <= 0 || (go && Math.hypot(go.x - b.p.x, go.z - b.p.z) < 0.25))) {
      const chega = b.go && b.gt > 0;
      b.go = go = chega ? null : goal(b);
      b.gt = chega ? 0.6 + Math.random() * 1.4 : 3 + Math.random() * 2;
      if (!chega && Math.random() < 0.25) b.go = go = null;
    }
    // Aceleração suave: sem isso os inimigos patinam e mudam de direção num quadro só
    const x = go ? go.x - b.p.x : 0,
      z = go ? go.z - b.p.z : 0,
      l = Math.hypot(x, z),
      u = l > 0.15 ? Math.min(sp, l * 2.5) : 0,
      a = 1 - Math.exp(-dt * 5);
    b.v.x += ((l ? (x / l) * u : 0) - b.v.x) * a;
    b.v.z += ((l ? (z / l) * u : 0) - b.v.z) * a;
    const ox = b.p.x,
      oz = b.p.z;
    b.p.x += b.v.x * dt;
    b.p.z += b.v.z * dt;
    {
      const X = b.p.x - P.p.x,
        Z = b.p.z - P.p.z,
        m = Math.hypot(X, Z) || 0.01,
        nr = xr.on ? campo.perfil.perto : E.mode === 'ar' ? PERTO : 1.4;
      if (m < nr) {
        const q = Math.min(nr - m, dt * 2.4);
        b.p.x += (X / m) * q;
        b.p.z += (Z / m) * q;
      }
      for (const o of bots)
        if (o !== b && !o.dead) {
          const X = b.p.x - o.p.x,
            Z = b.p.z - o.p.z,
            D = Math.hypot(X, Z) || 0.01;
          if (D < 0.85) {
            b.p.x += (X / D || 1) * (0.85 - D) * 0.2;
            b.p.z += (Z / D) * (0.85 - D) * 0.2;
          }
        }
      // Na câmera, inimigo dentro da parede ou colado no jogador some na hora e volta em um lugar livre
      if (xr.on) {
        const perde = lost ? (b.cego = (b.cego || 0) + dt) : (b.cego = 0),
          mau = q => {
            const m = Math.hypot(q.x - P.p.x, q.z - P.p.z);
            return m < Math.min(campo.perfil.perto, 2.2) - 0.3 || m > campo.at(q.x, q.z, 0.15) + 0.45;
          };
        // A leitura oscila alguns centímetros: passou pouco do limite, ele recua andando em vez de sumir
        const X = b.p.x - P.p.x,
          Z = b.p.z - P.p.z,
          m = Math.hypot(X, Z) || 0.01,
          ex = Math.min(m - campo.at(b.p.x, b.p.z), m - Math.min(campo.perfil.perto, 2.2) + 0.2);
        if (ex > 0) {
          const q = Math.min(ex, dt * 1.6);
          b.p.x -= (X / m) * q;
          b.p.z -= (Z / m) * q;
          b.gt = Math.min(b.gt, 0.3);
        }
        if (mau(b.p)) {
          b.p.x = ox;
          b.p.z = oz;
          b.gt = Math.min(b.gt, 0.3);
        }
        const ruim = mau(b.p);
        b.fora = ruim || perde > 0.5;
        b.ruim = ruim && !lost ? (b.ruim || 0) + dt : 0;
        if (b.ruim > 0.6) {
          const w = entry(b);
          if (w) {
            b.p.set(w[0], 0, w[1]);
            b.v.set(0, 0, 0);
            b.go = null;
            b.gt = 0;
            b.see = 0;
            b.mira = 0;
            b.rest = 0;
            b.born = 0.5;
            b.ruim = 0;
            b.fora = false;
          } else aviso();
        }
      } else {
        b.fora = false;
        push(b.p, 0.27);
      }
    }
    b.g.visible = !b.fora;
    // Passos: dá para ouvir de que lado ele vem
    b.passo = (b.passo || 0) + Math.hypot(b.p.x - ox, b.p.z - oz);
    if (b.passo > (sp > 1.6 ? 0.95 : 0.72)) {
      b.passo = 0;
      if (!b.fora) toca('passo', {vol: 0.5, pan: panTo(b.p), dist: dist * 0.7, varia: 0.08});
    }
    if (go && u > 0.3 && Math.hypot(b.p.x - ox, b.p.z - oz) < u * dt * 0.25) b.gt -= dt * 5;
    if (!b.blind) {
      const y = Math.atan2(-(look.x - b.p.x), -(look.z - b.p.z));
      let q = (y - b.yaw) % (Math.PI * 2);
      if (q > Math.PI) q -= Math.PI * 2;
      if (q < -Math.PI) q += Math.PI * 2;
      b.yaw += clamp(q, -4 * dt, 4 * dt);
    }
    b.g.position.set(b.p.x, 0, b.p.z);
    b.g.rotation.y = b.yaw;
    b.g.step(dt, Math.hypot(b.v.x, b.v.z), {
      aim: Math.atan2(P.p.y - 1.42 * b.hk, Math.max(dist, 1)) * 0.8,
      low,
    });
    {
      const k = bots.indexOf(b);
      if ((E.frameN + k) % 4 === 0) {
        proj.set(b.p.x, 1.1, b.p.z).project(cam);
        let al = 1,
          cr = null;
        if (E.mode === 'ar') {
          al = luz.at((proj.x + 1) / 2, (1 - proj.y) / 2);
          cr = luz.c;
        } else if (E.lugar) {
          const c = E.lugar.light(b.p.x, b.p.z),
            l = Math.max(0.01, c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11);
          al = clamp(0.2 + Math.pow(l * E.lugar.h.exp, 0.7) * 1.6, 0.34, 1.7);
          cr = corB.setRGB(
            1 + (clamp(c[0] / l, 0.4, 1.9) - 1) * 0.7,
            1 + (clamp(c[1] / l, 0.4, 1.9) - 1) * 0.7,
            1 + (clamp(c[2] / l, 0.4, 1.9) - 1) * 0.7,
          );
        }
        b.lum = (b.lum ?? 0.6) + (al - (b.lum ?? 0.6)) * 0.25;
        b.g.light(b.lum, cr);
      }
    }
  }
  if (!E.car.on && xr.on && !campo.perfil.limite) aviso();
  const cabem = E.turma ? E.turma.limite() : xr.on ? campo.perfil.limite : 9;
  if (!E.car.on)
    for (const b of bots)
      if (b.off && b.tipo !== 'chefe') {
        b.wait = (b.wait ?? 0) - dt;
        if (b.wait <= 0 && vivos < cabem && wake(b)) vivos++;
      }
}
const rndR = ([a, b]) => a + Math.random() * (b - a),
  inf_fire = () => C.revidam;
export const lzM = new T.MeshBasicMaterial({
    color: 0xff2a1a,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
    toneMapped: false,
    ...ADD,
  }),
  lz = new T.Mesh(new T.CylinderGeometry(0.0035, 0.006, 1, 5, 1, true), lzM);
lz.visible = false;
scene.add(lz);
function laser(b) {
  const a = b.g.muzzle(V()),
    e = (b.lock || P.p).clone().add(V(0, -0.12, 0)),
    d = e.sub(a),
    l = d.length() - 0.5;
  if (l < 0.5) return;
  d.normalize();
  lz.position.copy(a).addScaledVector(d, l / 2);
  lz.quaternion.setFromUnitVectors(V(0, 1, 0), d);
  lz.scale.set(1, l, 1);
  lzM.opacity = b.mira < 0.35 ? (Math.floor(b.mira * 22) % 2 ? 0.95 : 0.25) : 0.55;
  E.lzT = 0.06;
}
export const ai = [...bots];
