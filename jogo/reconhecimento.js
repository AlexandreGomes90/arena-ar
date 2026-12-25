// Um contra um: acha o rival na imagem. A imagem nunca sai do aparelho
import * as T from 'three';
import {$, V, clamp} from './base.js?v=22';
import {E, liga} from './estado.js?v=22';
import {scene, cam} from './cena.js?v=22';
import {fp} from './carga.js?v=22';
import {tone} from './som.js?v=22';
import {net} from './rede.js?v=22';

// Orientação do aparelho para a câmera 3D
export const ori = {e: null, off: 0},
  Q1 = new T.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2),
  QE = new T.Euler(),
  QS = new T.Quaternion(),
  QT = new T.Quaternion(),
  ZZ = V(0, 0, 1),
  YY = V(0, 1, 0),
  raw = new T.Quaternion();
// Na mão, o celular sempre treme um pouco; parado na mesa, não. Isso vai para o outro jogador
const shake = [];
addEventListener('deviceorientation', e => {
  if (e.beta === null || e.beta === undefined) return;
  ori.e = e;
  const t = performance.now();
  shake.push([t, e.beta, e.gamma]);
  while (shake.length && t - shake[0][0] > 1800) shake.shift();
});
export function inHand() {
  if (shake.length < 8) return true;
  const g = k => {
    let a = 1e9,
      b = -1e9;
    for (const q of shake) {
      a = Math.min(a, q[k]);
      b = Math.max(b, q[k]);
    }
    return b - a;
  };
  return g(1) + g(2) > 0.35;
}
// Tudo viaja na presença: posição e uma fila de eventos que só sai da fila quando o outro confirma.
// Quem atira decide o acerto; quem leva o dano desconta a própria vida.
// Contorno desenhado sobre o corpo real
export function bodyRig() {
  const a = document.createElement('canvas'),
    b = document.createElement('canvas');
  a.width = a.height = 128;
  b.width = b.height = 256;
  const ga = a.getContext('2d'),
    gb = b.getContext('2d'),
    im = ga.createImageData(128, 128),
    t = new T.CanvasTexture(b);
  t.colorSpace = T.SRGBColorSpace;
  t.generateMipmaps = false;
  t.minFilter = T.LinearFilter;
  const o = new T.Group(),
    m = new T.Sprite(
      new T.SpriteMaterial({
        map: t,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      }),
    );
  m.renderOrder = -1;
  o.add(m);
  o.visible = false;
  scene.add(o);
  for (let i = 0; i < 16384; i++) {
    im.data[i * 4] = 255;
    im.data[i * 4 + 1] = 90;
    im.data[i * 4 + 2] = 60;
  }
  o.paint = (k, w, h) => {
    for (let i = 0; i < 16384; i++) im.data[i * 4 + 3] = clamp((k[i] - 90) * 3.4, 0, 255);
    ga.putImageData(im, 0, 0);
    const rx = clamp((3 * 256) / w, 1.5, 24),
      ry = clamp((3 * 256) / h, 1.5, 24);
    gb.globalCompositeOperation = 'source-over';
    gb.globalAlpha = 1;
    gb.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 12; i++) {
      const z = (i * Math.PI) / 6;
      gb.drawImage(a, Math.cos(z) * rx, Math.sin(z) * ry, 256, 256);
    }
    gb.globalCompositeOperation = 'destination-out';
    gb.drawImage(a, 0, 0, 256, 256);
    gb.globalCompositeOperation = 'source-over';
    gb.globalAlpha = 0.16;
    gb.drawImage(a, 0, 0, 256, 256);
    gb.globalAlpha = 1;
    t.needsUpdate = true;
  };
  return o;
}
export function stepFoe(b, dt) {
  const now = performance.now();
  b.st = '';
  if (now < (net.fake || 0) && now > (net.fn || 0)) {
    net.fn = now + 160 + Math.random() * 520;
    tone(1000, 220, 0.1, 'sawtooth', 0.07, Math.random() * 2 - 1);
  }
  const on = b.vis && b.held !== false && now - b.at < Math.max(900, olho.ms * 3.5) && !b.down && now > (b.smoke || 0);
  b.dead = on ? 0 : 1;
  b.g.visible = on;
}
export const olho = {
  w: null,
  ok: false,
  err: '',
  busy: 0,
  at: 0,
  n: 0,
  ms: 0,
  cv: document.createElement('canvas'),
  snap: null,
};
export function openEye() {
  // Falhou antes de abrir (rede caiu, por exemplo): começa de novo
  if (olho.w && olho.err && !olho.ok) {
    olho.w.terminate();
    olho.w = null;
    olho.err = '';
    olho.busy = 0;
  }
  if (olho.w) return;
  try {
    olho.w = new Worker('olho/olho.js?v=22');
    olho.w.onerror = e => {
      olho.err = String(e.message || 'falha ao carregar').slice(0, 80);
    };
    olho.w.onmessage = ({data: d}) => {
      if (d.ready) {
        olho.ok = true;
        return;
      }
      if (d.err && !olho.ok) {
        olho.err = d.err;
        return;
      }
      olho.busy = 0;
      olho.ms = olho.ms ? olho.ms * 0.8 + (d.ms || 0) * 0.2 : d.ms || 0;
      if (d.cobre) return liga.pessoas && liga.pessoas(d);
      olho.want = d.want || null;
      if (d.id === olho.n && olho.snap) found(d, olho.snap);
    };
  } catch (e) {
    olho.err = String(e.message || e).slice(0, 80);
  }
}
export function glance(t) {
  if (!olho.ok || (olho.busy && t - olho.at < 3000) || t - olho.at < 60) return;
  const v = $('video'),
    vw = v.videoWidth,
    vh = v.videoHeight;
  if (!vw) return;
  const k = Math.max(innerWidth / vw, innerHeight / vh),
    sw = innerWidth / k,
    sh = innerHeight / k,
    r = 640 / Math.max(sw, sh),
    w = Math.round(sw * r),
    h = Math.round(sh * r),
    c = olho.cv;
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
  const g = c.getContext('2d');
  g.drawImage(v, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, w, h);
  const px = g.getImageData(0, 0, w, h).data;
  {
    let a = 0,
      b = 0,
      c = 0,
      n = 0;
    for (let i = 0; i < px.length; i += 164) {
      a += px[i];
      b += px[i + 1];
      c += px[i + 2];
      n++;
    }
    fp.ambient(a / n / 255, b / n / 255, c / n / 255);
  }
  const pm = cam.projectionMatrix.clone();
  pm.elements[0] /= E.zoom;
  pm.elements[5] /= E.zoom;
  olho.at = t;
  olho.busy = 1;
  olho.snap = {p: cam.position.clone(), q: cam.quaternion.clone(), i: pm.clone().invert(), m: pm};
  const go = {px, w, h, id: ++olho.n, naMao: !!(E.foe && E.foe.held !== false && !E.foe.down && net.foe)},
    tr = [px.buffer],
    q = olho.want;
  if (q) {
    const cw = (q[2] - q[0]) * sw,
      ch = (q[3] - q[1]) * sh;
    if (cw > 8 && ch > 8) {
      const z = Math.min(1, 416 / Math.max(cw, ch)),
        W = Math.max(8, Math.round(cw * z)),
        H = Math.max(8, Math.round(ch * z)),
        e = olho.cw || (olho.cw = document.createElement('canvas'));
      if (e.width !== W || e.height !== H) {
        e.width = W;
        e.height = H;
      }
      const x = e.getContext('2d');
      x.drawImage(v, (vw - sw) / 2 + q[0] * sw, (vh - sh) / 2 + q[1] * sh, cw, ch, 0, 0, W, H);
      const p = x.getImageData(0, 0, W, H).data;
      go.hi = {px: p, w: W, h: H};
      go.rect = q;
      tr.push(p.buffer);
    }
  }
  olho.w.postMessage(go, tr);
}
// Contorno do corpo na imagem -> lugar no espaço. A distância sai do tamanho: altura de pessoa em pé ou largura do tronco, a que der mais perto
export function found(f, s) {
  if (!E.foe) return;
  E.foe.cand = !!(f.cand || f.box);
  if (f.err) olho.last = f.err;
  if (!f.box) {
    // Uma falha isolada não apaga o rival: clarão do tiro e tremida derrubam uma imagem ou outra
    if (performance.now() - E.foe.at > 450) E.foe.vis = false;
    return;
  }
  const [x0, y0, x1, y1] = f.box,
    c = f.crop,
    ex = s.m.elements[0],
    ey = s.m.elements[5],
    d = clamp(
      f.lie
        ? Math.min((1.45 * ex) / (2 * (x1 - x0)), (0.62 * ey) / (2 * (y1 - y0)))
        : Math.min((1.66 * ey) / (2 * (y1 - y0)), (0.6 * ex) / (2 * (x1 - x0))),
      0.6,
      12,
    ),
    at = (u, v) => {
      const q = V(2 * u - 1, 1 - 2 * v, 0.5).applyMatrix4(s.i);
      return q
        .multiplyScalar(d / -q.z)
        .applyQuaternion(s.q)
        .add(s.p);
    };
  Object.assign(E.foe, {
    lie: !!f.lie,
    body: f.body,
    spot: f.spot ? [f.spot[0], f.spot[1], (0.15 * ex) / (2 * d), (0.15 * ey) / (2 * d)] : null,
    d,
    box: f.box,
    crop: c,
    mask: f.mask,
    snap: s,
    vis: true,
    at: performance.now(),
    head: Math.min(0.34, 0.27 / ((2 * (y1 - y0) * d) / ey)),
  });
  E.foe.c.copy(at((x0 + x1) / 2, (y0 + y1) / 2));
  E.foe.p.set(E.foe.c.x, 0, E.foe.c.z);
  const g = E.foe.g;
  g.position.copy(at((c[0] + c[2]) / 2, (c[1] + c[3]) / 2));
  g.children[0].scale.set((2 * (c[2] - c[0]) * d) / ex, (2 * (c[3] - c[1]) * d) / ey, 1);
  g.paint(f.mask, (c[2] - c[0]) * innerWidth, (c[3] - c[1]) * innerHeight);
}
// O tiro acerta se cair sobre o corpo recortado, não sobre um retângulo
export function boxHit(o, d, b) {
  const s = b.snap,
    inHead = (u, v) => !!b.spot && Math.abs(u - b.spot[0]) < b.spot[2] && Math.abs(v - b.spot[1]) < b.spot[3];
  if (!s || !b.mask) return null;
  const q = d.clone().applyQuaternion(s.q.clone().invert());
  if (q.z > -0.05) return null;
  q.applyMatrix4(s.m);
  const u = (q.x + 1) / 2,
    v = (1 - q.y) / 2,
    c = b.crop,
    X = ((u - c[0]) / (c[2] - c[0])) * 128,
    Y = ((v - c[1]) / (c[3] - c[1])) * 128;
  if (b.lie && b.body) {
    const B = b.body,
      x = (u - B[0]) / (B[2] - B[0]),
      y = (v - B[1]) / (B[3] - B[1]);
    if (inHead(u, v) || (x > 0.1 && x < 0.9 && y > 0.2 && y < 0.88)) return [b.d, inHead(u, v)];
  }
  // Folga para os lados: a imagem reconhecida tem uma fração de segundo, e o rival anda. Equivale a uns 12 cm
  const folga = clamp(((0.12 * s.m.elements[0]) / (2 * b.d) / (c[2] - c[0])) * 128, 4, 16);
  for (const [i, j] of [
    [0, 0],
    [4, 0],
    [-4, 0],
    [0, 4],
    [0, -4],
    [folga, 0],
    [-folga, 0],
  ]) {
    const x = Math.floor(X + i),
      y = Math.floor(Y + j);
    if (x >= 0 && y >= 0 && x < 128 && y < 128 && b.mask[y * 128 + x] > 127)
      return [b.d, b.lie ? inHead(u, v) : v < b.box[1] + (b.box[3] - b.box[1]) * b.head];
  }
  return null;
}
