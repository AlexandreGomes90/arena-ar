// Modo câmera: lê a luz e o espaço em volta
import * as T from 'three';
import {createField} from '../campo.js?v=18';
import {$, V, clamp} from './base.js?v=18';
import {E, P, xr, liga} from './estado.js?v=18';
import {C} from './ajustes.js?v=18';
import {scene, L, B, lineM} from './cena.js?v=18';
import {fp} from './carga.js?v=18';
import {say} from './interface.js?v=18';

export const aviso = () => {
  if (E.time - (aviso.t ?? -9) < 6) return;
  aviso.t = E.time;
  say(
    campo.perfil.lido
      ? 'Sem espaço livre aqui. Vá para um canto ou para uma área aberta'
      : 'Sem espaço livre à vista. Aponte para o chão e para os objetos em volta',
    3,
  );
};
// Luz do lugar, lida da própria câmera: clareia ou escurece cada inimigo conforme o ponto da imagem em que ele está
export const luz = {
  w: 24,
  h: 12,
  g: new Float32Array(288).fill(0.6),
  m: 0.5,
  c: new T.Color(1, 1, 1),
  t: 0,
  cv: document.createElement('canvas'),
  read(src, now) {
    if (now - luz.t < 300) return;
    luz.t = now;
    try {
      const v = luz.cv;
      v.width = luz.w;
      v.height = luz.h;
      const x = v.getContext('2d', {willReadFrequently: true});
      x.drawImage(src, 0, 0, luz.w, luz.h);
      const p = x.getImageData(0, 0, luz.w, luz.h).data;
      let R = 0,
        G = 0,
        B = 0;
      for (let i = 0; i < 288; i++) {
        const a = p[i * 4] / 255,
          b = p[i * 4 + 1] / 255,
          c = p[i * 4 + 2] / 255;
        R += a;
        G += b;
        B += c;
        luz.g[i] = a * 0.3 + b * 0.59 + c * 0.11;
      }
      R /= 288;
      G /= 288;
      B /= 288;
      const l = Math.max(0.03, R * 0.3 + G * 0.59 + B * 0.11);
      luz.m = l;
      luz.c.setRGB(
        1 + (clamp(R / l, 0.6, 1.5) - 1) * 0.45,
        1 + (clamp(G / l, 0.6, 1.5) - 1) * 0.45,
        1 + (clamp(B / l, 0.6, 1.5) - 1) * 0.45,
      );
      fp.ambient(R, G, B);
    } catch (e) {}
  },
  at(u, v) {
    let s = 0,
      n = 0;
    const x = (clamp(u, 0, 0.999) * luz.w) | 0,
      y = (clamp(v, 0, 0.999) * luz.h) | 0;
    for (let j = -2; j <= 2; j++)
      for (let i = -1; i <= 1; i++) {
        const X = x + i,
          Y = y + j;
        if (X < 0 || Y < 0 || X >= luz.w || Y >= luz.h) continue;
        s += luz.g[Y * luz.w + X];
        n++;
      }
    const l = (s / n) * 0.65 + luz.m * 0.35;
    return clamp(0.16 + Math.pow(l, 1.1) * 2.6, 0.3, 1.6);
  },
};
export const campo = createField(),
  corB = new T.Color();
// Leitura automática: os pontos que o rastreio enxerga viram uma grade de obstáculos
export const CELL = 0.4,
  seenYaw = new Set(),
  cloud = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({color: 0xffc23d, size: 0.025}));
cloud.frustumCulled = false;
cloud.visible = false;
scene.add(cloud);
let anel = null;
export const ambienteTexto = () => {
  const q = campo.perfil,
    m = v => v.toFixed(1).replace('.', ',');
  return q.tipo === 'fechado'
    ? q.lido
      ? 'Aqui não cabe inimigo: vá para um canto ou para uma área aberta.'
      : 'Ainda não vi espaço livre: aponte para o chão e para os objetos em volta.'
    : `${{pequeno: 'Lugar pequeno', médio: 'Lugar médio', aberto: 'Área aberta'}[q.tipo]}: inimigos de ${m(q.perto)} a ${m(q.alcance)} m.`;
};
export function readEnv(force) {
  if (!xr.on || E.duel) return;
  const now = performance.now();
  if (!force && now - (xr.last || 0) < 900) return;
  xr.last = now;
  const pts = [...xr.pts.values()];
  cloud.visible = E.cal === 'ler';
  if (cloud.visible)
    cloud.geometry.setAttribute(
      'position',
      new T.BufferAttribute(new Float32Array(pts.flatMap(p => [p.x, p.y, p.z])), 3),
    );
  campo.update(pts, P.p.x, P.p.z);
  B.length = 0;
  E.WP = campo.places();
  Object.assign(L, {x0: -30, x1: 30, z0: -30, z1: 30});
  if (anel) {
    scene.remove(anel);
    anel.geometry.dispose();
    anel = null;
  }
  if (C.leitura && E.cal === null) {
    const q = [];
    for (let i = 0; i <= campo.N; i++) {
      const k = i % campo.N,
        a = ((k + 0.5) * Math.PI * 2) / campo.N;
      q.push(V(P.p.x + Math.sin(a) * campo.free[k], 0.03, P.p.z - Math.cos(a) * campo.free[k]));
    }
    anel = new T.Line(new T.BufferGeometry().setFromPoints(q), lineM);
    scene.add(anel);
  }
  if (E.cal === 'ler') {
    const v = Math.round((seenYaw.size / 12) * 100);
    $('calp').textContent =
      xr.st === 'LIMITED'
        ? luz.m < 0.13
          ? 'Está escuro demais para a câmera se localizar. Acenda uma luz ou chegue perto de uma parede iluminada.'
          : 'Procurando referências. Mova o celular devagar de um lado para o outro.'
        : luz.m < 0.13
          ? `Pouca luz: a leitura fica menos precisa. ${v}% da volta.`
          : v < 60
            ? `Gire devagar para ler o lugar todo. ${v}% da volta.`
            : 'Leitura boa. ' + ambienteTexto() + (campo.perfil.limite ? ' Pode começar.' : '');
  }
}
// Onde o tiro bate no lugar real: no chão, ou onde há três pontos lidos pela câmera junto da linha do tiro.
// Parede lisa, sem leitura, não devolve nada: melhor sem marca do que marca no ar
liga.superficie = (o, q) => {
  const perto = [];
  for (const p of xr.pts.values()) {
    if (p.y < 0.12) continue;
    const x = p.x - o.x,
      y = p.y - o.y,
      z = p.z - o.z,
      t = x * q.x + y * q.y + z * q.z;
    if (t > 0.5 && t < 8 && x * x + y * y + z * z - t * t < 0.05) perto.push(t);
  }
  perto.sort((a, b) => a - b);
  let t = Infinity;
  for (let i = 0; i + 2 < perto.length; i++)
    if (perto[i + 2] - perto[i] < 0.3) {
      t = perto[i + 1];
      break;
    }
  const chao = q.y < -0.02 ? o.y / -q.y : Infinity,
    noChao = chao <= t;
  t = Math.min(t, chao);
  if (t > 8) return null;
  const h = Math.hypot(q.x, q.z) || 1e-4;
  return {
    p: o.clone().addScaledVector(q, t),
    n: noChao ? V(0, 1, 0) : V(-q.x / h, 0, -q.z / h),
    k: clamp(luz.m * 1.3, 0.15, 1),
  };
};
liga.cabe = () => campo.perfil.limite > 0;
