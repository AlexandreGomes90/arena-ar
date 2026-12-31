// Cena 3D: desenho, luzes e a sala virtual
import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {$, V} from './base.js?v=24';
import {TX} from './textos.js?v=24';

export const HX = 5,
  HZ = 4.5,
  H = 2.8;
export let R;
try {
  R = new T.WebGLRenderer({antialias: true, alpha: true, powerPreference: 'high-performance'});
} catch (e) {
  $('ar').textContent = TX.sem3d;
  throw e;
}
R.setPixelRatio(Math.min(devicePixelRatio, 2));
R.shadowMap.enabled = true;
R.shadowMap.type = T.PCFSoftShadowMap;
R.shadowMap.autoUpdate = false; // quem pede a sombra é o draw, em jogo/quadro.js
$('view').append(R.domElement);
R.toneMapping = T.ACESFilmicToneMapping;
R.toneMappingExposure = 1.05;
export const scene = new T.Scene();
scene.background = new T.Color(0x113b3a);
{
  const pm = new T.PMREMGenerator(R);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
}
export const cam = new T.PerspectiveCamera(70, 1, 0.05, 40);
cam.rotation.order = 'YXZ';
scene.add(cam);
const hemi = new T.HemisphereLight(0xfff1d6, 0x4a5a50, 0.55);
scene.add(hemi);
export const sun = new T.DirectionalLight(0xffdca0, 1.9);
sun.position.set(-4, 6, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, {left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 16});
sun.shadow.bias = -0.002;
scene.add(sun);
export const mat = (c, o = {}) => new T.MeshStandardMaterial({color: c, roughness: 0.85, ...o});
export const add = (geo, m, x, y, z, sh = true, p = scene) => {
  const o = new T.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = sh;
  o.receiveShadow = true;
  p.add(o);
  return o;
};
export const L = {x0: -HX, x1: HX, z0: -HZ, z1: HZ, top: H};
const box = (w, h, d, c, x, y, z, sh) => add(new T.BoxGeometry(w, h, d), mat(c), x, y, z, sh);
{
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 2; j++) {
      g.fillStyle = `hsl(${28 + Math.random() * 4},${42 + Math.random() * 8}%,${56 + Math.random() * 9}%)`;
      g.fillRect(i * 64, j * 256 + (i % 2) * 128 - 0, 62, 254);
      if (i % 2 && j) g.fillRect(i * 64, 0, 62, 126);
    }
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(3, 3);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  const f = add(new T.PlaneGeometry(HX * 2, HZ * 2), mat(0xffffff, {map: t}), 0, 0, 0, false);
  f.rotation.x = -Math.PI / 2;
}
const W = 0x2b8580;
box(HX * 2, H, 0.1, W, 0, H / 2, -HZ - 0.05, false);
box(HX * 2, H, 0.1, W, 0, H / 2, HZ + 0.05, false);
box(0.1, H, HZ * 2, 0x32918b, HX + 0.05, H / 2, 0, false);
box(0.1, H, HZ * 2, 0x32918b, -HX - 0.05, H / 2, 0, false);
{
  const c = box(HX * 2, 0.1, HZ * 2, 0xf4e8d2, 0, H + 0.05, 0, false);
  c.material.emissive.set(0x8fae9c);
  c.material.emissiveIntensity = 0.55;
}
for (const z of [-HZ + 0.03, HZ - 0.03]) box(HX * 2, 0.14, 0.04, 0xf4e8d2, 0, 0.07, z, false);
for (const x of [-HX + 0.03, HX - 0.03]) box(0.04, 0.14, HZ * 2, 0xf4e8d2, x, 0.07, 0, false);
// Janela, quadros, tapete
{
  add(new T.PlaneGeometry(2.4, 1.5), new T.MeshBasicMaterial({color: 0xffe2a3}), 1.4, 1.6, -HZ + 0.02, false);
  const hill = new T.Mesh(
    new T.CircleGeometry(1.1, 32, 0, Math.PI),
    new T.MeshBasicMaterial({color: 0xf08a5b}),
  );
  hill.scale.y = 0.45;
  hill.position.set(1.7, 0.86, -HZ + 0.03);
  scene.add(hill);
  for (const [w, h, x, y] of [
    [2.6, 0.09, 1.4, 2.38],
    [2.6, 0.09, 1.4, 0.83],
    [0.09, 1.6, 0.17, 1.6],
    [0.09, 1.6, 2.63, 1.6],
    [0.06, 1.5, 1.4, 1.6],
  ])
    box(w, h, 0.08, 0xf4e8d2, x, y, -HZ + 0.06, false);
  box(0.05, 0.9, 0.7, 0xffc23d, HX - 0.04, 1.7, -1.2, false);
  box(0.05, 0.6, 0.6, 0xff5a3c, HX - 0.04, 1.6, -0.3, false);
  const r = add(new T.CircleGeometry(1.7, 48), mat(0xf4e8d2), 0.2, 0.006, 0.4, false);
  r.rotation.x = -Math.PI / 2;
  const r2 = add(new T.RingGeometry(1.35, 1.45, 48), mat(0xff5a3c), 0.2, 0.01, 0.4, false);
  r2.rotation.x = -Math.PI / 2;
}
// Móveis: colisores [x0,y0,z0,x1,y1,z1]
export const B = [];
const solid = (w, h, d, c, x, y, z) => {
  B.push([x - w / 2, y - h / 2, z - d / 2, x + w / 2, y + h / 2, z + d / 2]);
  return box(w, h, d, c, x, y, z);
};
solid(2.3, 0.45, 0.95, 0xe9a23b, -2.6, 0.27, -1.6);
solid(2.3, 0.5, 0.25, 0xd98f2b, -2.6, 0.72, -1.97);
solid(0.24, 0.25, 0.95, 0xd98f2b, -3.65, 0.62, -1.6);
solid(0.24, 0.25, 0.95, 0xd98f2b, -1.55, 0.62, -1.6);
solid(1.3, 0.09, 0.75, 0x8a5230, 0.2, 0.44, 0.4);
for (const a of [-0.55, 0.55])
  for (const b of [-0.28, 0.28]) box(0.07, 0.4, 0.07, 0x6d3f24, 0.2 + a, 0.2, 0.4 + b);
solid(0.5, 1.95, 1.7, 0x7a4a2c, 3.3, 0.975, 1.6);
for (let i = 0; i < 4; i++)
  for (let j = 0; j < 7; j++)
    box(
      0.04,
      0.28,
      0.12 + Math.random() * 0.06,
      [0xff5a3c, 0xffc23d, 0xf4e8d2, 0x57b8a8][(i + j * 3) % 4],
      3.03,
      0.3 + i * 0.46,
      0.95 + j * 0.21,
    );
solid(1, 0.95, 0.9, 0xc9553a, -1.9, 0.475, 2.4);
solid(0.7, 0.75, 0.7, 0xf4e8d2, 2.4, 0.375, -2.6);
{
  const v = add(new T.ConeGeometry(0.18, 0.3, 16), mat(0xff5a3c), 2.4, 0.9, -2.6);
  v.rotation.x = Math.PI;
  for (let i = 0; i < 9; i++) {
    const l = add(
      new T.SphereGeometry(0.16, 10, 8),
      mat(0x3f8f4e),
      2.4 + Math.cos(i * 2.4) * 0.2,
      1.15 + (i % 4) * 0.13,
      -2.6 + Math.sin(i * 2.4) * 0.2,
    );
    l.scale.set(0.5, 1.3, 0.8);
    l.rotation.z = Math.cos(i * 2.4) * -0.6;
  }
}
// Limite da área de jogo
{
  const p = [
    [-4.6, -4.1],
    [4.6, -4.1],
    [4.6, 4.1],
    [-4.6, 4.1],
    [-4.6, -4.1],
  ].map(a => new T.Vector3(a[0], 0.015, a[1]));
  const l = new T.Line(
    new T.BufferGeometry().setFromPoints(p),
    new T.LineDashedMaterial({color: 0xffffff, dashSize: 0.2, gapSize: 0.14}),
  );
  l.computeLineDistances();
  scene.add(l);
}
// Tudo até aqui é a sala virtual; no modo câmera ela some
export const room = scene.children.filter(o => o.isMesh || o.isLine),
  roomB = [...B],
  arG = new T.Group();
scene.add(arG);
export const floor = new T.Mesh(new T.PlaneGeometry(44, 44), new T.ShadowMaterial({opacity: 0.38}));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
floor.visible = false;
scene.add(floor);
export const proj = V();
export const lineM = new T.LineBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.75});
