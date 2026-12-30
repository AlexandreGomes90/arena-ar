// Pose e rastreio de posição
import {$, V, clamp} from './base.js?v=24';
import {E, P, xr, liga} from './estado.js?v=24';
import {C} from './ajustes.js?v=24';
import {cam} from './cena.js?v=24';
import {lensFx, size, ritmo, NITIDEZ} from './tela.js?v=24';
import {ori, Q1, QE, QS, QT, ZZ, YY, raw} from './reconhecimento.js?v=24';
import {ve} from '../nuvem.js?v=24';
import {luz, regua, fita} from './ambiente.js?v=24';

export {lensFx, size, ritmo, NITIDEZ};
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
