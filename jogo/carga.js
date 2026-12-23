// Carrega os modelos antes de o jogo começar. Os outros arquivos já encontram tudo pronto
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createFP} from '../fp/fp.js?v=18';
import {$} from './base.js?v=18';
import {ARM} from './ajustes.js?v=18';
import {scene} from './cena.js?v=18';

export const M = {};
export let sold = null,
  fp = null;
export async function carregar() {
  $('ar').textContent = 'Carregando os modelos';
  const N = ['soldado', ...ARM.map(a => a.id), 'Grenade'];
  let k = 0;
  await Promise.all(
    N.map(async n => {
      const f = await new GLTFLoader().loadAsync('m2/' + n + '.glb');
      if (n === 'soldado') sold = f;
      M[n] = f.scene;
      $('ar').textContent = `Carregando os modelos, ${++k} de ${N.length}`;
    }),
  );
  for (const n of N)
    if (n !== 'soldado')
      M[n].traverse(o => {
        if (o.isMesh) {
          o.castShadow = true;
          for (const m of [].concat(o.material)) {
            m.metalness = 0.55;
            m.roughness = 0.38;
            m.envMapIntensity = 1.1;
          }
        }
      });
  fp = await createFP(new GLTFLoader(), scene.environment);
  await fp.show(ARM[2].id);
}
