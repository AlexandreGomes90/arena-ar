// Lente, pose, tamanho da tela e rastreio de posição
import {$, V, clamp} from './base.js?v=22';
import {E, P, xr, liga} from './estado.js?v=22';
import {C} from './ajustes.js?v=22';
import {R, cam} from './cena.js?v=22';
import {fp} from './carga.js?v=22';
import {locais} from './lugares.js?v=22';
import {ori, Q1, QE, QS, QT, ZZ, YY, raw} from './reconhecimento.js?v=22';
import {ve} from '../nuvem.js?v=22';
import {luz, regua, fita} from './ambiente.js?v=22';

const step0 = {g: 9.8, e: 0};
// Passos: energia do balanço do aparelho, para a arma acompanhar quem anda
addEventListener('devicemotion', e => {
  const a = e.accelerationIncludingGravity;
  if (!a || a.x === null) return;
  if (xr.on) fita.sente(performance.now(), e.acceleration, a, (screen.orientation ? screen.orientation.angle : window.orientation) || 0);
  const m = Math.hypot(a.x, a.y, a.z);
  step0.g += (m - step0.g) * 0.04;
  step0.e += ((m - step0.g) ** 2 - step0.e) * 0.05;
  E.walkE = clamp((Math.sqrt(step0.e) - 0.45) / 2.2, 0, 1);
});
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
    $('view').style.transform = $('xrc').style.transform = t;
  }
  const u = t || E.zoom > 1 ? `${t} scale(${E.zoom.toFixed(3)})` : '';
  if (lensFx.u !== u) {
    lensFx.u = u;
    $('video').style.transform = u;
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
export function pose() {
  if (ori.e) {
    const k = Math.PI / 180,
      e = ori.e,
      a = (screen.orientation ? screen.orientation.angle : window.orientation) || 0;
    QE.set(e.beta * k, (e.alpha || 0) * k, -e.gamma * k, 'YXZ');
    QT.setFromEuler(QE)
      .multiply(Q1)
      .multiply(QS.setFromAxisAngle(ZZ, -a * k));
    if (E.fresh) {
      raw.copy(QT);
      E.fresh = false;
    } else raw.slerp(QT, 0.55);
  }
  cam.quaternion.setFromAxisAngle(YY, ori.off).multiply(raw);
  const d = V(0, 0, -1).applyQuaternion(cam.quaternion);
  if (Math.hypot(d.x, d.z) > 0.05) P.yaw = Math.atan2(-d.x, -d.z);
  P.pitch = Math.asin(clamp(d.y, -1, 1));
}
export function size() {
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
    // 30 por segundo sem falhas é teto do aparelho (Pouca Energia ou câmera), não falta de força: um corte leve e chega
    const fixo = m < 0.0355 && falhas < 0.12;
    if (m < 0.029 || (fixo && ritmo.nv) || ritmo.nv >= 3) return;
    ritmo.nv++;
    R.setPixelRatio(Math.min(devicePixelRatio, NITIDEZ[ritmo.nv]));
    size();
    if (ritmo.nv > 1) for (const k in locais.vivos) locais.vivos[k].leve();
  },
};
$('video').addEventListener('resize', () => E.mode === 'ar' && size());
const XRSRC = 'https://cdn.jsdelivr.net/npm/@8thwall/engine-binary@1.0.0/dist/xr.js';
const loadXR = () =>
  window.XR8
    ? Promise.resolve()
    : new Promise((ok, no) => {
        const e = document.createElement('script');
        e.src = XRSRC;
        e.crossOrigin = 'anonymous';
        e.dataset.preloadChunks = 'slam';
        e.onerror = () => no(Error('download'));
        addEventListener('xrloaded', () => ok(), {once: true});
        setTimeout(() => (window.XR8 ? ok() : no(Error('tempo'))), 45000);
        document.head.append(e);
      });
export function stopXR() {
  if (!xr.live) return;
  xr.live = xr.on = false;
  try {
    XR8.stop();
    XR8.clearCameraPipelineModules();
  } catch (e) {}
  $('xrc').hidden = true;
  cam.quaternion.identity();
}
export async function startXR() {
  try {
    $('ar').textContent = 'Baixando o rastreio';
    await loadXR();
    if (XR8.loadChunk) await XR8.loadChunk('slam');
    $('ar').textContent = 'Abrindo a câmera';
    XR8.XrController.configure({
      disableWorldTracking: false,
      enableWorldPoints: true,
      enableLighting: false,
      scale: 'responsive',
    });
    xr.pts.clear();
    xr.st = '';
    const c = $('xrc');
    c.hidden = false;
    xr.live = true;
    const k = Math.min(devicePixelRatio, Math.max(1.3, NITIDEZ[ritmo.nv]));
    c.width = innerWidth * k;
    c.height = innerHeight * k;
    return await new Promise(res => {
      let done = false;
      const fin = e => {
          if (done) return;
          done = true;
          clearTimeout(to);
          if (e) stopXR();
          res(e);
        },
        to = setTimeout(() => fin('sem resposta'), 25000);
      XR8.addCameraPipelineModules([
        XR8.GlTextureRenderer.pipelineModule(),
        XR8.XrController.pipelineModule(),
        {
          name: 'arena',
          onStart: () =>
            XR8.XrController.updateCameraProjectionMatrix({
              origin: {x: 0, y: C.altura, z: 0},
              facing: {w: 1, x: 0, y: 0, z: 0},
            }),
          onCameraStatusChange: ({status}) => {
            if (status === 'failed') fin('a câmera não abriu no rastreio');
            if (String(status).startsWith('hasDesktop')) fin('só funciona em celular');
          },
          onException: e => {
            console.warn(e);
            fin(String((e && e.message) || e).slice(0, 60) || 'erro');
          },
          onUpdate: ({processCpuResult: q}) => {
            const y = q && q.reality;
            if (!y || !y.intrinsics) return;
            if (!xr.on && xr.live) {
              xr.on = true;
              liga.setMode('ar');
              size();
              fin('');
            }
            for (let i = 0; i < 16; i++) cam.projectionMatrix.elements[i] = y.intrinsics[i];
            cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
            if (E.cal === 'ler' || performance.now() - regua.t0 < 15000) {
              regua.y.push(y.position.y);
              if (regua.y.length > 240) regua.y.splice(0, 120);
            }
            if (y.trackingStatus !== 'LIMITED') fita.olha(performance.now(), y.position, y.rotation);
            cam.position.copy(y.position).multiplyScalar(regua.k);
            cam.position.y -= regua.chao;
            cam.quaternion.copy(y.rotation);
            const d = V(0, 0, -1).applyQuaternion(cam.quaternion);
            if (Math.hypot(d.x, d.z) > 0.05) P.yaw = Math.atan2(-d.x, -d.z);
            P.pitch = Math.asin(clamp(d.y, -1, 1));
            xr.st = y.trackingStatus;
            xr.why = y.trackingReason;
            if (y.worldPoints && y.trackingStatus !== 'LIMITED')
              ve(xr.pts, y.worldPoints, regua.k, regua.chao, performance.now());
          },
          onRender: () => {
            if (xr.on) {
              luz.read($('xrc'), performance.now());
              liga.tick(performance.now());
            }
          },
        },
      ]);
      try {
        XR8.run({
          canvas: c,
          allowedDevices: XR8.XrConfig.device().ANY,
          cameraConfig: {direction: XR8.XrConfig.camera().BACK},
        });
      } catch (e) {
        fin(String(e.message || e).slice(0, 60));
      }
    });
  } catch (e) {
    stopXR();
    return String(e.message || e).slice(0, 60) || 'erro';
  }
}
