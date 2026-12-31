// Prepara o que muda no portal e carrega o jogo. O idioma já foi decidido em entrada.js
import {E} from '../jogo/estado.js?v=24';
import {VIEW} from '../fp/fp.js?v=24';
import {carregar} from '../jogo/carga.js?v=24';
import {TX, idioma} from './textos.js?v=24';

E.semCamera = true;
// A página nasce em inglês. data-t: texto. data-l: nome para o leitor de tela
document.documentElement.lang = idioma === 'pt' ? 'pt-BR' : 'en';
for (const e of document.querySelectorAll('[data-t]')) e.textContent = TX.pagina[e.dataset.t];
for (const e of document.querySelectorAll('[data-l]')) e.setAttribute('aria-label', TX.pagina[e.dataset.l]);
// Lança-granadas próprio, no lugar do modelo que obriga a citar o nome de uma arma real
Object.assign(VIEW.Grenade_1, {f: 'lancador', at: [0.1, -0.175, -0.4], s: 0.84, L: {...VIEW.AR_1.L, p: [-0.035, -0.002, -0.235]}});
VIEW.AR_3.f = 'rifle'; // na pasta do portal, o arquivo não leva nome de arma real
export const abre = () => carregar().then(() => import('./inicio.js?v=24'));
