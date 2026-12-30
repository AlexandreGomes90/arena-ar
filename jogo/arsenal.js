// Baixa as armas que faltam e desenha as miniaturas da roda
import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {$} from './base.js?v=24';
import {E} from './estado.js?v=24';
import {ARM, TIPO} from './ajustes.js?v=24';
import {fp} from './carga.js?v=24';
import {thumbs, wheelArms} from './modelos.js?v=24';
import {ai} from './inimigos.js?v=24';
import {aquece} from './aquece.js?v=24';

// As outras armas chegam em segundo plano; depois, as miniaturas passam a ser delas
export async function arsenal() {
  for (const a of ARM) await fp.load(a.id);
  while (!window.arenaOk) await new Promise(q => setTimeout(q, 60));
  for (const b of ai) if (TIPO[b.tipo].arma !== b.g.weapon) b.g.arm(TIPO[b.tipo].arma);
  aquece();
  const Q = new T.WebGLRenderer({antialias: true, alpha: true});
  Q.setSize(208, 80);
  Q.toneMapping = T.ACESFilmicToneMapping;
  const e = new T.PMREMGenerator(Q).fromScene(new RoomEnvironment(), 0.04).texture;
  ARM.forEach((a, i) => (thumbs[i] = fp.thumb(Q, a.id, e)));
  Q.dispose();
  Q.forceContextLoss();
  wheelArms();
  $('wep').querySelector('img').src = thumbs[E.cur];
}
