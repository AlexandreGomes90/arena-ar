// Porta de entrada da versão do portal
import {E} from '../jogo/estado.js?v=24';
import {VIEW} from '../fp/fp.js?v=24';
import {carregar} from '../jogo/carga.js?v=24';

E.semCamera = true;
// Lança-granadas próprio, no lugar do modelo que obriga a citar o nome de uma arma real
Object.assign(VIEW.Grenade_1, {f: 'lancador', at: [0.1, -0.175, -0.4], s: 0.84, L: {...VIEW.AR_1.L, p: [-0.035, -0.002, -0.235]}});
VIEW.AR_3.f = 'rifle'; // na pasta do portal, o arquivo não leva nome de arma real
await carregar();
await import('./inicio.js?v=24');
