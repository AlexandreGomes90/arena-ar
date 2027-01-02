// A luta com o Titã, só na missão dele. A vida é a mesma de antes, mas a armadura conta: tiro na cabeça tira 44% menos, e no peito, 26% menos.
// O resto do tempo a mais vem de ele lutar melhor.
// Ao perder cada quarto da vida, ele solta fumaça, corre para trás de uma peça alta e joga granada dali enquanto os soldados atacam.
// Nunca some, nunca fica sem levar dano e nunca apanha calado: se o jogador o vê, ele atira, mesmo correndo para se esconder ou avançando.
// Escondido, acompanha o jogador em volta da peça. Se mesmo assim for visto, desiste de se esconder e luta. Na sobrevivência, ele continua como era
import {V, eye} from '../jogo/base.js?v=24';
import {E, P, things, liga} from '../jogo/estado.js?v=24';
import {clear, push} from '../jogo/colisao.js?v=24';
import {tone, panTo} from '../jogo/som.js?v=24';
import {say} from '../jogo/interface.js?v=24';
import {smoke} from '../jogo/granadas.js?v=24';
import {passa} from '../jogo/inimigos.js?v=24';
import {hurtMe} from '../jogo/dano.js?v=24';
import {TX} from './textos.js?v=24';

export const TITA = {
  marcas: [0.75, 0.5, 0.25], // partes da vida em que ele se esconde
  reforco: [2, 3, 3], // soldados que entram em cada uma; no toque, no Veterano, um a menos
  menos: 1,
  escolta: [0, 1, 1, 1], // soldado comum ao lado dele, quando sai do esconderijo
  cabeca: 2.5 / 4.5, // capacete: 10 tiros de rifle em vez de 6
  peito: 1 / 1.35, // placa: 24 em vez de 18
  tiros: 10, // por rajada
  pausa: 0.6, // vezes a pausa entre rajadas
  cobra: 4, // segundos que ele vai atrás de quem o acertou sem ele ver, e a que velocidade
  vem: 2.6,
  // Vezes o dano da bala dele, por nível. Ele agora atira quase sempre que vê o jogador: cada bala precisa valer menos
  fere: {toque: [0.35, 0.25, 0.4], mouse: [0.3, 0.17, 0.23]},
  reage: 0.4, // vezes o tempo de reação do nível
  lembra: 2, // segundos sem ver o jogador até precisar reagir de novo
  tatica: 0.8, // o menos esperto que ele fica, seja qual for a patente
  granada: 0.35, // chance de trocar a rajada por uma granada, depois da primeira parte
  foge: 4, // m/s até o esconderijo
  fumaca: 3.5, // segundos
  esconde: 16, // no máximo, de cada vez
  minimo: 5, // se ninguém o achar
  aviso: 1, // investida: segundos de aviso, velocidade, dano, tempo parado depois e folga até a próxima
  corre: 4.8,
  pancada: 45,
  cadencia: 0.12, // segundos entre os tiros enquanto corre
  aberto: 0.9,
  folga: 5,
};

// ---- As partes da luta. Chamada por carreira.js a cada passo
E.car.tita = (J, m, dt, vivos, {spawn, barra, limite}) => {
  let b = J.chefe;
  if (!b) {
    if (J.wait > 0) return;
    b = J.chefe = spawn('chefe');
    if (!b) return;
    Object.assign(b, {ato: J.fase, marca: b.max * (TITA.marcas[J.fase] || 0), refugio: 0, toca: null, inv: null, proxInv: 0, proxG: 0, cobra: 0});
    J.wait = 5;
    tone(90, 50, 1.2, 'sawtooth', 0.12);
    return;
  }
  barra(0, b.hp / b.max);
  if (b.dead) return;
  const reforca = (chave, max, espera) => {
    if (!(J[chave] > 0) || J.wait > 0 || vivos >= max || !spawn(m.fila[J.n++ % m.fila.length])) return;
    J[chave]--;
    J.wait = espera;
  };
  if (J.ref > 0) reforca('ref', b.refugio > 0 ? 3 : Math.min(2, limite()), 1);
  if (b.refugio > 0) {
    b.refugio -= dt;
    // Os soldados caíram, ou o jogador chegou nele: sai do esconderijo e avança
    if (b.achado) b.refugio = 0;
    else if (!J.ref && vivos < 2 && b.refugio < TITA.esconde - TITA.minimo) b.refugio = Math.min(b.refugio, 0.8);
    if (b.refugio <= 0) {
      Object.assign(b, {refugio: 0, esc: 0, gt: 0, proxInv: 0, cool: Math.min(b.cool, 0.4), achado: false});
      J.escolta = TITA.escolta[J.fase];
      J.wait = 2;
      tone(90, 50, 1.2, 'sawtooth', 0.12);
    }
  } else if (!(J.ref > 0)) reforca('escolta', Math.min(2, limite()), 2);
  if (b.marca && b.hp <= b.marca) {
    J.fase++;
    Object.assign(b, {ato: J.fase, marca: b.max * (TITA.marcas[J.fase] || 0), refugio: TITA.esconde, toca: null, exposto: 0, chegou: 0, fuga: 0, achado: false, inv: null});
    J.ref = (J.ref || 0) + TITA.reforco[J.fase - 1] - (E.entrada !== 'mouse' && E.car.S.nivel === 2 ? TITA.menos : 0);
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

// De quantos pontos o jogador veria quem estivesse ali: onde ele está e a um passo para cada lado
function aVista(x, z, passo = 1.3) {
  const d = Math.hypot(x - P.p.x, z - P.p.z) || 1,
    lx = (z - P.p.z) / d,
    lz = -(x - P.p.x) / d;
  let n = 0;
  for (const k of [0, passo, -passo]) {
    const o = V(P.p.x + lx * k, 1.62, P.p.z + lz * k);
    if (clear(V(x, 1.65, z), o)) n++;
    if (clear(V(x, 0.9, z), o)) n++;
  }
  return n;
}
// Peça alta que o tapa inteiro, perto dele e longe do jogador
function esconderijo(b) {
  let melhor = null,
    bs = 1e9;
  for (const [x, z] of E.WP) {
    const d = Math.hypot(x - P.p.x, z - P.p.z),
      m = Math.hypot(x - b.p.x, z - b.p.z);
    let s = m * 0.5 + (d < 6 ? (6 - d) * 2 : 0) + (d > 14 ? 2 : 0) + Math.max(0, m - d + 1) * 1.5;
    if (s < bs) s += aVista(x, z) * 2.5;
    if (s < bs) {
      bs = s;
      melhor = V(x, 0, z);
    }
  }
  return melhor;
}
// O jogador deu a volta: desliza em torno da peça, para o ponto tapado mais próximo que dá para alcançar em linha reta
function desliza(b) {
  for (const r of [0.6, 1.1, 1.7, 2.4, 3.2]) {
    let melhor = null,
      bs = 1;
    for (let i = 0; i < 12; i++) {
      const q = V(b.p.x + Math.cos(i * 0.5236) * r, 0, b.p.z + Math.sin(i * 0.5236) * r),
        x = q.x,
        z = q.z;
      push(q, 0.3, true);
      if (Math.hypot(q.x - x, q.z - z) > 0.05 || Math.hypot(x - P.p.x, z - P.p.z) < 2.5) continue;
      const n = aVista(x, z, 0.8);
      if (n < bs && passa([b.p.x, b.p.z], [x, z])) {
        bs = n;
        melhor = q;
      }
    }
    if (melhor) return melhor;
  }
  return null;
}

// ---- O que muda no corpo dele. Chamado por inimigos.js e dano.js
export const luta = b => b.tipo === 'chefe' && b.ato !== undefined;
let fraco = null;
liga.tita = {
  luta,
  T: TITA,
  tipo(t) {
    const f = TITA.fere[E.entrada === 'mouse' ? 'mouse' : 'toque'][E.car.S.nivel] ?? 1;
    if (!fraco || fraco.f !== f) fraco = {...t, dano: t.dano * f, f};
    return fraco;
  },
  dano: (b, d, cab, parte, src) => (src !== 'tiro' ? d : cab ? d * TITA.cabeca : parte === 'tronco' ? d * TITA.peito : d),
  // Corre para a peça e fica atrás dela, sempre do lado de lá. Visto, atira de volta (inimigos.js); visto por muito tempo, sai e luta
  refugia(b, dt) {
    b.esc = Math.max(b.esc, 0.3);
    b.inv = null;
    if (!b.toca) {
      b.toca = esconderijo(b);
      b.go = b.rota = null;
      b.gt = b.olha = 0;
    }
    const la = Math.hypot(b.toca.x - b.p.x, b.toca.z - b.p.z) < 0.5;
    b.fuga = la ? 0 : (b.fuga || 0) + dt;
    if (la && (b.olha = (b.olha || 0) - dt) <= 0) {
      b.olha = 0.2;
      if (aVista(b.p.x, b.p.z, 0.8)) {
        const q = desliza(b);
        if (q) {
          b.toca = q;
          b.go = b.rota = null;
          b.gt = 0;
        }
      }
    }
    if (clear(eye(b), P.p)) b.exposto = (b.exposto || 0) + (la ? dt : b.fuga > 3 ? dt : 0);
    else {
      b.chegou = (b.chegou || 0) + dt;
      b.exposto = Math.max(0, b.exposto - dt);
    }
    if (b.exposto > 0.8) b.achado = true;
  },
  // Levou tiro sem ver o jogador: a armadura sobra de peça fina. Não espera calado: larga o esconderijo e vai atrás dele
  cobra(b) {
    // Fumaça no meio, ou o próprio tiro que o fez recuar: não conta
    if (clear(eye(b), P.p) || b.refugio > TITA.esconde - 0.6) return;
    if (b.refugio > 0) b.achado = true;
    b.cobra = E.time + TITA.cobra;
    b.esc = 0;
    b.see = Math.max(b.see, 1);
    b.viuEm = E.time; // já sabe onde ele está: atira assim que o vir
    b.cool = Math.min(b.cool, 0);
    b.go = b.rota = null;
    b.gt = 0;
  },
  destino: b => b.cobra > E.time && !(b.refugio > 0) ? (clear(eye(b), P.p) && Math.hypot(P.p.x - b.p.x, P.p.z - b.p.z) < 1.6 ? null : V(P.p.x, 0, P.p.z)) : (b.toca && Math.hypot(b.toca.x - b.p.x, b.toca.z - b.p.z) > 0.35 ? b.toca : null),
  // Do esconderijo, uma granada por cima de vez em quando
  porCima(b, dist) {
    if (!(b.refugio > 0) || b.chegou < 1.2 || clear(eye(b), P.p) || dist < 4 || dist > 11 || P.dead || E.time < b.proxG || things.some(o => o.k === 'gb')) return false;
    b.proxG = E.time + 5.5;
    return true;
  },
  // Investida: para, avisa e corre em linha reta até onde o jogador estava. Um passo de lado escapa, e depois ele fica aberto
  investe(b, dt, dist, ve) {
    const q = b.inv;
    if (!q) {
      if (!ve || b.cool > 0 || b.rest || b.arr || b.born > 0 || b.refugio > 0 || dist < 3.5 || dist > 12 || E.time < b.proxInv || !passa([b.p.x, b.p.z], [P.p.x, P.p.z])) return false;
      b.esc = 0;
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
    b.cool = 0; // levantou, atira
    return false;
  },
};
