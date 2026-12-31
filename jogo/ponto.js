// O ponto que o jogador protege: fica no chão, perto dele, e os inimigos tentam destruir. Ninguém precisa andar até ele
import * as T from 'three';
import {V, clamp} from './base.js?v=24';
import {E, P, xr, liga} from './estado.js?v=24';
import {TX} from './textos.js?v=24';
import {scene, B, L} from './cena.js?v=24';
import {tone, toca, panTo} from './som.js?v=24';
import {clear} from './colisao.js?v=24';
import {say} from './interface.js?v=24';
import {spark, smokeT, part} from './efeitos.js?v=24';
import {campo} from './ambiente.js?v=24';
import './itens.js?v=24'; // antes: os dois acompanham a mudança de escala

const ALTO = 0.62, // onde os inimigos miram
  VERDE = new T.Color(0x57e0c8),
  VERMELHO = new T.Color(0xff4a2e);
export const ponto = {on: false, p: V(), hp: 0, max: 100, g: null};
export const alvoPonto = () => V(ponto.p.x, ALTO, ponto.p.z);
export function antena() {
  const g = new T.Group(),
    aco = new T.MeshStandardMaterial({color: 0x39444a, metalness: 0.5, roughness: 0.5}),
    luz = new T.MeshBasicMaterial({color: VERDE, toneMapped: false}),
    anel = new T.MeshBasicMaterial({color: VERDE, transparent: true, opacity: 0.55, depthWrite: false, side: 2}),
    m = (geo, mat, y) => {
      const o = new T.Mesh(geo, mat);
      o.position.y = y;
      g.add(o);
      return o;
    };
  m(new T.CylinderGeometry(0.17, 0.23, 0.14, 8), aco, 0.07).castShadow = true;
  m(new T.CylinderGeometry(0.035, 0.055, 0.5, 8), aco, 0.39).castShadow = true;
  g.nucleo = m(new T.OctahedronGeometry(0.12), luz, 0.76);
  for (let i = 0; i < 3; i++) {
    const p = m(new T.BoxGeometry(0.03, 0.3, 0.07), aco, 0.72),
      a = (i * Math.PI * 2) / 3;
    p.position.x = Math.sin(a) * 0.17;
    p.position.z = Math.cos(a) * 0.17;
    p.rotation.y = a + Math.PI / 2;
  }
  const r = m(new T.RingGeometry(0.42, 0.47, 40), anel, 0.02);
  r.rotation.x = -Math.PI / 2;
  g.luz = luz;
  g.anel = anel;
  return g;
}
// Na câmera: espaço lido, chão, longe de beira, fora de mesa e móvel, e à vista. Dentro do tampo, a mesa segurava os tiros e a missão se ganhava sozinha
const serve = (x, z, d, folga) =>
  campo.at(x, z, 0.25) >= d + folga && campo.pisa(x, z) && !campo.cai(x, z) && !campo.ocupado(x, z) && clear(P.p, V(x, ALTO, z));
// Chão livre e à vista, a 2 m, um pouco ao lado da frente, para não tapar os inimigos. Lugar apertado: mais perto
function lugar() {
  for (const d of [2, 1.7, 1.4, 1.15, 0.95])
    for (const lado of [0.5, -0.5, 0.8, -0.8, 0.25, -0.25, 0, 1.2, -1.2, 1.8, -1.8, 2.5, -2.5, 3.1]) {
      const a = P.yaw + lado,
        x = P.p.x - Math.sin(a) * d,
        z = P.p.z - Math.cos(a) * d;
      if (xr.on) {
        if (!serve(x, z, d, d > 1 ? 0.3 : 0.15)) continue;
      } else {
        if (x < L.x0 + 0.5 || x > L.x1 - 0.5 || z < L.z0 + 0.5 || z > L.z1 - 0.5) continue;
        if (B.some(b => b[1] < 1.2 && x > b[0] - 0.35 && x < b[3] + 0.35 && z > b[2] - 0.35 && z < b[5] + 0.35)) continue;
        if (!clear(P.p, V(x, ALTO, z))) continue;
      }
      return V(x, 0, z);
    }
  // Lugar apertado: onde um inimigo caberia, a antena também cabe
  if (xr.on)
    for (const [x, z] of [...E.WP].sort((a, b) => Math.hypot(a[0] - P.p.x, a[1] - P.p.z) - Math.hypot(b[0] - P.p.x, b[1] - P.p.z))) {
      const d = Math.hypot(x - P.p.x, z - P.p.z);
      if (d > 2.6) break;
      if (d > 0.9 && serve(x, z, d, 0)) return V(x, 0, z);
    }
  return null;
}
export function poePonto(max = 100) {
  const p = lugar();
  if (!p) return false;
  tiraPonto();
  ponto.g = antena();
  ponto.p.copy(p);
  ponto.g.position.copy(p);
  scene.add(ponto.g);
  Object.assign(ponto, {on: true, hp: max, max, t: 0, avisou: 0});
  tone(330, 660, 0.4, 'sine', 0.12, panTo(p));
  return true;
}
export function tiraPonto() {
  ponto.hp = ponto.max;
  if (!ponto.g) return;
  scene.remove(ponto.g);
  ponto.g.traverse(o => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    o.material.dispose();
  });
  Object.assign(ponto, {on: false, g: null});
}
export function ferePonto(d) {
  if (!ponto.on || ponto.hp <= 0) return;
  ponto.hp = Math.max(0, ponto.hp - d);
  ponto.t = 0.25;
  spark(alvoPonto(), 3, 0x9ff5e4);
  if (Math.random() < 0.5) toca('parede', {vol: 0.35, pan: panTo(ponto.p), dist: 2});
  const f = ponto.hp / ponto.max,
    k = f < 0.25 ? 2 : f < 0.5 ? 1 : 0;
  if (k > ponto.avisou) {
    ponto.avisou = k;
    say(k > 1 ? TX.pontoQuase : TX.pontoMetade, 1.8);
    tone(520, 260, 0.35, 'square', 0.08, panTo(ponto.p));
  }
}
export function stepPonto(dt) {
  if (!ponto.on) return;
  // A leitura mostrou que ali não é chão, ou que há um móvel: muda de lugar com a vida que tinha
  if (xr.on && xr.st !== 'LIMITED') {
    ponto.ruim = campo.cai(ponto.p.x, ponto.p.z) || campo.ocupado(ponto.p.x, ponto.p.z) ? (ponto.ruim || 0) + dt : 0;
    if (ponto.ruim > 1) {
      const p = lugar();
      if (p) {
        ponto.p.copy(p);
        ponto.g.position.copy(p);
        ponto.ruim = 0;
      }
    }
  }
  ponto.t = Math.max(0, ponto.t - dt);
  const f = clamp(ponto.hp / ponto.max, 0, 1);
  ponto.g.luz.color.copy(VERMELHO).lerp(VERDE, f);
  if (ponto.t > 0) ponto.g.luz.color.multiplyScalar(1.8);
  ponto.g.anel.color.copy(ponto.g.luz.color);
  ponto.g.nucleo.rotation.y += dt * (1 + 5 * (1 - f));
  ponto.g.nucleo.position.y = 0.76 + Math.sin(E.time * 2.2) * 0.02;
  if (f < 0.5 && Math.random() < dt * 3)
    part(V(ponto.p.x, 0.7, ponto.p.z), V(0, 0.35, 0), 0xffffff, 0.3, 0.9, {sprite: 1, map: smokeT[0], g: -0.1, grow: 0.8, op: 0.35});
}
// A escala do lugar mudou: o ponto acompanha, como os itens
const antes = liga.reescala;
liga.reescala = m => {
  if (antes) antes(m);
  if (ponto.on) ponto.g.position.copy(ponto.p.multiplyScalar(m));
};
