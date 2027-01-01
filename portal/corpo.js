// O corpo do jogador no portal: andar, correr, agachar, pular e deslizar, com colisão que leva a altura em conta.
// A resposta ao comando vem na hora; o peso aparece depois dela (joelho na queda, arma que atrasa, passo que pesa)
import {$, clamp, eye, chest} from '../jogo/base.js?v=24';
import {E, P, things, bots, liga} from '../jogo/estado.js?v=24';
import {C} from '../jogo/ajustes.js?v=24';
import {L, B} from '../jogo/cena.js?v=24';
import {clear} from '../jogo/colisao.js?v=24';
import {shoot} from '../jogo/armas.js?v=24';
import {tone} from '../jogo/som.js?v=24';
import {passo} from '../jogo/efeitos.js?v=24';
import {TX} from './textos.js?v=24';

const EM_PE = 1.62, // altura dos olhos, em metros
  BAIXO = 0.8, // agachado: a mureta (0,88 m) cobre a cabeça
  SOBE = 1.3, // peça mais alta que isto é sempre parede
  ALCANCA = 0.36, // no pulo, sobe na peça que passa do pé até esta altura
  PULO = 4.15, // m/s na saída: 0,7 m de altura, 0,67 s no ar
  PESO = 12.3,
  CORRE = 1.6,
  LENTO = 0.52,
  RAIO = 0.28;
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
export const quer = {corre: false, baixo: false}; // o que os botões e as teclas pedem
export const corpo = {h: 0, vh: 0, baixo: 0, corre: 0, ar: false, desliza: 0, x: 0, z: 0, v: 0, joelho: 0};
let vj = 0, // velocidade do joelho
  pediuPulo = 0,
  solo = 0, // tempo desde que saiu do chão: dá para pular um instante depois da beira
  desceu = 0, // acabou de sair de cima de uma peça
  dx = 0,
  dz = 0,
  cansa = 0,
  apertou = 0, // direcional no limite
  tiro = 0,
  ultimo = null;
const mola = e => e * e * (3 - 2 * e);

export function zera() {
  Object.assign(corpo, {h: 0, vh: 0, baixo: 0, corre: 0, ar: false, desliza: 0, x: 0, z: 0, v: 0, joelho: 0});
  vj = pediuPulo = solo = desceu = cansa = apertou = tiro = 0;
  baixa(false);
  quer.corre = false;
}
export function baixa(v) {
  if (quer.baixo === v) return;
  quer.baixo = v;
  const b = $('agacha');
  if (b) b.setAttribute('aria-pressed', v);
}
// Agachar: correndo, vira deslize
export function agacha(v = !quer.baixo) {
  if (P.dead) return;
  if (v && !quer.baixo && !corpo.ar && !cansa && corpo.corre > 0.6) {
    const l = Math.hypot(corpo.x, corpo.z) || 1;
    corpo.desliza = 1;
    dx = corpo.x / l;
    dz = corpo.z / l;
    cansa = 1.1;
    tone(900, 260, 0.5, '', 0.16, 0, true);
    passo(0.22);
    aprendeu('agachar');
  } else if (v !== quer.baixo) tone(v ? 420 : 300, v ? 220 : 480, 0.09, '', 0.035, 0, true);
  baixa(v);
  if (v) aprendeu('agachar');
}
// Pular: o pedido vale por um instante, para não perder o aperto dado pouco antes de tocar o chão
export function pula() {
  if (P.dead) return;
  if (quer.baixo && !corpo.desliza) return agacha(false); // agachado, o primeiro aperto levanta
  pediuPulo = 0.14;
}
// Altura do chão embaixo dele: o piso ou o topo da peça baixa em que está
function chao(x, z, ate) {
  let h = 0;
  for (const b of B) {
    if (b[4] > SOBE || b[4] > ate || b[4] <= h) continue;
    const a = x - clamp(x, b[0], b[3]),
      c = z - clamp(z, b[2], b[5]);
    if (a * a + c * c < 0.16 * 0.16) h = b[4];
  }
  return h;
}
// Paredes: só conta o que está na altura do corpo
function parede(p, passa, dt) {
  for (let k = 0; k < 2; k++)
    for (const b of B) {
      if (b[1] > corpo.h + 1.75 || (b[4] <= SOBE && b[4] <= corpo.h + passa)) continue;
      const nx = clamp(p.x, b[0], b[3]),
        nz = clamp(p.z, b[2], b[5]);
      let X = p.x - nx,
        Z = p.z - nz,
        l = Math.hypot(X, Z);
      if (l >= RAIO) continue;
      if (l < 1e-5) {
        const e = [[p.x - b[0], -1, 0], [b[3] - p.x, 1, 0], [p.z - b[2], 0, -1], [b[5] - p.z, 0, 1]].sort((a, c) => a[0] - c[0])[0];
        p.x += e[1] * (e[0] + RAIO);
        p.z += e[2] * (e[0] + RAIO);
        continue;
      }
      // Acabou de descer desta peça: afasta aos poucos, sem tranco
      const f = desceu > 0 && b[4] <= SOBE ? Math.min(RAIO - l, 2.2 * dt) : RAIO - l;
      p.x += (X / l) * f;
      p.z += (Z / l) * f;
    }
  p.x = clamp(p.x, L.x0 + 0.4, L.x1 - 0.4);
  p.z = clamp(p.z, L.z0 + 0.4, L.z1 - 0.4);
}
// Parado ou andando, com quanto de firmeza a arma atira: espalhamento a mais (fixo) e multiplicador
export const firmeza = () => (corpo.ar ? {k: 2.4, mais: 0.022} : corpo.desliza ? {k: 1.5, mais: 0.006} : {k: 1 - 0.38 * corpo.baixo, mais: 0});

liga.anda = dt => {
  if (E.mode !== 'sala' || !E.lugar) return false;
  // Mudou de lugar de uma vez (nova partida, voltou da queda): começa em pé e parado
  if (!ultimo || Math.hypot(P.p.x - ultimo.x, P.p.z - ultimo.z) > 1.2) {
    zera();
    corpo.h = chao(P.p.x, P.p.z, SOBE);
    ultimo = null;
  }
  const mx = E.mv.x,
    my = E.mv.y,
    m = Math.hypot(mx, my),
    ocupado = E.firing || E.aimOn || E.aim || E.nade || E.escolha || tiro > 0,
    base = C.andar * E.mod.andar * 2.15;
  cansa = Math.max(0, cansa - dt);
  desceu = Math.max(0, desceu - dt);
  // Correr: só para a frente. No toque, direcional no limite; no teclado, Shift
  const frente = m > 0.5 && my < -0.55 * m;
  apertou = E.entrada === 'toque' && m > 0.985 && my < -0.8 ? apertou + dt : 0;
  const corre = frente && !ocupado && !corpo.desliza && (E.entrada === 'toque' ? apertou > 0.1 : quer.corre);
  if (corre && quer.baixo && !corpo.ar) baixa(false); // correr levanta
  // A arma desce para correr e volta mais rápido ainda: atirar não pode esperar
  corpo.corre = clamp(corpo.corre + (corre && !corpo.ar ? dt / 0.16 : corre ? 0 : -dt / 0.09), 0, 1);
  if (corpo.corre > 0.95) aprendeu('correr');
  // Agachar e levantar
  const alvo = quer.baixo ? 1 : 0;
  corpo.baixo = clamp(corpo.baixo + Math.sign(alvo - corpo.baixo) * Math.min(Math.abs(alvo - corpo.baixo), dt / (alvo ? 0.17 : 0.2)), 0, 1);
  // Velocidade no chão
  const s = Math.sin(P.yaw),
    c = Math.cos(P.yaw);
  let vx = (mx * c + my * s) * base,
    vz = (-mx * s + my * c) * base;
  const k = (corre ? CORRE : 1) * (1 - (1 - LENTO) * corpo.baixo);
  vx *= k;
  vz *= k;
  if (corpo.desliza > 0) {
    corpo.desliza = Math.max(0, corpo.desliza - dt / 0.62);
    const v = base * (0.7 + 1.35 * corpo.desliza);
    vx = dx * v;
    vz = dz * v;
    if (!quer.baixo) corpo.desliza = 0;
  }
  const r = 1 - Math.exp(-dt * (corpo.ar ? 3.2 : corpo.desliza ? 30 : m < 0.1 ? 20 : 24));
  corpo.x += (vx - corpo.x) * r;
  corpo.z += (vz - corpo.z) * r;
  const ax = P.p.x,
    az = P.p.z;
  P.p.x += corpo.x * dt;
  P.p.z += corpo.z * dt;
  // Pulo e queda
  solo = corpo.ar ? solo + dt : 0;
  if (pediuPulo > 0) {
    if (!corpo.ar || (solo < 0.1 && corpo.vh <= 0)) {
      corpo.ar = true;
      corpo.vh = PULO;
      corpo.desliza = pediuPulo = 0;
      solo = 1;
      baixa(false);
      passo(0.2);
      tone(300, 620, 0.1, '', 0.05, 0, true);
      aprendeu('pular');
    } else pediuPulo -= dt;
  }
  const passa = corpo.ar ? ALCANCA : 0.05;
  parede(P.p, passa, dt);
  const piso = chao(P.p.x, P.p.z, corpo.h + passa);
  if (corpo.ar) {
    corpo.vh -= PESO * dt;
    if (piso > corpo.h + 0.02) {
      // Passando por cima da borda: o pé sobe até o topo, sem salto na imagem
      corpo.h = Math.min(piso, corpo.h + 3.6 * dt);
      corpo.vh = Math.max(corpo.vh, 0);
      if (corpo.h === piso && corpo.vh === 0) pousa(piso);
    } else {
      corpo.h += corpo.vh * dt;
      if (corpo.h <= piso + 0.02 && corpo.vh <= 0) pousa(piso);
    }
  } else if (piso < corpo.h - 0.06) {
    corpo.ar = true;
    corpo.vh = 0;
    solo = 0;
    desceu = 0.35;
  } else corpo.h = piso;
  // Joelho: cede na queda e volta
  vj += (-corpo.joelho * 150 - vj * 20) * dt;
  corpo.joelho += vj * dt;
  // Passos: mais longos e fortes correndo, curtos e baixos agachado
  const andou = Math.hypot(P.p.x - ax, P.p.z - az);
  corpo.v = andou / dt;
  if (!corpo.ar && !corpo.desliza) {
    P.passo = (P.passo || 0) + andou;
    P.andou = ((P.andou || 0) + andou * (1.25 / (1.25 + 0.55 * corpo.corre))) % 2500;
    if (P.passo > 1.25 + 0.55 * corpo.corre - 0.3 * corpo.baixo) {
      P.passo = 0;
      passo(0.14 + 0.2 * corpo.corre - 0.1 * corpo.baixo);
      if (corpo.corre > 0.5) tone(95, 55, 0.07, 'sine', 0.05);
    }
  }
  const ginga = calmo.matches || corpo.ar ? 0 : Math.abs(Math.sin((P.andou * Math.PI) / 1.25)) * 0.022 * corpo.corre;
  // A imagem acompanha sem salto, mesmo caindo e agachando ao mesmo tempo
  const y = clamp(corpo.h + EM_PE - (EM_PE - BAIXO) * mola(corpo.baixo) + corpo.joelho - ginga, 0.35, L.top - 0.2);
  P.p.y = ultimo && ultimo.y !== undefined ? ultimo.y + clamp(y - ultimo.y, -7 * dt, 7 * dt) : y;
  ultimo = {x: P.p.x, z: P.p.z, y: P.p.y};
  // Clique curto enquanto corria: o tiro sai assim que a arma sobe
  if (tiro > 0 && (tiro -= dt) > 0 && corpo.corre < 0.35 && !E.firing) {
    tiro = 0;
    P.trig = true;
    shoot();
  }
  licao(dt);
  return true;
};
function pousa(h) {
  const v = -corpo.vh;
  corpo.h = h;
  corpo.vh = 0;
  corpo.ar = false;
  if (v < 0.8) return;
  vj -= Math.min(5, v) * 0.95;
  P.passo = 0;
  passo(0.12 + 0.07 * v);
  setTimeout(() => passo(0.05 + 0.05 * v), 45); // o outro pé
  tone(120, 48, 0.11, 'sine', 0.03 * v);
}
// Correndo, a arma está abaixada: só atira depois de subir
liga.pronta = () => {
  if (corpo.corre < 0.35) return true;
  if (E.entrada === 'mouse') tiro = 0.25;
  return false;
};
liga.firmeza = firmeza;
// O que a arma na mão precisa saber
liga.passada = () => {
  const s = Math.sin(P.yaw),
    c = Math.cos(P.yaw),
    b = C.andar * E.mod.andar * 2.15 || 1;
  return {x: (corpo.x * c - corpo.z * s) / b, z: (corpo.x * s + corpo.z * c) / b, fase: P.andou || 0, corre: corpo.corre, baixo: corpo.baixo, vh: corpo.vh, ar: corpo.ar, desliza: corpo.desliza};
};

// ---- Ensina cada movimento, um por vez, no capítulo 1. Só quem fez aprendeu: quem não fez vê de novo depois.
// Nunca no meio da luta nem por cima de outro aviso, e agachar e pular só ao lado de uma cobertura que sirva para isso
const PASSOS = ['correr', 'agachar', 'pular'],
  CALMA = 1.2, // segundos sem inimigo à vista antes de falar
  DURA = 7, // na tela, no máximo, de cada vez
  PARA = 0.4, // segundos ao lado da cobertura: quem só passa por ela não recebe um aviso que pisca
  VEZES = 2, // lidas por missão
  TENTA = 4; // aparições por missão, contando as que saíram cedo porque veio alguém
let aula = null;
const GUARDA = 'visor-movimento', // a chave antiga, visor-corpo, contava como aprendido o que a pessoa só tinha visto
  sabe = v => {
    try {
      if (v === undefined) return (localStorage.getItem(GUARDA) || '').split(',').filter(Boolean);
      localStorage.setItem(GUARDA, v.join(','));
    } catch (e) {}
    return v || [];
  };
// Peça baixa e comprida à frente, a até tantos metros
function cobertura(ate, teto, lado) {
  const fx = -Math.sin(P.yaw),
    fz = -Math.cos(P.yaw);
  return B.some(b => {
    if (b[1] > 0.3 || b[4] < 0.75 || b[4] > teto || Math.max(b[3] - b[0], b[5] - b[2]) < 1.2) return false;
    const x = clamp(P.p.x, b[0], b[3]) - P.p.x,
      z = clamp(P.p.z, b[2], b[5]) - P.p.z,
      d = Math.hypot(x, z);
    return d < ate && (lado || d < 0.5 || (x * fx + z * fz) / d > 0.5);
  });
}
const ONDE = {
  correr: () => true,
  // ja: o aviso está na tela. Aí basta continuar por perto, mesmo olhando para outro lado
  agachar: ja => cobertura(ja ? 3.4 : 1.8, SOBE, ja),
  pular: ja => !corpo.ar && !quer.baixo && cobertura(ja ? 3.4 : 1.8, 0.95, ja), // mureta: dá para passar por cima
};
// Ninguém à vista, nada vindo, nenhum tiro há pouco e nenhum outro aviso na tela
const quieto = () =>
  !P.dead &&
  !E.firing &&
  !E.aim &&
  !E.nade &&
  E.time - (P.last || -9) > 3 &&
  !(+$('msg').style.opacity > 0) &&
  !things.some(o => o.k === 'gb') &&
  !bots.some(b => !b.off && !b.dead && !b.fora && (Math.hypot(b.p.x - P.p.x, b.p.z - P.p.z) < (aula.qual ? 4 : 7) || clear(P.p, eye(b)) || clear(P.p, chest(b))));
function licao(dt) {
  const e = $('licao'),
    m = E.car.on && !E.car.sobrevive && !E.car.fim && E.car.m;
  if (!m || (m.cap || 1) !== 1) {
    aula = null;
    if (!e.hidden) e.hidden = true;
    return;
  }
  if (!aula || aula.m !== m.id) {
    aula = {m: m.id, t: 5, qual: '', feitos: sabe(), ok: 0, calma: 0, vezes: {}, tentou: {}, perto: {}};
    e.hidden = true;
  }
  if (aula.ok) {
    if ((aula.ok -= dt) > 0 && !(+$('msg').style.opacity > 0)) return;
    return some(4);
  }
  if (!aula.qual && PASSOS.every(k => aula.feitos.includes(k))) return;
  const bom = quieto();
  aula.calma = bom ? aula.calma + dt : 0;
  aula.t -= dt;
  if (aula.qual) {
    // Apareceu alguém, veio outro aviso ou a mureta ficou para trás: sai da frente na hora
    if (!bom || !ONDE[aula.qual](true)) return some(5);
    if (aula.t <= 0) return some(6);
    return;
  }
  const faltam = PASSOS.filter(k => !aula.feitos.includes(k));
  for (const k of faltam) aula.perto[k] = ONDE[k](false) ? (aula.perto[k] || 0) + dt : 0;
  if (aula.t > 0 || aula.calma < CALMA || (!$('teclas').hidden && E.entrada === 'mouse')) return;
  // O menos visto primeiro: quem ignora um aviso não deixa de receber os outros. Agachar e pular passam na frente, porque dependem do lugar
  const n = k => (aula.tentou[k] || 0) + (k === 'correr' ? 1.5 : 0),
    q = faltam.filter(k => (aula.vezes[k] || 0) < VEZES && (aula.tentou[k] || 0) < TENTA && aula.perto[k] >= (k === 'correr' ? 0 : PARA)).sort((a, b) => n(a) - n(b))[0];
  if (!q) return;
  aula.tentou[q] = (aula.tentou[q] || 0) + 1;
  aula.qual = q;
  aula.t = DURA;
  aula.desde = E.time;
  e.innerHTML = TX.licao[q][E.entrada === 'mouse' ? 0 : 1];
  e.className = '';
  e.hidden = false;
}
// Some da tela. Só conta como vista quando deu tempo de ler
function some(espera) {
  if (aula.qual && E.time - aula.desde > 2.5) aula.vezes[aula.qual] = (aula.vezes[aula.qual] || 0) + 1;
  aula.qual = '';
  aula.ok = 0;
  aula.t = espera;
  $('licao').hidden = true;
}
function aprendeu(k) {
  if (!aula) return;
  if (!aula.feitos.includes(k)) {
    aula.feitos.push(k);
    sabe(aula.feitos);
  }
  if (aula.qual === k && !aula.ok) {
    aula.ok = 0.7;
    $('licao').className = 'ok';
  }
}
