// Arma na mão e miniaturas
import * as T from 'three';
import {soldierKit} from '../fp/soldado.js?v=24';
import {$} from './base.js?v=24';
import {TX} from './textos.js?v=24';
import {ARM, armas} from './ajustes.js?v=24';
import {R, scene, cam} from './cena.js?v=24';
import {M, sold, fp} from './carga.js?v=24';
import {wheel} from './interface.js?v=24';
import {puff} from './efeitos.js?v=24';

export const gun = new T.Group();
cam.add(gun);
export const views = ARM.map(a => {
  const g = M[a.id].clone();
  g.traverse(o => {
    if (o.isMesh) o.castShadow = false;
  });
  g.rotation.y = Math.PI / 2;
  g.scale.setScalar(a.vs * 0.85);
  g.position.z = a.x;
  g.visible = false;
  gun.add(g);
  return g;
});
export const held = M.Grenade.clone();
held.scale.setScalar(0.26);
held.rotation.set(0.2, 0.5, -0.15);
held.traverse(o => {
  if (o.isMesh) o.castShadow = false;
});
held.visible = false;
gun.add(held);
export const muzzle = new T.Sprite(
  new T.SpriteMaterial({
    color: 0xffc070,
    transparent: true,
    opacity: 0,
    blending: T.AdditiveBlending,
    depthWrite: false,
  }),
);
muzzle.position.set(0, 0.03, -0.42);
muzzle.scale.setScalar(0.13);
gun.add(muzzle);
export const kit = soldierKit(sold, fp),
  ghostM = new T.MeshBasicMaterial({color: 0x57e0c8, transparent: true, opacity: 0.4, depthWrite: false});
// Miniaturas do arsenal
export const thumbs = ARM.map(a => {
  const sc = new T.Scene();
  sc.environment = scene.environment;
  sc.add(new T.DirectionalLight(0xffffff, 2.5));
  const g = M[a.id].clone(),
    b = new T.Box3().setFromObject(g),
    z = b.getSize(new T.Vector3());
  g.position.sub(b.getCenter(new T.Vector3()));
  sc.add(g);
  const h = Math.max(z.x / 2.6, z.y) * 0.56,
    c = new T.OrthographicCamera(-h * 2.6, h * 2.6, h, -h, 0.1, 20);
  c.position.set(0, 0, 8);
  R.setPixelRatio(1);
  R.setSize(208, 80);
  R.setClearColor(0, 0);
  R.render(sc, c);
  return R.domElement.toDataURL();
});
R.setPixelRatio(Math.min(devicePixelRatio, 2));
export const wheelArms = () =>
  wheel(
    $('arms'),
    armas().map(i => {
      const a = ARM[i];
      return {
        k: i,
        t: a.gl ? TX.lancador : a.n,
        img: thumbs[i],
        d: a.gl ? TX.explode : (a.p > 1 ? a.p + ' × ' : '') + TX.dano(a.d),
      };
    }),
  );
wheelArms();
muzzle.material.map = puff;
muzzle.material.needsUpdate = true;
