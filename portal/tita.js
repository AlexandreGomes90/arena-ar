// A luta com o Titã, só na missão dele. A vida é a mesma de antes, mas a armadura conta: tiro na cabeça tira 44% menos, e no peito, 26% menos.
// O resto do tempo a mais vem de ele lutar melhor.
// Ao perder cada quarto da vida, ele solta fumaça, corre para trás de uma peça alta e joga granada dali enquanto os soldados atacam.
// Nunca some nem fica sem levar dano: dá para achar e acertar. Na sobrevivência, ele continua como era
import {V, eye} from '../jogo/base.js?v=24';
import {E, P, things, liga} from '../jogo/estado.js?v=24';
import {clear} from '../jogo/colisao.js?v=24';
import {tone, panTo} from '../jogo/som.js?v=24';
import {say} from '../jogo/interface.js?v=24';
import {smoke} from '../jogo/granadas.js?v=24';
import {passa} from '../jogo/inimigos.js?v=24';
import {hurtMe} from '../jogo/dano.js?v=24';
import {TX} from './textos.js?v=24';

export const TITA = {
  marcas: [0.75, 0.5, 0.25], // partes da vida em que ele se esconde
  reforco: [2, 2, 3], // soldados que entram em cada uma
  escolta: [0, 1, 1, 1], // soldado comum ao lado dele, quando sai do esconderijo
  cabeca: 2.5 / 4.5, // capacete: 10 tiros de rifle em vez de 6
  peito: 1 / 1.35, // placa: 24 em vez de 18
  tiros: 12, // por rajada
  pausa: 0.6, // vezes a pausa entre rajadas
  reage: 0.4, // vezes o tempo de reação do nível
  tatica: 0.8, // o menos esperto que ele fica, seja qual for a patente
  granada: 0.35, // chance de trocar a rajada por uma granada, depois da primeira parte
  foge: 4, // m/s até o esconderijo
  fumaca: 3.5, // segundos
  esconde: 16, // no máximo, de cada vez
  aviso: 1, // investida: segundos de aviso, velocidade, dano, tempo parado depois e folga até a próxima
  corre: 4.8,
  pancada: 45,
  aberto: 1.6,
  folga: 5,
};

// ---- As partes da luta. Chamada por carreira.js a cada passo
E.car.tita = (J, m, dt, vivos, {spawn, barra, limite}) => {
  let b = J.chefe;
  if (!b) {
    if (J.wait > 0) return;
    b = J.chefe = spawn('chefe');
    if (!b) return;
    Object.assign(b, {ato: J.fase, marca: b.max * (TITA.marcas[J.fase] || 0), refugio: 0, toca: null, inv: null, proxInv: 0, proxG: 0});
    J.wait = 5;
    tone(90, 50, 1.2, 'sawtooth', 0.12);
    return;
  }
  barra(0, b.hp / b.max);
  if (b.dead) return;
  const reforca = (chave, max, espera) => {
    if (!(J[chave] > 0) || J.wait > 0 || vivos >= Math.min(max, limite()) || !spawn(m.fila[J.n++ % m.fila.length])) return;
    J[chave]--;
    J.wait = espera;
  };
  if (b.refugio > 0) {
    b.refugio -= dt;
    reforca('ref', 3, 1);
    // Os soldados caíram, ou o jogador chegou nele: sai do esconderijo e avança
    if (b.achado) b.refugio = 0;
    else if (!J.ref && vivos < 2) b.refugio = Math.min(b.refugio, 0.8);
    if (b.refugio <= 0) {
      Object.assign(b, {refugio: 0, esc: 0, gt: 0, proxInv: 0, cool: 0.4, achado: false});
      J.ref = 0;
      J.escolta = TITA.escolta[J.fase];
      J.wait = 2;
      tone(90, 50, 1.2, 'sawtooth', 0.12);
    }
  } else reforca('escolta', 2, 2);
  if (b.marca && b.hp <= b.marca) {
    J.fase++;
    Object.assign(b, {ato: J.fase, marca: b.max * (TITA.marcas[J.fase] || 0), refugio: TITA.esconde, toca: null, exposto: 0, chegou: 0, achado: false, inv: null});
    J.ref = (J.ref || 0) + TITA.reforco[J.fase - 1];
    J.wait = 0.8;
    // Entre os dois, mas nunca em cima do jogador: de perto, a nuvem tapava a tela inteira
    const d = Math.hypot(P.p.x - b.p.x, P.p.z - b.p.z) || 1,
      k = Math.max(d - 0.9, 3.6) / d,
      n = smoke(V(P.p.x + (b.p.x - P.p.x) * k, 0.9, P.p.z + (b.p.z - P.p.z) * k));
    n.t = n.max = TITA.fumaca;
    n.R = 1.6;
    say(TX.reforcos, 1.8);
  }
};

// Peça alta que o tapa inteiro, mesmo se o jogador der um passo para o lado
function esconderijo(b) {
  let melhor = null,
    bs = 1e9;
  for (const w of E.WP) {
    const d = Math.hypot(w[0] - P.p.x, w[1] - P.p.z) || 1,
      m = Math.hypot(w[0] - b.p.x, w[1] - b.p.z),
      x = (w[1] - P.p.z) / d,
      z = -(w[0] - P.p.x) / d;
    let s = m * 0.5 + (d < 6 ? (6 - d) * 2 : 0) + (d > 14 ? 2 : 0) + Math.max(0, m - d + 1) * 1.5;
    for (const k of [0, 1.3, -1.3]) for (const y of [1.65, 0.9]) if (s < bs && clear(V(w[0], y, w[1]), V(P.p.x + x * k, 1.62, P.p.z + z * k))) s += 2.5;
    if (s < bs) {
      bs = s;
      melhor = w;
    }
  }
  return melhor && V(melhor[0], 0, melhor[1]);
}

// ---- O que muda no corpo dele. Chamado por inimigos.js e dano.js
export const luta = b => b.tipo === 'chefe' && b.ato !== undefined;
liga.tita = {
  luta,
  T: TITA,
  dano: (b, d, cab, parte, src) => (src !== 'tiro' ? d : cab ? d * TITA.cabeca : parte === 'tronco' ? d * TITA.peito : d),
  // Escondido: fica no lugar, sem atirar. Visto de longe, troca de esconderijo; com o jogador perto, sai e luta
  refugia(b, dt, dist) {
    b.esc = Math.max(b.esc, 0.3);
    b.rest = b.mira = 0;
    b.inv = null;
    if (clear(eye(b), P.p)) {
      b.exposto = b.chegou > 1 ? (b.exposto || 0) + dt : 0;
      if (b.exposto > 0.5) {
        if (dist < 6) b.achado = true;
        else Object.assign(b, {toca: null, exposto: 0, chegou: 0});
      }
    } else {
      b.chegou = (b.chegou || 0) + dt;
      b.exposto = 0;
    }
    if (!b.toca) {
      b.toca = esconderijo(b);
      b.go = b.rota = null;
      b.gt = 0;
    }
  },
  destino: b => (b.toca && Math.hypot(b.toca.x - b.p.x, b.toca.z - b.p.z) > 0.35 ? b.toca : null),
  // Do esconderijo, uma granada por cima de vez em quando
  porCima(b, dist) {
    if (!(b.refugio > 0) || b.chegou < 1.2 || dist < 4 || dist > 11 || P.dead || E.time < b.proxG || things.some(o => o.k === 'gb')) return false;
    b.proxG = E.time + 5.5;
    return true;
  },
  // Investida: para, avisa e corre em linha reta até onde o jogador estava. Um passo de lado escapa, e depois ele fica aberto
  investe(b, dt, dist, ve) {
    const q = b.inv;
    if (!q) {
      if (!ve || b.cool > 0 || b.rest || b.arr || b.born > 0 || b.esc > 0 || dist < 3.5 || dist > 12 || E.time < b.proxInv || !passa([b.p.x, b.p.z], [P.p.x, P.p.z])) return false;
      b.inv = {f: 0, t: TITA.aviso, go: null, v: 0, low: 0.9};
      say(TX.investida, 1.1);
      tone(70, 190, TITA.aviso, 'sawtooth', 0.14, panTo(b.p));
      return true;
    }
    q.t -= dt;
    if (P.dead || b.blind || (!ve && q.f === 0)) q.f = 3;
    // Escolhe o rumo um pouco antes de sair: quem já está saindo da frente escapa
    if (q.f === 0 && !q.rumo && q.t <= 0.4) {
      const f = V(P.p.x - b.p.x, 0, P.p.z - b.p.z).normalize();
      q.rumo = V(P.p.x + f.x * 1.2, 0, P.p.z + f.z * 1.2);
    }
    if (q.f === 0 && q.t <= 0) {
      Object.assign(q, {f: 1, t: 2.2, v: TITA.corre, low: 0, go: q.rumo});
    } else if (q.f === 1) {
      const bateu = dist < 1.6 && clear(V(b.p.x, 1.1, b.p.z), P.p);
      if (bateu) hurtMe(TITA.pancada, b.p);
      // Chegou, bateu ou ficou preso em uma peça
      if (bateu || q.t <= 0 || Math.hypot(q.go.x - b.p.x, q.go.z - b.p.z) < 0.4) Object.assign(q, {f: 2, t: TITA.aberto, go: null, v: 0, low: 1.2});
    } else if (q.f === 2 && q.t <= 0) q.f = 3;
    if (q.f < 3) return true;
    b.inv = null;
    b.proxInv = E.time + TITA.folga;
    b.cool = 0.5;
    return false;
  },
};
