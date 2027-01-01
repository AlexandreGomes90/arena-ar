// Com o mouse, a pessoa vira mais rápido, reage antes e erra menos: os inimigos compensam com reação, pontaria e dano.
// Nunca com mais vida. Vale só enquanto o mouse está em uso.
// Os valores saem de ferramentas/equilibrio, com MOUSE=1: mudou aqui, meça de novo
import {E} from '../jogo/estado.js?v=24';

// Por missão, em cada nível (Recruta, Soldado, Veterano): vezes o tempo de reação, a chance de acerto e o dano
export const APERTO = {
  c1m1: [[0.6, 1.3, 1.5], [0.6, 1.3, 1.65], [0.6, 1.3, 1.5]],
  c1m2: [[0.75, 1.15, 1.2], [0.7, 1.2, 1.5], [0.6, 1.3, 1.5]],
  c1m3: [[0.6, 1.3, 1.5], [0.6, 1.3, 1.6], [0.6, 1.3, 1.4]],
  c2m1: [[0.4, 1.6, 3], [0.4, 1.6, 3.2], [0.4, 1.5, 2.95]],
  c2m2: [[0.75, 1.15, 1.2], [0.75, 1.15, 1.2], [0.75, 1.15, 1.25]],
  c2m3: [[0.6, 1.3, 1.4], [0.6, 1.3, 1.4], [0.6, 1.3, 1.5]],
  sv: [[0.8, 1.15, 1.55]], // sobrevivência: um só, porque a dificuldade vem da onda
};
// No toque, também por missão e nível: reação, acerto e dano. Devolve as faixas de vitória depois que eles passaram a chegar de longe
export const TOQUE = {
  c1m1: [[0.958, 1.039, 1.079], [0.857, 1.147, 1.316], [0.892, 1.107, 1.226]],
  c1m2: [[0.768, 1.265, 1.6], [0.66, 1.447, 2.095], [0.676, 1.417, 2.008]],
  c1m3: [[0.939, 1.057, 1.118], [0.862, 1.141, 1.301], [0.877, 1.124, 1.264]],
  c2m1: [[1.0, 1.0, 1.0], [0.786, 1.239, 1.536], [0.732, 1.32, 1.741]],
  c2m2: [[1.075, 0.938, 0.88], [0.974, 1.024, 1.048], [0.991, 1.008, 1.016]],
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
