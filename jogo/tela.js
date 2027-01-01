// Tamanho da tela, lente da mira, tremor e corte automático de qualidade. Vale com câmera e sem
import {$} from './base.js?v=24';
import {E, xr, liga} from './estado.js?v=24';
import {C} from './ajustes.js?v=24';
import {R, cam} from './cena.js?v=24';
import {fp} from './carga.js?v=24';
import {locais} from './lugares.js?v=24';

export function lensFx(dt) {
  E.shk = Math.max(0, E.shk - dt * 3.2);
  const z = xr.on ? 1 : 1 + fp.ads * (fp.W[fp.id] && fp.W[fp.id].v.scope ? 1.9 : 0.35);
  if (Math.abs(z - E.zoom) > 0.001 || z !== E.zoom) {
    E.zoom = z;
    if (!xr.on) {
      cam.zoom = z;
      cam.updateProjectionMatrix();
    }
  }
  const k = E.shk * E.shk * 13,
    x = (Math.random() - 0.5) * 2 * k,
    y = (Math.random() - 0.5) * 2 * k,
    q = 1 + E.shk * 0.035,
    t = E.shk > 0.02 ? `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${q.toFixed(3)})` : '';
  if (lensFx.t !== t) {
    lensFx.t = t;
    $('view').style.transform = t;
    if ($('xrc')) $('xrc').style.transform = t;
  }
  const u = t || E.zoom > 1 ? `${t} scale(${E.zoom.toFixed(3)})` : '';
  if (lensFx.u !== u) {
    lensFx.u = u;
    if ($('video')) $('video').style.transform = u;
  }
}
// Abertura vertical da câmera real, considerando o corte do vídeo para preencher a tela
function lens() {
  const v = $('video'),
    w = v.videoWidth || 720,
    h = v.videoHeight || 1280,
    f = Math.max(w, h) / 2 / Math.tan((C.lente * Math.PI) / 360),
    k = Math.max(innerWidth / w, innerHeight / h);
  return (2 * Math.atan(innerHeight / k / 2 / f) * 180) / Math.PI;
}
// No portal, vale a área que aparece na tela (portal/janela.js), e a abertura de lado a lado tem limite: em tela larga e baixa,
// a vertical fixa esticava a imagem para mais de 120 graus, e tudo parecia longe
const DE_LADO = 98;
export function size() {
  const a = liga.area && liga.area();
  if (a) {
    R.setSize(a.w, a.h);
    cam.aspect = a.w / a.h;
    cam.fov = cam.aspect < 1 ? 76 : Math.min(62, (Math.atan(Math.tan((DE_LADO * Math.PI) / 360) / cam.aspect) * 360) / Math.PI);
    return cam.updateProjectionMatrix();
  }
  R.setSize(innerWidth, innerHeight);
  if (xr.on) {
    cam.aspect = innerWidth / innerHeight;
    const c = $('xrc'),
      k = Math.min(devicePixelRatio, Math.max(1.3, NITIDEZ[ritmo.nv]));
    c.width = innerWidth * k;
    c.height = innerHeight * k;
    return;
  }
  cam.aspect = innerWidth / innerHeight;
  cam.fov = E.mode === 'ar' ? lens() : cam.aspect < 1 ? 76 : 62;
  cam.updateProjectionMatrix();
}
addEventListener('resize', size);
// Se o aparelho não acompanhar, corta resolução e reflexos por conta própria. Vale com câmera e sem
export const NITIDEZ = [2, 1.6, 1.3, 1];
export const ritmo = {
  n: 0,
  t: 0,
  lentos: 0,
  nv: 0,
  // dt: tempo real entre dois quadros, em segundos
  step(dt) {
    if (!(dt > 0) || dt > 0.6) return; // voltou de outra aba
    ritmo.n++;
    ritmo.t += dt;
    if (dt > 0.042) ritmo.lentos++;
    if (ritmo.t < (ritmo.nv ? 2.5 : 1.5)) return;
    const m = ritmo.t / ritmo.n,
      falhas = ritmo.lentos / ritmo.n;
    ritmo.n = ritmo.t = ritmo.lentos = 0;
    if (liga.folga && liga.folga(m)) return; // no portal, primeiro saem os extras da imagem
    // 30 por segundo sem falhas é teto do aparelho (Pouca Energia ou câmera), não falta de força: um corte leve e chega
    const fixo = m < 0.0355 && falhas < 0.12;
    if (m < 0.029 || (fixo && ritmo.nv) || ritmo.nv >= 3) return;
    ritmo.nv++;
    R.setPixelRatio(Math.min(devicePixelRatio, NITIDEZ[ritmo.nv]));
    size();
    if (ritmo.nv > 1) for (const k in locais.vivos) locais.vivos[k].leve();
  },
};
