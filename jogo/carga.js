// Carrega os modelos antes de o jogo começar. Os outros arquivos já encontram tudo pronto
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createFP} from '../fp/fp.js?v=23';
import {$} from './base.js?v=23';
import {ARM} from './ajustes.js?v=23';
import {scene} from './cena.js?v=23';

export const M = {};
export let sold = null,
  fp = null;
export async function carregar() {
  $('ar').textContent = 'Carregando os modelos';
  const corpos = ['soldado', 'tita', 'granadeiro', 'elite'], // o corpo e as armaduras
    N = [...corpos, ...ARM.map(a => a.id), 'Grenade'];
  let k = 0;
  await Promise.all(
    N.map(async n => {
      const f = await new GLTFLoader().loadAsync('m2/' + n + '.glb').catch(e => {
        // Sem a armadura, o inimigo vem com o corpo comum. Sem o resto não há jogo
        if (n === 'soldado' || !corpos.includes(n)) throw e;
        console.warn(e);
      });
      if (n === 'soldado') sold = f;
      M[n] = f ? f.scene : null;
      $('ar').textContent = `Carregando os modelos, ${++k} de ${N.length}`;
    }),
  );
  for (const n of N)
    if (!corpos.includes(n))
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
