// Pessoas de verdade na frente dos inimigos: o corpo delas, recortado da câmera, cobre o inimigo que está mais longe.
// O recorte acontece dentro do aparelho, e a imagem é descartada em seguida
import * as T from 'three';
import {$, V, clamp} from './base.js?v=23';
import {E, bots, xr, liga} from './estado.js?v=23';
import {scene, cam} from './cena.js?v=23';
import {olho, openEye} from './reconhecimento.js?v=23';
import {ritmo} from './camera.js?v=23';
import {campo} from './ambiente.js?v=23';

const LADO = 128,
  VALE = 1100; // por quanto tempo um recorte vale, em ms
// Cada pessoa é um cartão invisível no mundo, na distância dela: só grava profundidade
export const cartoes = [0, 1].map(() => {
  const dados = new Uint8Array(LADO * LADO * 4),
    t = new T.DataTexture(dados, LADO, LADO, T.RGBAFormat);
  t.flipY = false;
  t.magFilter = t.minFilter = T.LinearFilter;
  const m = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({alphaMap: null, map: t, alphaTest: 0.5, colorWrite: false, side: T.DoubleSide}),
  );
  m.renderOrder = -1;
  m.frustumCulled = false;
  m.visible = false;
  scene.add(m);
  return {m, t, dados, at: -1e9};
});
const tela = document.createElement('canvas');
let foto = null,
  meio = null,
  prox = 0;
export const pessoas = {vistas: 0, ligado: true};
liga.pessoas = ({cobre}) => {
  const f = foto,
    agora = performance.now();
  foto = null;
  if (!f || E.duel || !xr.on) return;
  pessoas.vistas = cobre.length;
  cartoes.forEach((c, i) => {
    const p = cobre[i];
    if (!p) return void (c.m.visible = false);
    const ex = f.m.elements[0],
      ey = f.m.elements[5],
      [x0, y0, x1, y1] = p.box,
      // Largura dos ombros com os braços ou altura do corpo, a que der mais perto
      d = clamp(Math.min((0.62 * ex) / (2 * (x1 - x0)), (1.7 * ey) / (2 * (y1 - y0))), 0.5, 8),
      [a, b, e, g] = p.crop,
      u = a + e - 1, // centro do recorte, de -1 a 1
      v = 1 - b - g;
    for (let y = 0; y < LADO; y++)
      for (let x = 0; x < LADO; x++) {
        const k = ((LADO - 1 - y) * LADO + x) * 4;
        c.dados[k] = c.dados[k + 1] = c.dados[k + 2] = 255;
        c.dados[k + 3] = p.mask[y * LADO + x];
      }
    c.t.needsUpdate = true;
    const q = V(u, v, 0.5).applyMatrix4(f.i);
    c.m.position.copy(q.multiplyScalar(d / -q.z).applyQuaternion(f.q).add(f.p));
    c.m.quaternion.copy(f.q);
    c.m.scale.set((2 * (e - a) * d) / ex, (2 * (g - b) * d) / ey, 1);
    // Direção no mundo, como em campo.js: zero é -z, cresce para a direita
    const L = Math.atan2(c.m.position.x - f.p.x, -(c.m.position.z - f.p.z));
    vista = vista.filter(q => agora - q.at < 4000).slice(-8);
    vista.push({a: L, m: Math.atan((x1 - x0) / ex), at: agora});
    c.at = agora;
    c.m.visible = true;
    c.m.updateMatrixWorld(true);
  });
};
// A leitura do espaço não confunde quem está sentado à mesa com guarda-corpo
let vista = [];
campo.gente = a => {
  const t = performance.now() - 4000;
  return vista.some(q => q.at > t && Math.abs(Math.atan2(Math.sin(a - q.a), Math.cos(a - q.a))) < q.m + 0.1);
};
// O que esconde o inimigo também segura o tiro. Devolve a que distância a linha do tiro encontra alguém, ou infinito
const volta = new T.Matrix4();
liga.tapa = (o, q) => {
  let m = Infinity;
  for (const c of cartoes) {
    if (!c.m.visible) continue;
    volta.copy(c.m.matrixWorld).invert();
    const a = o.clone().applyMatrix4(volta),
      d = q.clone().transformDirection(volta),
      b = o.clone().add(q).applyMatrix4(volta).sub(a), // sem normalizar: um metro no mundo
      t = Math.abs(d.z) < 1e-6 ? -1 : -a.z / b.z;
    if (t <= 0 || t >= m) continue;
    const x = Math.floor((a.x + b.x * t + 0.5) * LADO),
      y = Math.floor((a.y + b.y * t + 0.5) * LADO);
    if (x >= 0 && y >= 0 && x < LADO && y < LADO && c.dados[(y * LADO + x) * 4 + 3] > 127) m = t;
  }
  return m;
};
export function limpaPessoas() {
  vista = [];
  foto = meio = null;
  cartoes.forEach(c => (c.m.visible = false));
}
// Guarda de onde a câmera olhava quando a imagem foi tirada
export function fotografa() {
  const m = cam.projectionMatrix.clone();
  foto = {p: cam.position.clone(), q: cam.quaternion.clone(), m, i: m.clone().invert()};
}
// Chamado a cada quadro da câmera. Só gasta quando há inimigo à vista, e desiste em aparelho que não acompanha
export function olhaPessoas(agora) {
  for (const c of cartoes) if (agora - c.at > VALE) c.m.visible = false;
  if (!pessoas.ligado || E.duel || E.cal !== null || !xr.on || xr.st === 'LIMITED') return;
  if (ritmo.nv >= 3 || olho.ms > 350) return;
  if (!olho.w) openEye();
  if (!olho.ok || (olho.busy && agora - olho.at < 3000) || agora < prox) return;
  if (!bots.some(b => !b.off && !b.dead && !b.fora)) return;
  const src = $('xrc'),
    k = 416 / Math.max(src.width, src.height, 1),
    w = Math.max(8, Math.round(src.width * k)),
    h = Math.max(8, Math.round(src.height * k));
  try {
    if (!meio) {
      // Reduz na placa de vídeo em um quadro e lê no seguinte: ler direto da tela cheia trava o jogo
      if (tela.width !== w || tela.height !== h) [tela.width, tela.height] = [w, h];
      meio = tela.getContext('2d');
      meio.drawImage(src, 0, 0, w, h);
      fotografa();
      return;
    }
    const px = meio.getImageData(0, 0, tela.width, tela.height).data;
    meio = null;
    prox = agora + Math.max(420, olho.ms * 4);
    olho.at = agora;
    olho.busy = 1;
    olho.w.postMessage({px, w: tela.width, h: tela.height, id: ++olho.n, cobre: 1}, [px.buffer]);
  } catch (e) {
    meio = null;
    pessoas.ligado = false;
  }
}
