// Com o mouse, a pessoa vira mais rápido, reage antes e erra menos: os inimigos compensam com reação, pontaria e dano.
// Nunca com mais vida. Vale só enquanto o mouse está em uso: no toque, os números são os do jogo.
// Os valores saem de ferramentas/equilibrio, com MOUSE=1: mudou aqui, meça de novo
import {E} from '../jogo/estado.js?v=24';

// Por missão, em cada nível (Recruta, Soldado, Veterano): vezes o tempo de reação, a chance de acerto e o dano
export const APERTO = {
  c1m1: [[0.6, 1.3, 1.5], [0.6, 1.3, 1.55], [0.6, 1.3, 1.5]],
  c1m2: [[0.75, 1.15, 1.2], [0.7, 1.2, 1.35], [0.6, 1.3, 1.5]],
  c1m3: [[0.6, 1.3, 1.5], [0.6, 1.3, 1.5], [0.6, 1.3, 1.4]],
  c2m1: [[0.4, 1.6, 3], [0.4, 1.6, 3.2], [0.4, 1.5, 3]],
  c2m2: [[0.75, 1.15, 1.2], [0.75, 1.15, 1.2], [0.75, 1.15, 1.25]],
  c2m3: [[0.6, 1.3, 1.4], [0.6, 1.3, 1.5], [0.6, 1.3, 1.5]],
  sv: [[0.8, 1.15, 1.55]], // sobrevivência: um só, porque a dificuldade vem da onda
};
const feito = new WeakMap(); // os números de cada partida, calculados uma vez
export function aperta(nv, id, n) {
  if (E.entrada !== 'mouse' || !APERTO[id]) return null;
  let q = feito.get(nv);
  if (!q) {
    const [r, h, d] = APERTO[id][n] || APERTO[id][0];
    // ponto: o dano na antena não passa pelo dano no jogador
    q = {...nv, react: nv.react * r, hit: Math.min(0.72, nv.hit * h), dano: nv.dano * d, ponto: (nv.ponto || 0.5) * d, teto: 60}; // teto: nenhum tiro sozinho tira mais que isso
    feito.set(nv, q);
  }
  return q;
}
