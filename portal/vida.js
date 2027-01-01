// Vida no lugar: poeira que flutua na luz, no galpão e na garagem. Na rua, a chuva já faz este papel
import * as T from 'three';
import {$} from '../jogo/base.js?v=24';
import {liga} from '../jogo/estado.js?v=24';

const fino = matchMedia('(pointer:fine)').matches,
  N = fino ? 110 : 60,
  LADO = 9,
  ALTO = 3.4;
const grao = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d'),
    r = g.createRadialGradient(16, 16, 0, 16, 16, 15);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.4, 'rgba(255,255,255,.45)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 32, 32);
  return new T.CanvasTexture(c);
};
let mapa = null;
liga.vida = lugar => {
  const forca = {galpao: 1, garagem: 0.55}[lugar.nome];
  if (!forca || lugar.poeira) return;
  const pos = new Float32Array(N * 3),
    cor = new Float32Array(N * 3),
    q = [],
    geo = new T.BufferGeometry(),
    c = [0, 0, 0],
    clareia = i => {
      // Só aparece bem onde bate luz
      lugar.light(pos[i * 3], pos[i * 3 + 2], c);
      const k = Math.min(1, (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) * lugar.h.exp * 0.9) * forca;
      cor[i * 3] = k;
      cor[i * 3 + 1] = k * 0.93;
      cor[i * 3 + 2] = k * 0.8;
    };
  for (let i = 0; i < N; i++) {
    pos.set([(Math.random() - 0.5) * LADO, Math.random() * ALTO, (Math.random() - 0.5) * LADO], i * 3);
    q.push([Math.random() * 6.28, 0.04 + Math.random() * 0.08, 0.3 + Math.random() * 0.7]);
  }
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.BufferAttribute(cor, 3));
  const o = new T.Points(geo, new T.PointsMaterial({map: (mapa ??= grao()), size: 0.022, vertexColors: true, transparent: true, opacity: 0.75, depthWrite: false, blending: T.AdditiveBlending, fog: false}));
  o.frustumCulled = false;
  o.renderOrder = 4;
  lugar.g.add(o);
  lugar.poeira = o;
  const antes = lugar.step;
  let t = 0;
  lugar.step = (dt, p) => {
    antes(dt, p);
    t += dt;
    for (let i = 0; i < N; i++) {
      const [f, v, a] = q[i],
        k = i * 3;
      pos[k] += Math.sin(t * a + f) * v * dt;
      pos[k + 1] += (Math.sin(t * 0.4 * a + f * 2) * 0.06 - 0.012) * dt;
      pos[k + 2] += Math.cos(t * a * 0.8 + f) * v * dt;
      // Acompanha a pessoa: o que fica para trás entra pelo outro lado
      for (const [j, c0] of [[0, p.x], [2, p.z]]) {
        const d = pos[k + j] - c0;
        if (Math.abs(d) > LADO / 2) pos[k + j] = c0 + ((((d + LADO / 2) % LADO) + LADO) % LADO) - LADO / 2;
      }
      if (pos[k + 1] < 0.05) pos[k + 1] = ALTO;
      if (pos[k + 1] > ALTO) pos[k + 1] = 0.1;
      if ((i + (t * 60 | 0)) % 20 === 0) clareia(i);
    }
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
  };
  for (let i = 0; i < N; i++) clareia(i);
};

// Aviso de quem caiu: curto, no canto, no lugar da frase no meio da tela
liga.canto = t => {
  const e = document.createElement('div');
  e.textContent = t;
  $('abates').append(e);
  while ($('abates').children.length > 3) $('abates').firstChild.remove();
  setTimeout(() => e.remove(), 2400);
  return true;
};
