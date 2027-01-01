// Com o mouse, a pessoa vira mais rápido, reage antes e erra menos: os inimigos compensam com reação, pontaria e dano.
// Nunca com mais vida. Vale só enquanto o mouse está em uso.
// Os valores saem de ferramentas/equilibrio, com MOUSE=1: mudou aqui, meça de novo
import {E} from '../jogo/estado.js?v=24';

// Por missão, em cada nível (Recruta, Soldado, Veterano): vezes o tempo de reação, a chance de acerto e o dano
export const APERTO = {
  c1m1: [[0.732, 1.32, 1.741], [0.687, 1.395, 1.947], [0.68, 1.41, 1.988]],
  c1m2: [[0.674, 1.419, 2.015], [0.588, 1.6, 2.753], [0.588, 1.6, 2.786]],
  c1m3: [[0.788, 1.236, 1.529], [0.687, 1.395, 1.947], [0.651, 1.466, 2.148]],
  c2m1: [[0.588, 1.6, 3.031], [0.588, 1.6, 4.635], [0.588, 1.6, 3.911]],
  c2m2: [[1.017, 0.985, 0.97], [0.935, 1.061, 1.126], [0.938, 1.059, 1.121]],
  c2m3: [[0.809, 1.207, 1.456], [0.754, 1.285, 1.651], [0.74, 1.306, 1.706]],
  sv: [[0.8, 1.15, 1.55]], // sobrevivência: um só, porque a dificuldade vem da onda
};
// No toque, também por missão e nível: reação, acerto e dano. Devolve as faixas de vitória depois que eles passaram a chegar de longe
export const TOQUE = {
  c1m1: [[0.958, 1.039, 1.079], [0.857, 1.147, 1.316], [0.877, 1.124, 1.264]],
  c1m2: [[0.768, 1.265, 1.6], [0.66, 1.447, 2.095], [0.668, 1.431, 2.048]],
  c1m3: [[0.939, 1.057, 1.118], [0.862, 1.141, 1.301], [0.871, 1.131, 1.279]],
  c2m1: [[1.0, 1.0, 1.0], [0.786, 1.239, 1.536], [0.732, 1.32, 1.741]],
  c2m2: [[1.075, 0.938, 0.88], [1.009, 0.992, 0.984], [0.974, 1.024, 1.048]],
  c2m3: [[1.0, 1.0, 1.0], [0.875, 1.126, 1.267], [0.889, 1.111, 1.234]],
  sv: [[1, 1, 1]],
};
const feito = {mouse: new WeakMap(), toque: new WeakMap()}; // os números de cada partida, calculados uma vez
export function aperta(nv, id, n) {
  const mouse = E.entrada === 'mouse',
    F = feito[mouse ? 'mouse' : 'toque'];
  if (!(mouse ? APERTO : TOQUE)[id]) return null;
  let q = F.get(nv);
  if (!q) {
    const T = (mouse ? APERTO : TOQUE)[id],
      [r, h, d0] = T[n] || T[0],
      d = d0 * (mouse && id === 'sv' && E.lugar?.nome === 'rua' ? 1.15 : 1); // na rua comprida, o mouse leva vantagem de longe
    // ponto: o dano na antena não passa pelo dano no jogador. teto: nenhum tiro sozinho tira mais que isso
    q = {...nv, react: nv.react * r, hit: Math.min(0.72, nv.hit * h), dano: nv.dano * d, ponto: (nv.ponto || 0.5) * d, teto: 60};
    F.set(nv, q);
  }
  return q;
}
