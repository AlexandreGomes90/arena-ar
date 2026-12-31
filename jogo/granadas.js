// Granadas, mina e isca
import * as T from 'three';
import {V, clamp, eye, rnd} from './base.js?v=24';
import {E, smokes, P, things, fx, bots, liga} from './estado.js?v=24';
import {TX} from './textos.js?v=24';
import {C, G, S, RAIO, GWAIT} from './ajustes.js?v=24';
import {scene, cam, mat, add, L, B} from './cena.js?v=24';
import {M, fp} from './carga.js?v=24';
import {tone, toca, panTo} from './som.js?v=24';
import {rayBox, clear, inSmoke, sees, push, RAD, FAR, firm, fly} from './colisao.js?v=24';
import {say} from './interface.js?v=24';
import {line, part, glowT, blast, stepParts, nevoaT} from './efeitos.js?v=24';
import {muzzle, kit, ghostM} from './modelos.js?v=24';
import {send, tell} from './rede.js?v=24';
import {hurtBot, hurtMe} from './dano.js?v=24';

export const inf = () => C.infinito && !E.car.on && !E.turma;
export function boom(q, dano, raio, src) {
  const p = q.clone();
  p.y = Math.max(p.y, 0.25);
  const longe = p.distanceTo(P.p);
  if (!toca('explosao', {vol: 1, pan: panTo(p), dist: longe, eco: 0.5})) {
    tone(1400, 40, 1.1, '', 0.65, panTo(p), true);
    tone(90, 28, 0.7, 'sine', 0.7, panTo(p));
  }
  // Explosão perto deixa um zumbido no ouvido, baixo e curto
  if (longe < 3 && !P.dead) tone(4100, 4000, 2.2, 'sine', 0.035 * (1 - longe / 4));
  blast(p, raio);
  const dm = c => {
    const l = c.distanceTo(p);
    return l < raio && clear(p, c) ? Math.round(dano * (1 - l / raio)) : 0;
  };
  // Qualquer explosão perto destrói a granada do inimigo no ar
  for (const o of things) if (o.k === 'gb' && o.p.distanceTo(p) < raio) o.boom = true;
  // distância horizontal: quem está em pé sobre o centro recebe o dano cheio
  for (const b of bots) hurtBot(b, dm(V(b.p.x, p.y, b.p.z)), src);
  if (!E.duel) hurtMe(dm(V(P.p.x, p.y, P.p.z)));
}
function flash(p) {
  tone(5000, 300, 0.35, '', 0.4, panTo(p), true);
  tone(3200, 3000, 0.7, 'sine', 0.05);
  part(p, V(), 0xffffff, 2.6, 0.16, {sprite: 1, add: 1, map: glowT, g: 0});
  part(p, V(), 0xffffff, 1.2, 0.4, {sprite: 1, add: 1, map: glowT, g: 0});
  const force = (e, f) => {
    const d = p.clone().sub(e),
      l = d.length();
    if (l > C.flRaio || !sees(e, p)) return 0;
    return (
      (1 - (0.6 * l) / C.flRaio) * (0.25 + 0.75 * clamp((f.dot(d.divideScalar(l || 1)) + 0.35) / 1.1, 0, 1))
    );
  };
  for (const b of bots)
    if (!b.dead) {
      const k = force(eye(b), V(-Math.sin(b.yaw), 0, -Math.cos(b.yaw)));
      if (k) {
        b.blind = Math.max(b.blind, k * C.flDur);
        b.see = 0;
        S.fl.efeito++;
      }
    }
  const k = force(P.p, cam.getWorldDirection(V()));
  if (k && !P.dead) {
    const n = k * C.flDur;
    if (n > P.blind) {
      P.blindMax = Math.max(n, P.blind);
      P.blind = n;
      P.blindK = Math.max(k, P.blindK || 0);
    }
  }
}
// A fumaça recebe a luz do lugar: sem isso, ela brilhava no escuro
const luzF = new T.Color();
function pinta(s) {
  if (E.mode === 'sala' && E.lugar && !E.duel) {
    const [r, g, b] = E.lugar.light(s.p.x, s.p.z),
      f = v => clamp(0.1 + (v / (0.35 + v)) * 0.8, 0.1, 0.85);
    luzF.setRGB(f(r), f(g), f(b));
  } else if (E.mode === 'ar' && liga.luzCamera) {
    const l = liga.luzCamera();
    luzF.copy(l.c).multiplyScalar(clamp(0.12 + l.m * 1.1, 0.15, 0.85));
  }
  else luzF.setScalar(0.75);
  for (const c of s.g.children) c.material.color.copy(luzF).multiplyScalar(c.tom);
}
export function smoke(q) {
  tone(2600, 500, 1.4, '', 0.16, panTo(q), true);
  const p = V(q.x, Math.max(q.y, C.fuRaio * 0.62), q.z),
    g = new T.Group();
  g.position.copy(p);
  for (let i = 0; i < 30; i++) {
    const m = new T.Sprite(
      new T.SpriteMaterial({
        map: nevoaT[i % 3],
        transparent: true,
        depthWrite: false,
        rotation: Math.random() - 0.5,
      }),
    );
    const y = 1 - (2 * (i + 0.5)) / 30,
      a = i * 2.4,
      r = Math.sqrt(1 - y * y),
      k = 0.35 + (0.38 * ((i * 7) % 10)) / 10;
    m.position.set(Math.cos(a) * r * k, y * k * 0.8, Math.sin(a) * r * k);
    m.scale.setScalar(1 + ((i * 3) % 7) * 0.05);
    m.tom = 0.62 + (y * 0.5 + 0.5) * 0.38 + (Math.random() - 0.5) * 0.12; // mais clara em cima
    g.add(m);
  }
  scene.add(g);
  const n = {p, g, t: C.fuDur, max: C.fuDur, R: C.fuRaio, r: 0.1};
  pinta(n);
  smokes.push(n);
  return n;
}
const arc = new T.Line(
  new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(240 * 3), 3)),
  new T.LineBasicMaterial({color: 0xffc23d}),
);
arc.frustumCulled = false;
arc.visible = false;
scene.add(arc);
const dots = new T.InstancedMesh(
  new T.SphereGeometry(0.034, 8, 6),
  new T.MeshBasicMaterial({color: 0xffc23d, depthTest: false, transparent: true}),
  40,
);
dots.frustumCulled = false;
dots.visible = false;
scene.add(dots);
const spot = new T.Mesh(
  new T.RingGeometry(0.93, 1, 48),
  new T.MeshBasicMaterial({color: 0xffc23d, transparent: true, opacity: 0.85, side: 2, depthTest: false}),
);
spot.rotation.x = -Math.PI / 2;
spot.visible = false;
scene.add(spot);
const pin = new T.Mesh(
  new T.CircleGeometry(0.13, 28),
  new T.MeshBasicMaterial({color: 0xff5a3c, depthTest: false, transparent: true, side: 2}),
);
pin.rotation.x = -Math.PI / 2;
pin.visible = false;
scene.add(pin);
export const mira = [dots, spot, pin]; // onde a granada vai cair
export function target() {
  const d = cam.getWorldDirection(V()),
    o = P.p,
    h = Math.hypot(d.x, d.z) || 1e-4,
    A = E.mode === 'ar' ? FAR : L;
  let t = d.y < -0.01 ? o.y / -d.y : 1e3;
  t = B.reduce((m, b) => (firm(b) ? Math.min(m, rayBox(o, d, b, 40)) : m), t);
  for (const [k, a, b] of [
    ['x', A.x0, A.x1],
    ['z', A.z0, A.z1],
  ])
    if (Math.abs(d[k]) > 1e-4) t = Math.min(t, ((d[k] > 0 ? b - 0.1 : a + 0.1) - o[k]) / d[k]);
  const far = t * h,
    q = clamp(far + E.extra, 0.8, C.alcance),
    p = V(o.x + (d.x / h) * q, q === far ? clamp(o.y + d.y * t, RAD, 1.5) : RAD, o.z + (d.z / h) * q);
  p.x = clamp(p.x, A.x0 + 0.1, A.x1 - 0.1);
  p.z = clamp(p.z, A.z0 + 0.1, A.z1 - 0.1);
  return p;
}
export function launch() {
  const p = P.p.clone().addScaledVector(cam.getWorldDirection(V()), 0.25);
  p.y -= 0.1;
  const v = target().sub(p),
    t = 0.4 + 0.06 * Math.hypot(v.x, v.z);
  v.set(v.x / t, v.y / t + 4.9 * t, v.z / t);
  return {p, v};
}
function minePoint() {
  const d = cam.getWorldDirection(V()),
    f = V(d.x, 0, d.z).normalize(),
    t = d.y < -0.05 ? clamp((P.p.y / -d.y) * Math.hypot(d.x, d.z), 0.6, 5) : 5;
  const p = P.p.clone().addScaledVector(f, t);
  p.y = 0;
  push(p, 0.2, 1);
  p.y = 0.03;
  return p;
}
const EN = new T.Matrix4();
export const ground = () => {
  const d = cam.getWorldDirection(V());
  if (d.y > -0.09) return null;
  const t = P.p.y / -d.y;
  const p = P.p.clone().addScaledVector(d, t);
  p.y = 0;
  return Math.hypot(p.x, p.z) > 8 ? null : p;
};
export function preview() {
  pin.visible = false;
  if (E.cal === 'ler' || E.cal === 'par') {
    spot.visible = dots.visible = false;
    return;
  }
  if (E.cal !== null) {
    const p = ground();
    dots.visible = false;
    spot.visible = !!p;
    if (p) {
      spot.position.set(p.x, 0.02, p.z);
      spot.scale.setScalar(0.16);
    }
    return;
  }
  const on = !!E.aim;
  spot.visible = on;
  dots.visible = on && E.aim !== 'mi';
  if (!on) return;
  let end;
  if (E.aim === 'mi') end = minePoint();
  else {
    const {p, v} = launch();
    let n = 0,
      max = E.aim === 'ex' ? C.exPavio : 1.6;
    for (let t = 0, i = 0; t < max; t += 1 / 120, i++) {
      fly(p, v, 1 / 120);
      if (i % 5 === 2 && t > 0.1 && n < 40) {
        EN.makeTranslation(p.x, p.y, p.z);
        dots.setMatrixAt(n++, EN);
      }
    }
    dots.count = n;
    dots.instanceMatrix.needsUpdate = true;
    end = p;
  }
  spot.position.set(end.x, Math.max(0.02, end.y - 0.04), end.z);
  spot.scale.setScalar(C[RAIO[E.aim]]);
  pin.visible = true;
  pin.position.copy(spot.position);
}
function toss(k) {
  if (P.dead || P.gcool > 0) return;
  const now = performance.now(),
    see =
      E.foe &&
      E.foe.at &&
      now - E.foe.at < 1000 &&
      !E.foe.down &&
      E.foe.held !== false &&
      now > (E.foe.smoke || 0);
  if (k === 'fu') {
    send({t: 'u'});
    say('Fumaça: o rival não consegue mirar em você', 2);
    tone(2600, 500, 1.2, '', 0.14, 0, true);
  } else if (k === 'de') {
    send({t: 'k'});
    say('Isca: o rival ouve tiros falsos', 2);
    tone(500, 900, 0.15, 'triangle', 0.08);
  } else {
    if (k === 'fl' && !see) {
      say('Aponte para o rival e lance');
      return;
    }
    const p = P.p.clone().addScaledVector(cam.getWorldDirection(V()), 0.3);
    p.y -= 0.12;
    const v = (see ? E.foe.c.clone() : target()).sub(p),
      t = 0.28 + 0.06 * v.length();
    v.set(v.x / t, v.y / t + 4.9 * t, v.z / t);
    const g = nadeBody(k);
    scene.add(g);
    things.push({k, p, v, g, t: 0, duo: 1});
    if (k === 'ex') send({t: 'g'});
    tone(260, 520, 0.13, 'sine', 0.12);
  }
  S[k].uso++;
  P.gcool = P.gmax = GWAIT[k];
  P.safe = 0;
  fp.toss();
}
function land(o) {
  if (o.k === 'ex') return boom(o.p, C.exDano, C.exRaio, 'ex');
  tone(5000, 300, 0.35, '', 0.3, 0, true);
  part(o.p, V(), 0xffffff, 3, 0.16, {sprite: 1, add: 1, map: glowT, g: 0});
  part(o.p, V(), 0xffffff, 1.4, 0.4, {sprite: 1, add: 1, map: glowT, g: 0});
  for (let i = 0; i < 14; i++) part(o.p, rnd(6), 0xffffff, 0.05, 0.3, {sprite: 1, add: 1, map: glowT});
  if (E.foe && !E.foe.down && performance.now() - E.foe.at < 1500) {
    send({t: 'f'});
    S.fl.efeito++;
  }
}
export const lob = k => {
  if (E.duel) return toss(k);
  if (use(k)) {
    P.gmax = P.gcool;
    fp.toss();
  }
};
function mineBody() {
  const g = new T.Group();
  add(
    new T.CylinderGeometry(0.12, 0.17, 0.05, 8),
    mat(0x3b4046, {metalness: 0.6, roughness: 0.4}),
    0,
    0,
    0,
    true,
    g,
  );
  add(
    new T.CylinderGeometry(0.075, 0.09, 0.03, 24),
    mat(0xff8a1f, {metalness: 0.3, roughness: 0.4}),
    0,
    0.03,
    0,
    true,
    g,
  );
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.4,
      l = add(
        new T.BoxGeometry(0.09, 0.02, 0.035),
        mat(0x22262a, {metalness: 0.6, roughness: 0.4}),
        Math.cos(a) * 0.18,
        -0.015,
        Math.sin(a) * 0.18,
        true,
        g,
      );
    l.rotation.y = -a;
  }
  g.led = add(
    new T.SphereGeometry(0.035, 12, 8),
    new T.MeshBasicMaterial({color: 0x888888}),
    0,
    0.06,
    0,
    false,
    g,
  );
  return g;
}
export function nadeBody(k) {
  const c = G.find(g => g[0] === k)[3],
    g = M.Grenade.clone();
  g.scale.setScalar(0.42);
  g.traverse(o => {
    if (o.isMesh) {
      const f = m => {
        const e = m.clone(),
          h = m.color.getHSL({});
        if (h.s > 0.35) {
          e.color.set(c);
          e.emissive.set(c);
          e.emissiveIntensity = 0.7;
        }
        return e;
      };
      o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material);
    }
  });
  return g;
}
export function use(k) {
  if (P.dead || P.gcool > 0) return false;
  if (!inf() && !P.stock[k]) {
    say(TX.acabou);
    return false;
  }
  if (k === 'mi') {
    const p = minePoint();
    if (!E.duel && bots.some(b => !b.dead && Math.hypot(b.p.x - p.x, b.p.z - p.z) < 1.5)) {
      say(TX.pertoDemais);
      return false;
    }
    const g = mineBody();
    g.position.copy(p);
    scene.add(g);
    {
      const n = {k, p, g, t: 0};
      things.push(n);
      tell(n);
    }
    tone(400, 200, 0.12, 'square', 0.07);
  } else {
    const {p, v} = launch(),
      g = nadeBody(k);
    scene.add(g);
    {
      const n = {k, p, v, g, t: 0};
      things.push(n);
      tell(n);
    }
    tone(260, 520, 0.13, 'sine', 0.12);
  }
  S[k].uso++;
  P.stock[k]--;
  P.gcool = 0.6;
  return true;
}
function startDecoy(o) {
  o.on = C.deDur;
  o.next = 0.1;
  scene.remove(o.g);
  const g = (o.g = kit({ghost: ghostM}));
  g.arm('AR_3');
  g.rotation.y = P.yaw;
  scene.add(g);
  o.p.y = 0;
  push(o.p, 0.3, 1);
  o.g.position.copy(o.p);
}
export function stepThings(dt) {
  stepParts(dt);
  muzzle.material.opacity = Math.max(0, muzzle.material.opacity - dt * 14);
  for (let i = things.length - 1; i >= 0; i--) {
    const o = things[i];
    o.t += dt;
    let end = false;
    if (o.k === 'mi') {
      const live = o.t >= C.miArma;
      o.g.led.material.color.set(live ? (o.t % 1 < 0.5 ? 0xff5a3c : 0x7a2a1c) : 0x9a9a9a);
      if (live && !o.live) {
        o.live = 1;
        tone(700, 1000, 0.1, 'sine', 0.08);
      }
      if (
        o.pop ||
        o.boom ||
        (live &&
          (o.rem
            ? !P.dead && Math.hypot(P.p.x - o.p.x, P.p.z - o.p.z) < C.miRaio
            : bots.some(b => !b.dead && Math.hypot(b.p.x - o.p.x, b.p.z - o.p.z) < C.miRaio)))
      ) {
        end = true;
        if (!o.pop) popped(o);
        // quem dispara o gatilho recebe o dano cheio
        const near =
          o.rem || o.pop
            ? []
            : bots.filter(b => !b.dead && Math.hypot(b.p.x - o.p.x, b.p.z - o.p.z) < C.miRaio);
        boom(o.p, 0, Math.max(C.miRaio, 1), 'mi');
        near.forEach(b => hurtBot(b, C.miDano, 'mi'));
        if (!(o.rem && o.pop) && Math.hypot(P.p.x - o.p.x, P.p.z - o.p.z) < C.miRaio) hurtMe(C.miDano);
      }
    } else if (o.k === 'gb') end = liga.voa(o, dt);
    else if (o.on !== undefined) {
      o.on -= dt;
      o.next -= dt;
      o.g.rotation.y = Math.sin(o.t * 1.3) * 0.8;
      if (o.g.step) o.g.step(dt, 0);
      if (o.next <= 0) {
        o.next = 0.45 + Math.random() * 0.5;
        tone(1100, 240, 0.11, 'sawtooth', 0.07, panTo(o.p));
        const a = V(o.p.x, 1.36, o.p.z),
          r = o.g.rotation.y;
        line(a, a.clone().add(V(-Math.sin(r) * 1.6, 0, -Math.cos(r) * 1.6)), 0x57e0c8);
      }
      if (o.rem) o.g.visible = !inSmoke(P.p, V(o.p.x, 1.1, o.p.z));
      end = o.on <= 0;
    } else if (o.duo) {
      const hit = fly(o.p, o.v, dt);
      o.g.position.copy(o.p);
      o.g.rotation.x += dt * 9;
      if (hit || o.t > 2 || (E.foe && !E.foe.dead && o.p.distanceTo(E.foe.c) < 0.45)) {
        end = true;
        land(o);
      }
    } else if (o.rem) {
      fly(o.p, o.v, dt);
      if (o.pop) {
        o.p.copy(o.pop);
        end = true;
        if (o.k === 'ex') boom(o.p, 0, C.exRaio, 'ex');
        else if (o.k === 'fu') smoke(o.p);
        else if (o.k === 'fl') flash(o.p);
        else {
          end = false;
          startDecoy(o);
        }
      } else if (o.t > 7) end = true;
      if (o.on === undefined) {
        o.g.position.copy(o.p);
        o.g.rotation.x += o.v.length() * dt * 3;
      }
    } else {
      const hit = fly(o.p, o.v, dt);
      if (
        o.impact &&
        (hit ||
          bots.some(b => !b.dead && Math.hypot(b.p.x - o.p.x, b.p.z - o.p.z) < 0.35 && o.p.y < 1.85) ||
          things.some(m => m.k === 'gb' && m.p.distanceTo(o.p) < 0.55))
      ) {
        popped(o);
        boom(o.p, C.exDano, C.exRaio, 'ex');
        end = true;
      }
      o.g.position.copy(o.p);
      o.g.rotation.x += o.v.length() * dt * 3;
      if (end);
      else if (o.k === 'ex' && o.t >= C.exPavio) {
        popped(o);
        boom(o.p, C.exDano, C.exRaio, 'ex');
        end = true;
      } else if (o.k === 'fu' && o.t >= 1.6) {
        popped(o);
        smoke(o.p);
        end = true;
      } else if (o.k === 'fl' && o.t >= 1.6) {
        popped(o);
        flash(o.p);
        end = true;
      } else if (o.k === 'de' && o.t >= 1.6) {
        popped(o);
        startDecoy(o);
      }
    }
    if (end) {
      scene.remove(o.g);
      things.splice(i, 1);
    }
  }
  for (let i = smokes.length - 1; i >= 0; i--) {
    const s = smokes[i];
    s.t -= dt;
    if (s.on) {
      const v = E.foe.vis && performance.now() - E.foe.at < 900;
      s.g.visible = v;
      if (v) {
        s.g.position.copy(E.foe.c);
        s.p.copy(E.foe.c);
      }
    }
    const a = clamp((s.max - s.t) / 0.7, 0, 1),
      f = clamp(s.t / 1.2, 0, 1);
    s.r = s.R * a * (f > 0.4 ? 1 : f / 0.4);
    s.g.scale.setScalar(s.R * (0.15 + 0.85 * a));
    if (E.mode === 'ar') pinta(s); // a luz da câmera muda durante a partida
    s.g.children.forEach((c, j) => {
      c.material.opacity = 0.95 * f;
      c.material.rotation += Math.cos(s.t * 0.5 + j) * 0.18 * dt; // balança, sem virar: a luz continua em cima
    });
    if (s.t <= 0) {
      scene.remove(s.g);
      s.g.children.forEach(c => c.material.dispose());
      smokes.splice(i, 1);
    }
  }
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i];
    f.t -= dt;
    const k = 1 - f.t / f.max;
    f.o.material.opacity = f.v ? 0.9 : (1 - k) * 0.8;
    if (f.v) f.o.position.addScaledVector(f.v, dt);
    if (f.grow) f.o.scale.setScalar(f.grow * (f.ease ? 1 : 0.3 + 0.7 * Math.sqrt(clamp(k, 0, 1))));
    if (f.t <= 0) {
      scene.remove(f.o);
      f.o.geometry.dispose();
      f.o.material.dispose();
      fx.splice(i, 1);
    }
  }
}
const popped = () => {};
