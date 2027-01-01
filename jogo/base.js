// Atalhos que todo o jogo usa
import * as T from 'three';

export const $ = i => document.getElementById(i);
export const fmt = (v, u) => String(v).replace('.', ',') + u;
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// desce: no portal, quanto os olhos dele baixam ao agachar
export const eye = b => V(b.p.x, 1.5 * (b.hk || 1) - (b.desce || 0), b.p.z),
  chest = b => V(b.p.x, 1.1, b.p.z);
export const rnd = k => V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(k);
// Camadas de desenho do brilho (portal/imagem.js): o que emite luz, e as paredes e os corpos que podem tapar essa luz
export const BRILHA = 1,
  TAPA = 2,
  CORPO = 3;
export const LINK = location.href.split('#')[0];
