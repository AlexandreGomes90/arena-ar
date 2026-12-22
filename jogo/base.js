// Atalhos que todo o jogo usa
import * as T from 'three';

export const $ = i => document.getElementById(i);
export const fmt = (v, u) => String(v).replace('.', ',') + u;
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const eye = b => V(b.p.x, 1.5 * (b.hk || 1), b.p.z),
  chest = b => V(b.p.x, 1.1, b.p.z);
export const rnd = k => V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(k);
export const LINK = location.href.split('#')[0];
