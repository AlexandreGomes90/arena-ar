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
// No toque, só o dano muda um pouco: no portal os inimigos recarregam abrigados e dão a volta, e isto devolve as faixas de vitória de antes
export const TOQUE = {c1m2: [0.97, 0.96, 0.95], c2m1: [1, 1.02, 0.9], c2m2: [1, 0.975, 1.05], c2m3: [1.05, 1, 0.9], sv: [1]},
  TOQUE_RUA = 1.13; // sobrevivência no toque: a rua é comprida, e a partida típica passava de 9 minutos
const feito = {mouse: new WeakMap(), toque: new WeakMap()}; // os números de cada partida, calculados uma vez
export function aperta(nv, id, n) {
  const mouse = E.entrada === 'mouse',
    F = feito[mouse ? 'mouse' : 'toque'];
  if (!(mouse ? APERTO : TOQUE)[id]) return null;
  let q = F.get(nv);
  if (!q && !mouse) {
    const d = id === 'sv' ? (E.lugar?.nome === 'rua' ? TOQUE_RUA : 1) : TOQUE[id][n];
    F.set(nv, (q = {...nv, dano: nv.dano * d, ponto: (nv.ponto || 0.5) * d}));
  } else if (!q) {
    const [r, h, d] = APERTO[id][n] || APERTO[id][0];
    // ponto: o dano na antena não passa pelo dano no jogador
    q = {...nv, react: nv.react * r, hit: Math.min(0.72, nv.hit * h), dano: nv.dano * d, ponto: (nv.ponto || 0.5) * d, teto: 60}; // teto: nenhum tiro sozinho tira mais que isso
    F.set(nv, q);
  }
  return q;
}
