// Prepara o que muda no portal e carrega o jogo. O idioma já foi decidido em entrada.js
import {E} from '../jogo/estado.js?v=24';
import {VIEW, PEGA} from './fp.js?v=24';
import {carregar} from '../jogo/carga.js?v=24';
import {TX, idioma} from './textos.js?v=24';
// Antes de qualquer local: se o local carregasse primeiro, ficava sem acabamento a partida inteira
import './parede.js?v=24';
import './vida.js?v=24';

E.semCamera = true;
// A página nasce em inglês. data-t: texto. data-l: nome para o leitor de tela
document.documentElement.lang = idioma === 'pt' ? 'pt-BR' : 'en';
for (const e of document.querySelectorAll('[data-t]')) e.textContent = TX.pagina[e.dataset.t];
for (const e of document.querySelectorAll('[data-l]')) e.setAttribute('aria-label', TX.pagina[e.dataset.l]);
// Lança-granadas próprio, no lugar do modelo que obriga a citar o nome de uma arma real
Object.assign(VIEW.Grenade_1, {
  f: 'lancador',
  at: [0.1, -0.175, -0.4],
  s: 0.84,
  rl: 'pente',
  mag: b => b.min.z < -0.1 && b.max.z < -0.02 && b.min.y < -0.03 && b.max.y < 0.05,
  M: {...PEGA, p: [-0.075, -0.05, 0.0]},
  L: {
    p: [-0.0878, -0.0156, -0.1911],
    d: [0.88, 0.16, -0.45],
    n: [-0.1, 1, 0.2],
    c: [[0.25, 0.75, 0.35], [0.25, 0.8, 0.35], [0.3, 0.8, 0.35], [0.35, 0.8, 0.35]],
    t: [-0.1, 0.1, 0.1],
    ta: -0.3,
    o: 0.05,
  }});
VIEW.AR_3.f = 'rifle'; // na pasta do portal, o arquivo não leva nome de arma real
export const abre = () => carregar().then(() => import('./inicio.js?v=24'));
