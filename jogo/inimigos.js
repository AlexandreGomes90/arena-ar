// Chegada, movimento e tiro dos inimigos
import * as T from 'three';
import {clarao} from '../cenario.js?v=24';
import {ADD} from '../fp/fp.js?v=24';
import {PERTO} from '../campo.js?v=24';
import {$, V, clamp, eye, rnd} from './base.js?v=24';
import {E, P, things, bots, xr, liga} from './estado.js?v=24';
import {C, ARM, S, TIPO, DUEL0} from './ajustes.js?v=24';
import {REACAO} from './aparencia.js?v=24';
import {TX} from './textos.js?v=24';
import {scene, cam, proj, B} from './cena.js?v=24';
import {tone, panTo, toca} from './som.js?v=24';
import {clear, sees, push, wallDist} from './colisao.js?v=24';
import {casca, furo} from './lugares.js?v=24';
import {say} from './interface.js?v=24';
import {tracer, bang, part, smokeT, glowT, passo, batida} from './efeitos.js?v=24';
import {kit} from './modelos.js?v=24';
import {M} from './carga.js?v=24';
import {stepFoe} from './reconhecimento.js?v=24';
import {boom, nadeBody} from './granadas.js?v=24';
import {hurtMe, hurtBot} from './dano.js?v=24';
import {aviso, luz, campo, corB} from './ambiente.js?v=24';
import {ponto, alvoPonto, ferePonto} from './ponto.js?v=24';

for (const tipo of ['assalto', 'invasor', 'atirador', 'chefe', 'granadeiro']) {
  const t = TIPO[tipo],
    el = document.createElement('div');
  el.className = 'tag';
  el.innerHTML = '<i><b></b></i><span></span>';
  $('tags').append(el);
  // Assalto e invasor também fazem a dupla de elite: a armadura dela fica guardada no corpo deles
  const elite = Object.values(TIPO).some(q => q.base === tipo),
    g = kit({cor: t.cor, luz: t.luz, k: t.k || 1, pecas: M[t.pecas || (elite && 'elite')] || null, guardada: elite, mascara: REACAO.mascara});
  scene.add(g);
  g.arm('AR_3');
  g.visible = false;
  bots.push({
    tipo,
    n: t.n,
    hk: t.k || 1,
    g,
    p: V(),
    v: V(),
    yaw: Math.PI,
    hp: t.hp,
    max: t.hp,
    dead: 1,
    off: true,
    blind: 0,
    see: 0,
    cool: 1,
    el,
    st: '',
  });
}
// Troca o papel de um corpo: o comum vira elite e, no fim da missão, volta
const veste = (b, tipo) => {
  const t = TIPO[tipo];
  Object.assign(b, {tipo, n: t.n, resto: 0});
  b.g.veste(!!t.pecas);
  if (t.tinta !== undefined && M[t.pecas]) b.g.tinge(t.tinta, t.luz);
};
// calma: só quando ninguém deles está à vista, nem caído. Devolve se já trocou
export const despe = calma => {
  if (calma && ai.some(b => TIPO[b.tipo].base && !b.off)) return false;
  ai.forEach(b => TIPO[b.tipo].base && veste(b, TIPO[b.tipo].base));
  return true;
};
// Só entram quando uma missão chama
const SO_CARREIRA = ['chefe', 'granadeiro'];
// Distância de combate: na câmera, cada tipo ocupa uma parte do espaço que o lugar tem. Sem câmera, vale a faixa fixa
// No portal: um avança, outro segura a posição, outro atira de longe
const COMBATE = {invasor: [2.4, 4], assalto: [4.5, 7.5], granadeiro: [6, 10], atirador: [8, 13], chefe: [3.5, 7]};
function alcanceDe(t) {
  if (E.semCamera && E.lugar && E.mode === 'sala') return COMBATE[t.base] || Object.entries(COMBATE).find(([k]) => TIPO[k] === t)?.[1] || t.faixa;
  if (!xr.on) return t.faixa;
  const {perto: p, alcance: a} = campo.perfil,
    k = Math.max(0, a - p),
    m = campo.perfil.tipo === 'aberto' ? 0 : 0.5; // fora de área aberta, só a metade do fundo: perto demais, ele não cabe na tela
  return [p + k * (m + (1 - m) * t.zona[0]), p + k * (m + (1 - m) * t.zona[1])];
}
// Chegada: em lugar pequeno, sempre do ponto mais fundo; em lugar aberto, ora de longe, ora na distância de combate
function chegada(t) {
  const [a, b] = alcanceDe(t);
  if (!xr.on) return (a + b) / 2;
  const q = campo.perfil;
  return q.tipo === 'pequeno' || (q.tipo === 'aberto' && Math.random() < 0.4)
    ? q.alcance
    : a + Math.random() * (b - a);
}
// ---- Chegada no portal. Não é a distância de combate (faixa, em TIPO): ele entra longe, escondido, e vem andando até ela.
// Metros que cada tipo prefere ao entrar: o invasor já vem de mais perto, o atirador fica no fundo
const ENTRA = {invasor: 10, assalto: 11.5, granadeiro: 12, atirador: 14},
  LONGE = 9, // a maioria entra daqui para trás
  MINIMO = 6; // ninguém entra mais perto que isto
const ultimas = []; // as chegadas mais recentes, da última para a primeira
let grade = [],
  gradeDe = null,
  espera = 0; // desde quando só sobra o canto de onde veio o último
// Pontos de meio em meio metro, para caber alguém atrás de carro, caixa e pilar
function pontos() {
  if (gradeDe === E.WP) return grade;
  gradeDe = E.WP;
  ultimas.length = 0;
  const L = E.lugar.h.L;
  grade = [];
  for (let x = L[0] + 0.5; x <= L[1] - 0.5; x += 0.55)
    for (let z = L[2] + 0.5; z <= L[3] - 0.5; z += 0.55)
      if (!B.some(b => b[1] < 1.6 && x > b[0] - 0.42 && x < b[3] + 0.42 && z > b[2] - 0.42 && z < b[5] + 0.42)) grade.push([x, z]);
  return grade;
}
function surge(b) {
  const alvo = ENTRA[b.tipo] || ENTRA[TIPO[b.tipo].base] || 12,
    fx = -Math.sin(P.yaw),
    fz = -Math.cos(P.yaw),
    ang = (x, z) => Math.atan2(x - P.p.x, z - P.p.z),
    podePerto = ultimas.length >= 4 && ultimas.slice(0, 4).every(q => q.d >= LONGE), // no máximo 1 em cada 5
    l = [];
  for (const [x, z] of pontos()) {
    const d = Math.hypot(x - P.p.x, z - P.p.z);
    if (d < MINIMO + 0.3 || d > 21 || (d < LONGE + 0.3 && !(podePerto && d < LONGE))) continue;
    let s = Math.abs(d - alvo) * 0.35 + (d > 16 ? 9 : 0) + (d < LONGE ? 1.2 : 0) + Math.random() * 1.6,
      ruim = 0;
    // Dois seguidos nunca do mesmo lado, e longe de quem já está em campo
    const u = ultimas[0];
    if (u) {
      const g = entre(ang(x, z), ang(u.x, u.z)),
        m = Math.hypot(x - u.x, z - u.z);
      if (g < 0.7) s += 3 + (0.7 - g) * 6;
      if (m < 5.3) {
        s += 9 + (5.3 - m) * 2;
        ruim = 1;
      }
    }
    for (const o of bots) if (o !== b && !o.dead && !o.off && Math.hypot(o.p.x - x, o.p.z - z) < 5) s += 4;
    l.push({x, z, d, frente: ((x - P.p.x) * fx + (z - P.p.z) * fz) / d, s, ruim});
  }
  l.sort((a, c) => a.s - c.s);
  // Do melhor para o pior, o primeiro que o jogador não pode ver: coberto de ombro a ombro ou, em último caso, às costas dele
  const coberto = (q, alturas = [1.75, 1.1, 0.4]) => {
    const a = (-(q.z - P.p.z) / q.d) * 0.32,
      c = ((q.x - P.p.x) / q.d) * 0.32;
    return alturas.every(y => [0, 1, -1].every(k => !clear(V(q.x + a * k, y, q.z + c * k), P.p)));
  };
  const q = l.find(o => coberto(o)),
    costas = (!q || q.ruim) && l.find(o => o.frente < -0.1 && !o.ruim),
    r = costas || q || l.find(o => o.d >= LONGE && coberto(o, [1, 0.4])); // só mureta: chega agachado
  if (!r) return null;
  // Só sobrou o canto de onde veio o último: espera um pouco, porque a pessoa anda e abre outro
  if (r.ruim) {
    if (!espera || E.time < espera) espera = E.time;
    if (E.time - espera < 4) return null;
  }
  espera = 0;
  ultimas.unshift({x: r.x, z: r.z, d: r.d});
  ultimas.length = Math.min(ultimas.length, 4);
  return [r.x, r.z];
}
// Lugar de entrada: chão livre, na distância do tipo e, se der, fora da visão, para ninguém surgir do nada na frente do jogador
function entry(b) {
  if (E.semCamera && E.lugar && E.mode === 'sala') return surge(b);
  const t = TIPO[b.tipo],
    alvo = chegada(t),
    colado = xr.on ? campo.perfil.perto - 0.1 : 1.9,
    f = V(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)),
    q = E.WP.map(w => {
      const x = w[0] - P.p.x,
        z = w[1] - P.p.z,
        d = Math.hypot(x, z) || 1,
        c = (x * f.x + z * f.z) / d,
        near = bots.some(o => o !== b && !o.dead && Math.hypot(o.p.x - w[0], o.p.z - w[1]) < 1);
      return {
        w,
        s:
          Math.abs(d - alvo) * (xr.on ? 1.1 : 0.6) +
          (c > 0.72 ? 1.6 : c > -0.3 ? 0 : 0.9) +
          (near ? 5 : 0) +
          (d < colado ? 4 : 0) +
          (E.lugar && E.mode === 'sala'
            ? (clear(V(w[0], 1.5, w[1]), P.p) ? 2.6 : 0) + (d < 4.5 ? 5 : 0) + (d > 11 ? 1.5 : 0)
            : 0) +
          Math.random(),
      };
    }).sort((a, c) => a.s - c.s)[0];
  return q && q.w;
}
export function wake(b, at) {
  const t = TIPO[b.tipo],
    w = at || entry(b);
  if (!w) {
    if (xr.on) aviso();
    return null;
  }
  b.fora = false;
  b.ruim = b.sumido = 0;
  b.firme = null;
  const D = E.car.on ? E.car.nivel : E.turma ? E.turma.nivel : DUEL0;
  Object.assign(b, {
    off: false,
    dead: 0,
    max: t.hp * (t.forte ? D.chefe || 1 : D.hp),
    blind: 0,
    see: 0,
    cool: 1 + Math.random(),
    lure: null,
    go: null,
    gt: 0,
    born: 0.5,
    mira: 0,
    arr: 0,
    ergue: 0,
    rest: 0,
    low: 0,
    manca: 0,
    treme: 0,
    livre: 0,
    salto: 0,
    mirado: 0,
    rajadas: 2 + Math.floor(Math.random() * 3), // quantas ainda cabem no carregador
    carr: 0,
    volta: 0,
    ferido: 0,
    reagiu: 0,
    deOnde: null,
    tat: D.tat ?? 0.3,
    vis: -9,
    esc: 0,
    guarda: false, // elite se protegendo enquanto o par ataca
    furia: false, // elite que ficou sozinha
    noPonto: Math.random() < 0.7, // na missão do ponto, prefere destruir o ponto a atirar no jogador
    bravo: 0,
    cima: 0, // jogando granada por cima da cobertura
    ato: undefined, // parte da luta do Titã no portal (portal/tita.js)
    viu: false, // já viu o jogador desde que entrou
    rota: null,
    passoDe: null,
  });
  // Quem saiu de campo ferido, por falha de leitura, volta com a vida que tinha
  b.hp = b.max * (b.resto || 1);
  b.resto = 0;
  b.p.set(w[0], 0, w[1]);
  b.v.set(0, 0, 0);
  b.yaw = Math.atan2(-(P.p.x - w[0]), -(P.p.z - w[1]));
  b.g.rotation.set(0, b.yaw, 0);
  if (E.semCamera) b.g.levanta();
  b.g.position.copy(b.p);
  b.g.rotation.y = b.yaw;
  b.g.fade(0);
  b.g.lit = -1;
  // No portal ele já chega escondido: a nuvem só entregaria o lugar
  for (let i = 0; i < 5 && !(E.semCamera && E.mode === 'sala'); i++)
    part(
      V(b.p.x, 0.2 + i * 0.3, b.p.z).add(rnd(0.4)),
      V(0, 0.25, 0),
      0xffffff,
      0.55,
      0.8 + Math.random() * 0.4,
      {sprite: 1, map: smokeT[i % 2], g: -0.1, grow: 0.8, op: 0.5},
    );
  tone(420, 160, 0.22, 'triangle', 0.06, panTo(b.p));
  return b;
}
export const rest = b => {
  b.off = true;
  b.dead = 1;
  b.arr = 0;
  b.resto = 0;
  if (b.tipo === 'granadeiro') bola.visible = false;
  b.g.visible = false;
  b.el.style.display = 'none';
};
// Sai de campo com uma nuvem de fumaça e guarda a vida que tinha
export function sai(b) {
  const resto = b.hp / b.max;
  for (let i = 0; i < 6; i++)
    part(V(b.p.x, 0.2 + i * 0.3, b.p.z).add(rnd(0.4)), V(0, 0.3, 0), 0xffffff, 0.6, 1, {sprite: 1, map: smokeT[i % 2], g: -0.1, grow: 0.8, op: 0.5});
  rest(b);
  b.resto = resto;
}
export const call = tipo => {
  if (xr.on && xr.st === 'LIMITED') return null;
  const base = TIPO[tipo].base;
  if (base) {
    const b = ai.find(o => o.off && o.tipo === tipo) || ai.find(o => o.off && o.tipo === base);
    if (!b) return null;
    if (b.tipo !== tipo) veste(b, tipo);
    return wake(b);
  }
  const b =
    ai.find(o => o.tipo === tipo && o.off && o.resto) ||
    ai.find(o => o.tipo === tipo && o.off) || (tipo !== 'chefe' && ai.find(o => !SO_CARREIRA.includes(o.tipo) && !TIPO[o.tipo].base && o.off));
  return b ? wake(b) : null;
};
// Abrigo: escondido em pé vale mais; agachado atrás de mesa ou mureta também serve. Caminho bloqueado por peça vale menos
const baixo = (x, z) => !clear(V(x, 0.7, z), P.p); // agachado, some da vista?
function cob(b, w) {
  const v = clear(V(w[0], 1.5, w[1]), P.p),
    anda = clear(V(b.p.x, 0.45, b.p.z), V(w[0], 0.45, w[1]));
  // No portal, quem acabou de se esconder ganha alguns segundos antes de eles darem a volta
  let s = v || (E.semCamera && abrigo.t > 0 && abrigo.t < ANGULO && P.p.y < 1.2) ? 0 : 1.3;
  if (b.esc > 0) s = !v ? -1.6 : baixo(w[0], w[1]) ? -1 : 3.2;
  // Espia por outro lado: volta a aparecer em um ponto diferente daquele de onde atirou
  else if (b.tat > 0.35 && b.deOnde && Math.hypot(w[0] - b.deOnde.x, w[1] - b.deOnde.z) < 1.2) s += 1.6 * b.tat;
  // Quem é esperto atira de onde metade do corpo fica coberta
  if (b.esc <= 0 && v && b.tat > 0.3 && baixo(w[0], w[1])) s -= 1.5 * b.tat;
  return s + (anda ? 0 : 2.4);
}
const angulo = (x, z) => Math.atan2(x - P.p.x, z - P.p.z),
  entre = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
function goal(b) {
  const t = TIPO[b.tipo],
    [f0, f1] = alcanceDe(t),
    min = xr.on ? campo.perfil.perto - 0.1 : 1.8,
    A = angulo(b.p.x, b.p.z),
    // Cerco: os espertos evitam vir do mesmo lado que um companheiro
    outros = b.tat > 0.3 ? bots.filter(o => o !== b && !o.dead && !o.off).map(o => angulo(o.p.x, o.p.z)) : [],
    abriga = B.length && (E.mode === 'sala' || xr.on);
  // Dar a volta: por alguns segundos, prefere o lado para onde o jogador não olha
  const volta = E.time < (b.volta || 0),
    olhar = Math.atan2(-Math.sin(P.yaw), -Math.cos(P.yaw));
  let best = null,
    bs = 1e9;
  for (const w of E.WP) {
    const d = Math.hypot(w[0] - P.p.x, w[1] - P.p.z),
      m = Math.hypot(w[0] - b.p.x, w[1] - b.p.z);
    if (m < 0.5 || d < min) continue;
    const g = angulo(w[0], w[1]),
      out = d < f0 ? f0 - d : d > f1 ? d - f1 : 0,
      s =
        out * (b.esc > 0 ? 0.6 : 2) +
        (volta && b.esc <= 0 ? -1.5 * Math.min(entre(g, olhar), 1.9) : entre(g, A) * (b.esc > 0 ? 0.3 : 0.9 - 0.6 * b.tat)) +
        m * (b.esc > 0 ? 0.45 : 0.15) +
        Math.random() * 1.4 +
        (abriga ? cob(b, w) : 0) +
        (E.semCamera && abrigo.t > ANGULO && b.esc <= 0 ? (clear(V(w[0], 1.5, w[1]), P.p) ? -2.4 : 1.4) : 0) +
        (ponto.on && b.noPonto && !clear(V(w[0], 1.5, w[1]), alvoPonto()) ? 2.5 : 0) +
        outros.reduce((n, a) => n + Math.max(0, 0.9 - entre(g, a)) * 2 * b.tat, 0) +
        (bots.some(o => o !== b && !o.dead && o.go && Math.hypot(o.go.x - w[0], o.go.z - w[1]) < 0.9)
          ? 2
          : 0);
    if (s < bs) {
      bs = s;
      best = w;
    }
  }
  return best ? V(best[0], 0, best[1]) : null;
}
// ---- Caminho no portal: contorna as peças em vez de empurrar contra elas
let malha = null,
  malhaDe = null;
export const passa = (a, b) => [-0.26, 0.26].every(k => {
  const x = b[0] - a[0],
    z = b[1] - a[1],
    l = Math.hypot(x, z) || 1,
    i = (-z / l) * k,
    j = (x / l) * k;
  return clear(V(a[0] + i, 0.45, a[1] + j), V(b[0] + i, 0.45, b[1] + j));
});
function vizinhos() {
  if (malhaDe === E.WP) return malha;
  malhaDe = E.WP;
  malha = E.WP.map((a, i) => E.WP.flatMap((b, j) => (i !== j && Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.65 && passa(a, b) ? [j] : [])));
  return malha;
}
function caminho(de, ate) {
  const W = E.WP,
    M = vizinhos(),
    perto = (x, z) => {
      let m = -1,
        d = 1e9;
      W.forEach((w, i) => {
        const q = Math.hypot(w[0] - x, w[1] - z);
        if (q < d && M[i].length) ((d = q), (m = i));
      });
      return m;
    },
    a = perto(de.x, de.z),
    z = perto(ate.x, ate.z);
  if (a < 0 || z < 0) return null;
  const custo = new Float32Array(W.length).fill(1e9),
    veio = new Int16Array(W.length).fill(-1),
    fila = [a];
  custo[a] = 0;
  while (fila.length) {
    let k = 0;
    for (let i = 1; i < fila.length; i++) if (custo[fila[i]] < custo[fila[k]]) k = i;
    const i = fila.splice(k, 1)[0];
    if (i === z) break;
    for (const j of M[i]) {
      const c = custo[i] + Math.hypot(W[i][0] - W[j][0], W[i][1] - W[j][1]);
      if (c < custo[j] - 1e-4) {
        if (custo[j] > 1e8) fila.push(j);
        custo[j] = c;
        veio[j] = i;
      }
    }
  }
  if (custo[z] > 1e8) return null;
  const r = [];
  for (let i = z; i >= 0 && i !== a; i = veio[i]) r.unshift(W[i]);
  return r;
}
// O ponto mais adiante do caminho que dá para alcançar em linha reta
function rumo(b) {
  const r = b.rota;
  if (!r || !r.length) return null;
  while (r.length > 1 && (Math.hypot(r[0][0] - b.p.x, r[0][1] - b.p.z) < 0.4 || passa([b.p.x, b.p.z], r[1]))) r.shift();
  if (Math.hypot(r[0][0] - b.p.x, r[0][1] - b.p.z) < 0.3) r.shift();
  return r.length ? V(r[0][0], 0, r[0][1]) : null;
}
// Esconder-se por um tempo. Devolve se começou
function recua(b, seg) {
  if (!B.length || b.arr > 0 || b.mira || E.time < (b.livre || 0)) return false;
  b.deOnde = {x: b.p.x, z: b.p.z};
  b.esc = seg;
  b.gt = 0;
  b.rest = 0;
  b.livre = E.time + seg + 2.2; // depois disso fica um tempo exposto: o jogador precisa ter chance
  return true;
}
// Carregador vazio: para de atirar por quase dois segundos. Quem é esperto faz isso abrigado; o recruta, quase sempre no aberto
const CARGA = 1.8;
function carrega(b, dist) {
  b.carr = CARGA;
  b.rajadas = 3 + Math.floor(Math.random() * 2);
  if (Math.random() < b.tat * 1.3) recua(b, CARGA + 0.3);
  toca('tirar', {vol: 0.35, pan: panTo(b.p), dist});
}
// Sair da mira: um passo para o lado
const frenteP = V();
function esquiva(b, dt) {
  cam.getWorldDirection(frenteP);
  const x = b.p.x - P.p.x,
    z = b.p.z - P.p.z,
    d = Math.hypot(x, z) || 1,
    lado = (x * frenteP.z - z * frenteP.x) / d, // quanto a mira passa ao lado dele
    frente = (x * frenteP.x + z * frenteP.z) / d;
  b.mirado = frente > 0 && Math.abs(lado) * d < 0.35 ? (b.mirado || 0) + dt : 0;
  if (b.mirado < 1.1 - 0.7 * b.tat || E.time < (b.salto || 0) || b.tat < 0.3) return;
  b.salto = E.time + 3.2 - 1.4 * b.tat;
  b.mirado = 0;
  if (Math.random() > b.tat) return;
  const s = Math.random() < 0.5 ? 1 : -1,
    p = V(b.p.x + (-z / d) * s * 1.1, 0, b.p.z + (x / d) * s * 1.1);
  if (xr.on && Math.hypot(p.x - P.p.x, p.z - P.p.z) > campo.at(p.x, p.z)) return;
  b.go = p;
  b.gt = 0.9;
  b.rota = null;
}
// No portal o tiro tem caminho: bate na caixa em que a pessoa se abaixou, com marca, lasca e som, e não passa
function tiroPara(b, t, D, m, e, d, hit) {
  if (!hit) e.add(V((Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.6), (Math.random() - 0.3) * 0.5, (Math.random() - 0.5) * 0.6));
  const q = e.clone().sub(m),
    l = q.length();
  q.divideScalar(l);
  const para = Math.min(wallDist(m, q, l + 6), casca(m, q)),
    pan = panTo(b.p);
  if (para < l - 0.12 || !hit) {
    hit = hit && para >= l - 0.12;
    e.copy(m).addScaledVector(q, Math.min(para, l + 6));
    if (!hit && para < l + 6) {
      const feito = furo(e, q, null, 2),
        longe = e.distanceTo(P.p);
      if (longe < 7) batida(feito, longe, 0.34);
    }
  }
  tracer(m, e, t.luz);
  bang(ARM.findIndex(a => a.id === t.arma), clamp(0.5 - d * 0.045, 0.16, 0.45), pan, d);
  if (hit) hurtMe(Math.min(t.dano * D.dano, D.teto || 1e3), b.p);
  else tone(3200, 900, 0.07, '', 0.05, -pan, true);
}
// Parado no mesmo abrigo: o lugar fica marcado. Depois de alguns segundos eles procuram ângulo, e depois vem granada
const abrigo = {t: 0, x: 0, z: 0, pausa: 0};
function marcaAbrigo(dt) {
  const perto = B.some(b => b[1] < 0.5 && b[4] > 0.6 && Math.hypot(P.p.x - clamp(P.p.x, b[0], b[3]), P.p.z - clamp(P.p.z, b[2], b[5])) < 0.9);
  abrigo.pausa = Math.max(0, abrigo.pausa - dt);
  if (P.dead || !perto || Math.hypot(P.p.x - abrigo.x, P.p.z - abrigo.z) > 1.3) {
    abrigo.t = 0;
    abrigo.x = P.p.x;
    abrigo.z = P.p.z;
  } else abrigo.t += dt;
}
export const zeraAbrigo = () => void (abrigo.t = abrigo.pausa = 0);
const DESCE = 0.185, // quanto os olhos baixam ao agachar: cresce com o quadrado de low (medido no corpo)
  ANGULO = 5,
  GRANADA = 9;
// Tiro do inimigo: sai da arma dele, e a chance de acertar depende do nível, da distância e de o jogador ter saído do lugar
function enemyShot(b, t, D, sure, noPonto) {
  const m = b.g.muzzle(V()),
    d = m.distanceTo(noPonto || P.p),
    moved = b.lock && !noPonto ? Math.hypot(P.p.x - b.lock.x, P.p.z - b.lock.z) : 0,
    p = sure ? (moved > 0.35 ? 0 : 1) : D.hit * clamp(1.25 - d * 0.07, 0.6, 1.1) * (moved > 0.3 ? 0.5 : 1) * (E.time < (b.treme || 0) ? 0.5 : 1),
    hit = Math.random() < p,
    e = (noPonto || P.p).clone();
  b.g.fire();
  clarao(1, m, 5);
  if (E.semCamera && E.lugar && !noPonto) return tiroPara(b, t, D, m, e, d, hit);
  if (!hit)
    e.add(
      V(
        (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.6),
        (Math.random() - 0.4) * 0.5,
        (Math.random() - 0.5) * 0.6,
      ),
    );
  tracer(m, e, TIPO[b.tipo].luz);
  const pan = panTo(b.p),
    w = ARM.findIndex(a => a.id === t.arma);
  bang(w, clamp(0.5 - d * 0.045, 0.16, 0.45), pan, d);
  if (noPonto) hit && ferePonto(t.dano * (D.ponto || 0.5));
  else if (hit) hurtMe(Math.min(t.dano * D.dano, D.teto || 1e3), b.p);
  else tone(3200, 900, 0.07, '', 0.05, -pan, true);
}
// Granadeiro: ergue o braço, com luz e bipe, e só depois arremessa. Uma granada por vez no jogo todo
let ensina = 3;
const lado = q => Math.atan2(q.x - P.p.x, -(q.z - P.p.z)) + P.yaw;
function granadeiro(b, t, D, dt, porCima) {
  if (!b.arr) {
    if (b.cool > 0 || things.some(o => o.k === 'gb') || bots.some(o => o.arr > 0)) return false;
    b.arr = D.aviso || 1.3;
    b.golpes = 0;
    b.bip = 0;
    if (ensina > 0) say(TX.granadeiro, 1.8);
  }
  b.arr -= dt;
  b.bip -= dt;
  b.vis = E.time; // o nome e a vida aparecem enquanto ele prepara
  if (b.bip <= 0) {
    b.bip = 0.26;
    tone(880, 880, 0.09, 'square', 0.07, panTo(b.p));
  }
  if (Math.cos(lado(b.p)) < 0.8) P.dir = [lado(b.p), 0.3]; // fora da tela, a seta diz de que lado vem
  if (b.arr > 0) return true;
  b.arr = 0;
  b.cool = rndR(t.pausa);
  if (porCima) abrigo.pausa = 11 - 4 * b.tat; // uma de cada vez, com folga para a pessoa voltar
  const de = b.g.mao(V()),
    f = V(P.p.x - de.x, 0, P.p.z - de.z).normalize(),
    g = nadeBody('ex');
  g.scale.multiplyScalar(1.5);
  g.add(brilho());
  scene.add(g);
  things.push({
    k: 'gb',
    p: de.clone(),
    de,
    ate: porCima ? V(P.p.x + f.x * 0.25, 0.25, P.p.z + f.z * 0.25) : P.p.clone().addScaledVector(f, -0.55).add(V(0, -0.2, 0)),
    g,
    t: 0,
    voo: D.voo || 1.5,
    dano: D.gran || 35,
    dono: b,
  });
  tone(300, 620, 0.25, 'sine', 0.1, panTo(b.p));
  if (ensina-- > 0) say(TX.granadaVindo, 1.4);
  return true;
}
const brilho = () => {
  const s = new T.Sprite(
    new T.SpriteMaterial({map: glowT, color: 0xff3a18, transparent: true, depthWrite: false, toneMapped: false, ...ADD}),
  );
  s.scale.setScalar(1.5);
  return s;
};
// Granada na mão enquanto ele prepara
const bola = nadeBody('ex');
bola.add(brilho());
bola.scale.multiplyScalar(1.3);
bola.visible = false;
bola.name = 'granada-na-mao';
scene.add(bola);
function naMao(b) {
  if (b.tipo !== 'granadeiro' && !(E.semCamera && b.arr > 0)) return;
  bola.visible = b.arr > 0 && b.g.visible;
  if (bola.visible) {
    b.g.mao(bola.position);
    bola.children.at(-1).material.opacity = Math.floor(b.arr * 8) % 2 ? 1 : 0.35;
  }
}
// Voo em arco até a frente do jogador. Tiro no ar ou no braço dele resolve; sem defesa, estoura perto
liga.voa = (o, dt) => {
  if (E.car.fim) return true; // missão encerrada: não fere mais ninguém
  // Rastreio fraco para os inimigos, e a granada também espera
  if (xr.on && xr.st === 'LIMITED') {
    o.t -= dt;
    return false;
  }
  const u = Math.min(1, o.t / o.voo);
  o.p.copy(o.de).lerp(o.ate, u);
  o.p.y += 3.4 * u * (1 - u);
  o.g.position.copy(o.p);
  o.g.rotation.x += dt * 7;
  o.g.children.at(-1).material.opacity = Math.floor(o.t * (6 + u * 10)) % 2 ? 1 : 0.4;
  if ((o.bip = (o.bip || 0) - dt) <= 0) {
    o.bip = 0.24 - u * 0.14;
    tone(1250, 1250, 0.06, 'square', 0.07, panTo(o.p));
  }
  if (Math.cos(lado(o.p)) < 0.8) P.dir = [lado(o.p), 0.3];
  if (o.boom) {
    estoura(o.p);
    say(TX.granadaFora, 1.1);
    return true;
  }
  if (u < 1) return false;
  boom(o.p, 0, 1.1, 'ex');
  const d = Math.hypot(P.p.x - o.p.x, P.p.z - o.p.z);
  if (clear(o.p, P.p)) hurtMe(o.dano * clamp((2.4 - d) / 0.8, 0, 1), o.dono.p);
  return true;
};
// Estouro que só fere inimigo
function estoura(p) {
  boom(p, 0, 1.2, 'ex');
  for (const b of bots)
    if (!b.dead && !b.net && Math.hypot(b.p.x - p.x, b.p.z - p.z) < 1.8 && p.y < 2.4) hurtBot(b, 45, 'tiro');
}
// Acertado duas vezes, ou morto, com o braço erguido: a granada cai e estoura perto dele
liga.solta = b => {
  b.arr = 0;
  b.cool = rndR(TIPO[b.tipo].pausa);
  say(TX.granadaDele, 1.2);
  estoura(V(b.p.x, 0.4, b.p.z));
};
export function stepBots(dt) {
  bola.visible = false; // só volta se alguém estiver com o braço erguido
  if (E.duel) {
    for (const b of bots) stepFoe(b, dt);
    return;
  }
  if (E.semCamera && E.lugar) marcaAbrigo(dt);
  const D = E.car.on ? E.car.nivel : E.turma ? E.turma.nivel : DUEL0,
    lost = xr.on && xr.st === 'LIMITED';
  let vivos = 0;
  for (const b of bots) if (!b.off && !b.dead) vivos++;
  if (E.car.on) E.car.step(dt, vivos);
  for (const b of bots) {
    if (b.off) {
      b.g.visible = false;
      continue;
    }
    const t = TIPO[b.tipo];
    b.g.visible = true;
    if (b.dead) {
      b.dead -= dt;
      // Quem tem mochila cai por cima dela: sem isso ela entra no chão, e com a câmera dá para ver
      if (E.semCamera) {
        b.g.step(dt, 0, {dead: Math.max(0.001, 3 - b.dead)});
        b.g.tomba(3 - b.dead, b.yaw, TIPO[b.tipo]?.pecas ? 1 : 0);
      } else {
        const f = clamp((3 - b.dead) / 0.55, 0, 1);
        b.g.step(dt, 0, {dead: f});
        b.g.rotation.x = f * f * (TIPO[b.tipo]?.pecas ? 1.2 : 1.42);
        b.g.position.y = 0.1 * f;
      }
      {
        const [a, z] = REACAO.some; // o corpo só volta a servir quando dead chega a 0,7: sumir antes não apressa o próximo inimigo
        b.g.fade(clamp((z - 3 + b.dead) / (z - a), 0, 1));
        if (3 - b.dead >= z) b.g.visible = false;
      }
      if (b.dead <= 0.7) {
        rest(b);
        if (!E.car.on) b.wait = 1.2;
      }
      continue;
    }
    if (b.born > 0) {
      b.born -= dt;
      b.g.fade(clamp(1 - b.born / 0.5, 0, 1));
    }
    b.blind = Math.max(0, b.blind - dt);
    b.cool -= dt;
    b.gt -= dt;
    if (b.carr > 0) {
      b.carr -= dt;
      if (b.carr <= 0.45 && b.carr + dt > 0.45) toca('por', {vol: 0.35, pan: panTo(b.p), dist: Math.hypot(b.p.x - P.p.x, b.p.z - P.p.z)});
    }
    if (b.esc > 0) {
      b.esc -= dt;
      if (b.esc <= 0) b.gt = 0;
    }
    let look = P.p,
      sp = t.v * D.vel * (E.time < (b.manca || 0) ? 0.45 : 1) * (b.esc > 0 ? 1.25 : 1),
      go = b.go,
      low = 0;
    const d = things.find(o => o.on > 0 && !o.rem && o.p.distanceTo(b.p) < C.deRaio),
      dist = Math.hypot(b.p.x - P.p.x, b.p.z - P.p.z),
      // Tiro no inimigo o distrai: por alguns segundos ele esquece o ponto e vem no jogador
      mira = ponto.on && !E.car.fim && !['atirador', 'granadeiro'].includes(b.tipo) && (P.dead || (b.noPonto && E.time > b.bravo)) ? alvoPonto() : null,
      ve = (mira || !P.dead) && !lost && !b.fora && sees(eye(b), mira || P.p);
    b.st = '';
    b.tat = D.tat ?? 0.3;
    const TT = liga.tita && liga.tita.luta(b) ? liga.tita : null;
    if (TT) b.tat = Math.max(b.tat, TT.T.tatica);
    // Levou tiro: quem é esperto procura abrigo na hora
    if (b.ferido > (b.reagiu || 0)) {
      b.reagiu = b.ferido;
      b.bravo = E.time + 5;
      if (!b.dead && !t.base && Math.random() < b.tat + 0.1) recua(b, 1 + Math.random() * 1.2);
      if (TT && !ve && !P.dead) TT.cobra(b);
    }
    // Distraído no meio da investida: desiste dela. Sem isso, retomava a corrida depois, sem aviso novo
    if (TT && b.inv && (d || b.blind)) {
      b.inv = null;
      b.proxInv = E.time + TT.T.folga;
    }
    if (TT && b.refugio > 0) {
      TT.refugia(b, dt);
      sp = TT.T.foge;
      if (!ve && b.toca && Math.hypot(b.v.x, b.v.z) > 1.5) look = b.toca; // corre olhando para onde vai; se vê o jogador, corre de frente para ele, atirando
    }
    if (TT && !ve && b.cobra > E.time && !(b.refugio > 0)) sp = TT.T.vem;
    if (b.guarda) {
      b.esc = Math.max(b.esc, 0.2);
      b.rest = b.mira = 0; // para a rajada no meio: a vez é do outro
    }
    if (mira) {
      look = ponto.p;
      // Sem linha de tiro até a antena, não fica parado: depois de 3 segundos, ataca o jogador
      b.semVer = ve || b.born > 0 ? 0 : (b.semVer || 0) + dt;
      if (b.semVer > 3) {
        b.semVer = 0;
        b.bravo = E.time + 6;
      }
    }
    if (ve && !(b.esc > 0) && !t.forte) esquiva(b, dt);
    // Quem está parado atrás da mesma peça recebe uma granada por cima dela
    const porCima = (TT && !d && !b.blind && TT.porCima(b, dist)) || (E.semCamera && abrigo.t > GRANADA && !mira && !t.forte && b.tipo !== 'invasor' && !b.blind && !d && !(b.esc > 0) && dist > 4 && b.born <= 0 && inf_fire() && !E.car.fim && !P.dead),
      avanca = TT && !d && !b.cima && !E.car.fim && TT.investe(b, dt, dist, ve);
    if (b.arr && ((!ve && !(porCima || b.cima)) || b.blind || d)) b.arr = b.cima = 0;
    if (b.blind) {
      b.cima = 0;
      b.st = TX.cego;
      sp *= 0.3;
      b.see = 0;
      b.mira = 0;
      b.rest = 0;
      low = 0.5;
    } else if (d) {
      b.st = TX.enganado;
      if (b.lure !== d) {
        b.lure = d;
        S.de.efeito++;
      }
      look = d.p;
      go = d.p.distanceTo(b.p) > 1.1 ? d.p : null;
      b.see = 0;
      b.mira = 0;
      if (b.cool < 0) {
        b.cool = 0.9;
        b.g.fire();
        tracer(b.g.muzzle(V()), V(d.p.x, 1.2, d.p.z), t.luz);
        tone(700, 200, 0.09, 'sawtooth', 0.035, panTo(b.p));
      }
    } else if (b.cima || (porCima && !abrigo.pausa && !b.rest && !b.mira && b.viu)) {
      if (!b.cima) b.cool = 0;
      b.cima = 1;
      b.see += ve ? dt : 0;
      const jogou = b.arr > 0;
      if (granadeiro(b, t, D, dt, true)) {
        go = null;
        sp = 0;
      }
      if (!b.arr) {
        b.cima = 0;
        if (!jogou) abrigo.pausa = 1; // outra granada no ar: tenta de novo daqui a pouco
      }
    } else if (avanca) {
      // Investida do Titã: aviso, corrida e o instante em que ele fica aberto
      go = b.inv.go;
      sp = b.inv.v;
      low = b.inv.low;
      b.rest = 0;
      b.rota = null;
      // Avisa e corre atirando
      if (b.inv.f < 2 && ve && inf_fire() && (b.next = (b.next || 0) - dt) <= 0) {
        b.next = TT.T.cadencia * (b.inv.f ? 1 : 2);
        enemyShot(b, TT ? TT.tipo(t) : t, D);
      }
    } else if (ve) {
      b.viuEm = E.time;
      b.see += dt;
      if (inf_fire() && b.see > D.react * (TT ? TT.T.reage : 1) && b.born <= 0 && (TT || !(b.esc > 0)) && !(b.carr > 0)) {
        if (b.tipo === 'granadeiro' || (TT && (b.arr > 0 || !(b.refugio > 0)) && (b.arr > 0 || (b.ato > 0 && b.cool < 0 && !b.rest && Math.random() < TT.T.granada)))) {
          if (granadeiro(b, t, D, dt)) {
            go = null;
            sp = 0;
          }
        } else if (b.tipo === 'atirador') {
          // Atirador: a linha avisa; um passo para o lado antes do disparo evita o dano
          if (!b.mira && b.cool < 0) {
            b.mira = 1.25;
            b.lock = P.p.clone();
            tone(1500, 1900, 0.18, 'sine', 0.06, panTo(b.p));
          }
          if (b.mira) {
            b.mira -= dt;
            go = null;
            sp = 0;
            low = 0.35;
            if (b.mira > 0.3 && xr.on === false && E.mode === 'ar') b.lock = null;
            laser(b);
            if (b.mira <= 0) {
              b.mira = 0;
              enemyShot(b, TT ? TT.tipo(t) : t, D, Math.random() < D.hit * 2.6);
              b.cool = rndR(t.pausa);
            }
          }
        } else {
          if (b.cool < 0 && !b.rest) {
            b.rest = TT ? TT.T.tiros : t.tiros;
            b.next = 0;
            b.lock = P.p.clone();
          }
          if (b.rest) {
            sp *= TT && b.esc > 0 ? 0.85 : 0.45;
            b.next -= dt;
            if (b.next <= 0) {
              b.next = t.tiros > 4 ? 0.09 : 0.12;
              enemyShot(b, TT ? TT.tipo(t) : t, D, false, mira);
              if (!--b.rest) {
                b.cool = rndR(t.pausa) * (b.furia ? 0.6 : TT ? TT.T.pausa : 1);
                b.gt = 0;
                if (E.semCamera && !t.forte && --b.rajadas <= 0) carrega(b, dist);
                else if (!t.base && Math.random() < 0.3 + 0.6 * b.tat) recua(b, 1.2 + Math.random() * 1.3);
                // Depois da rajada, o esperto às vezes dá a volta
                if (E.semCamera && !t.forte && E.time > (b.volta || 0) + 5 && Math.random() < (b.tat - 0.2) * 0.8) b.volta = E.time + 5;
              }
            }
          }
        }
      }
    } else {
      const f = clear(eye(b), P.p) && !P.dead;
      if (f && !lost && b.see > 0) S.fu.efeito++;
      if (!(TT && E.time - (b.viuEm ?? -9) < TT.T.lembra)) b.see = 0; // o Titã acabou de ver o jogador: não precisa reagir de novo
      b.mira = 0;
      // A pessoa se abaixou no meio da rajada: o resto dela bate na cobertura
      if (E.semCamera && b.rest && !b.carr && !P.dead && E.time - (b.viuEm ?? -9) < 0.9) {
        if ((b.next -= dt) <= 0) {
          b.next = 0.12;
          enemyShot(b, TT ? TT.tipo(t) : t, D);
          if (!--b.rest) b.cool = rndR(t.pausa);
        }
      } else b.rest = 0;
    }
    if (!d && (b.gt <= 0 || (go && Math.hypot(go.x - b.p.x, go.z - b.p.z) < 0.25))) {
      const chega = b.go && b.gt > 0;
      b.go = go = TT && (b.refugio > 0 || b.cobra > E.time) ? TT.destino(b) : chega ? null : goal(b);
      b.gt = chega ? 0.6 + Math.random() * 1.4 : 3 + Math.random() * 2;
      if (!chega && !(TT && (b.refugio > 0 || b.cobra > E.time)) && Math.random() < 0.25 && !(E.semCamera && !b.viu)) b.go = go = null;
      b.rota = null;
      if (go && E.semCamera && E.lugar && E.mode === 'sala' && !passa([b.p.x, b.p.z], [go.x, go.z])) {
        b.rota = caminho(b.p, go);
        b.gt = Math.max(b.gt, 7);
      }
    }
    // Com peça no meio, segue o caminho ponto a ponto até o destino
    if (b.rota && go && go === b.go && (E.frameN + bots.indexOf(b)) % 6 === 0) b.passoDe = rumo(b);
    if (b.rota && go && go === b.go && b.passoDe) go = b.passoDe;
    // Entrou e ainda não viu o jogador: vem com pressa
    if (ve) b.viu = true;
    if (E.semCamera && !b.viu && !d && !b.blind) sp *= 1.45;
    // Aceleração suave: sem isso os inimigos patinam e mudam de direção num quadro só
    const x = go ? go.x - b.p.x : 0,
      z = go ? go.z - b.p.z : 0,
      l = Math.hypot(x, z),
      u = l > 0.15 ? Math.min(sp, l * 2.5) : 0,
      a = 1 - Math.exp(-dt * 5);
    b.v.x += ((l ? (x / l) * u : 0) - b.v.x) * a;
    b.v.z += ((l ? (z / l) * u : 0) - b.v.z) * a;
    const ox = b.p.x,
      oz = b.p.z;
    b.p.x += b.v.x * dt;
    b.p.z += b.v.z * dt;
    {
      const X = b.p.x - P.p.x,
        Z = b.p.z - P.p.z,
        m = Math.hypot(X, Z) || 0.01,
        nr = xr.on ? campo.perfil.perto : E.mode === 'ar' ? PERTO : 1.4;
      if (m < nr) {
        const q = Math.min(nr - m, dt * 2.4);
        b.p.x += (X / m) * q;
        b.p.z += (Z / m) * q;
      }
      for (const o of bots)
        if (o !== b && !o.dead) {
          const X = b.p.x - o.p.x,
            Z = b.p.z - o.p.z,
            D = Math.hypot(X, Z) || 0.01;
          if (D < 0.85) {
            b.p.x += (X / D || 1) * (0.85 - D) * 0.2;
            b.p.z += (Z / D) * (0.85 - D) * 0.2;
          }
        }
      // Ninguém pisa no ponto
      if (ponto.on) {
        const X = b.p.x - ponto.p.x,
          Z = b.p.z - ponto.p.z,
          D = Math.hypot(X, Z) || 0.01;
        if (D < 0.6) {
          b.p.x += (X / D) * (0.6 - D) * 0.3;
          b.p.z += (Z / D) * (0.6 - D) * 0.3;
        }
      }
      // Na câmera, inimigo dentro da parede ou colado no jogador some na hora e volta em um lugar livre
      if (xr.on) {
        const perde = lost ? (b.cego = (b.cego || 0) + dt) : (b.cego = 0),
          mau = q => {
            const m = Math.hypot(q.x - P.p.x, q.z - P.p.z);
            return m < Math.min(campo.perfil.perto, 2.2) - 0.3 || m > campo.at(q.x, q.z, 0.15) + 0.45 || !campo.pisa(q.x, q.z);
          };
        // A leitura oscila alguns centímetros: passou pouco do limite, ele recua andando em vez de sumir
        const X = b.p.x - P.p.x,
          Z = b.p.z - P.p.z,
          m = Math.hypot(X, Z) || 0.01,
          ex = Math.min(m - campo.at(b.p.x, b.p.z), m - Math.min(campo.perfil.perto, 2.2) + 0.2);
        if (ex > 0) {
          const q = Math.min(ex, dt * 1.6);
          b.p.x -= (X / m) * q;
          b.p.z -= (Z / m) * q;
          b.gt = Math.min(b.gt, 0.3);
        }
        // Desvia da mesa, mas nunca para além do espaço lido
        const px = b.p.x,
          pz = b.p.z;
        push(b.p, 0.27, true);
        if (mau(b.p)) {
          b.p.x = px;
          b.p.z = pz;
        }
        if (mau(b.p)) {
          b.p.x = ox;
          b.p.z = oz;
          b.gt = Math.min(b.gt, 0.3);
        }
        let ruim = mau(b.p);
        // A leitura falha por alguns segundos e diz que não há espaço em lugar nenhum. Sumir com ele aqui fazia o Titã parecer imortal.
        // Se a pessoa não saiu do lugar, ele fica parado no último ponto provado como livre, visível e levando tiro
        if (!ruim && !lost) b.firme = {x: b.p.x, z: b.p.z, px: P.p.x, pz: P.p.z, t: E.time};
        else if (ruim && !lost && b.firme) {
          const q = b.firme;
          if (
            !campo.cai(q.x, q.z) &&
            (!campo.perfil.limite || E.time - q.t < 0.5) &&
            E.time - q.t < 6 &&
            Math.hypot(P.p.x - q.px, P.p.z - q.pz) < 0.8 &&
            Math.hypot(P.p.x - q.x, P.p.z - q.z) > 0.9
          ) {
            b.p.x = q.x;
            b.p.z = q.z;
            b.v.set(0, 0, 0);
            ruim = false;
          }
        }
        b.fora = ruim || perde > 0.5;
        b.ruim = ruim && !lost ? (b.ruim || 0) + dt : 0;
        // Escondido por falta de espaço não pode contar como vivo: prendia a chegada dos outros
        b.sumido = b.fora && !lost ? (b.sumido || 0) + dt : 0;
        if (b.sumido > 2.5) {
          const resto = b.hp / b.max;
          rest(b);
          b.resto = resto;
          if (E.car.on && E.car.sumiu) E.car.sumiu(b);
          b.wait = 0.5;
          continue;
        }
        if (b.ruim > 0.6) {
          const w = entry(b);
          if (w) {
            b.p.set(w[0], 0, w[1]);
            b.v.set(0, 0, 0);
            b.go = null;
            b.gt = 0;
            b.see = 0;
            b.mira = 0;
            b.rest = 0;
            b.born = 0.5;
            b.ruim = 0;
            b.fora = false;
          } else aviso();
        }
      } else {
        b.fora = false;
        push(b.p, 0.27);
      }
    }
    b.g.visible = !b.fora;
    // Passos: dá para ouvir de que lado ele vem
    b.passo = (b.passo || 0) + Math.hypot(b.p.x - ox, b.p.z - oz);
    if (b.passo > (sp > 1.6 ? 0.95 : 0.72)) {
      b.passo = 0;
      if (!b.fora) passo(0.5, panTo(b.p), dist * 0.7);
    }
    if (go && u > 0.3 && Math.hypot(b.p.x - ox, b.p.z - oz) < u * dt * 0.25) b.gt -= dt * 5;
    if (!b.blind) {
      const y = Math.atan2(-(look.x - b.p.x), -(look.z - b.p.z));
      let q = (y - b.yaw) % (Math.PI * 2);
      if (q > Math.PI) q -= Math.PI * 2;
      if (q < -Math.PI) q += Math.PI * 2;
      b.yaw += clamp(q, -4 * dt, 4 * dt);
    }
    // Agacha atrás de mesa ou mureta enquanto se esconde
    if (b.esc > 0 && b.v.length() < 0.5 && baixo(b.p.x, b.p.z)) low = 1.8;
    // Elite se protegendo onde não há abrigo: agacha e não atira, mas leva dano normal. Escudo não existe neste jogo
    else if (b.guarda && b.v.length() < 0.5) low = 1.8;
    // No portal, quem segura a posição se ajoelha entre um tiro e outro, quando dali ainda vê o jogador
    else if (E.semCamera && !t.forte && !b.arr && b.tipo !== 'invasor' && ve && dist > 5 && b.v.length() < 0.35 && E.time > (b.treme || 0)) {
      b.ajoelha = (b.ajoelha || 0) + dt;
      if (b.ajoelha > 0.5 && clear(V(b.p.x, 1.02 * b.hk, b.p.z), P.p)) low = Math.max(low, 1.5);
    }
    // Lugar apertado: parado, luta agachado e ocupa menos a tela
    else if (xr.on && !b.arr && !t.forte && campo.perfil.tipo === 'pequeno' && dist < campo.vista && b.v.length() < 0.5) low = Math.max(low, 1.5);
    if (b.v.length() >= 0.35) b.ajoelha = 0;
    b.low = (b.low || 0) + (low - (b.low || 0)) * (1 - Math.exp(-dt * 8));
    if (E.semCamera) b.desce = DESCE * b.low * b.low * b.hk;
    b.g.position.set(b.p.x, 0, b.p.z);
    b.g.rotation.set(0, b.yaw, 0);
    b.g.step(dt, Math.hypot(b.v.x, b.v.z), {
      aim: mira
        ? Math.atan2(mira.y - 1.42 * b.hk, Math.max(Math.hypot(b.p.x - mira.x, b.p.z - mira.z), 1)) * 0.8
        : Math.atan2(P.p.y - 1.42 * b.hk, Math.max(dist, 1)) * 0.8,
      low: b.low,
      rumo: b.v.lengthSq() > 0.02 ? Math.atan2(-b.v.x, -b.v.z) - b.yaw : 0,
      pes: dist < 14,
      carrega: b.carr > 0.2 ? 1 : 0,
      ergue: (b.ergue += ((b.arr ? 1 : 0) - b.ergue) * (1 - Math.exp(-dt * 11))),
    });
    naMao(b);
    {
      const k = bots.indexOf(b);
      if ((E.frameN + k) % 4 === 0) {
        proj.set(b.p.x, 1.1, b.p.z).project(cam);
        let al = 1,
          cr = null;
        if (E.mode === 'ar') {
          al = luz.at((proj.x + 1) / 2, (1 - proj.y) / 2);
          cr = luz.c;
        } else if (E.lugar) {
          const c = E.lugar.light(b.p.x, b.p.z),
            l = Math.max(0.01, c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11);
          al = clamp(0.2 + Math.pow(l * E.lugar.h.exp, 0.7) * 1.6, 0.34, 1.7);
          cr = corB.setRGB(
            1 + (clamp(c[0] / l, 0.4, 1.9) - 1) * 0.7,
            1 + (clamp(c[1] / l, 0.4, 1.9) - 1) * 0.7,
            1 + (clamp(c[2] / l, 0.4, 1.9) - 1) * 0.7,
          );
        }
        b.lum = (b.lum ?? 0.6) + (al - (b.lum ?? 0.6)) * 0.25;
        b.g.light(b.lum * (E.semCamera && E.lugar?.nome !== 'rua' ? 1.12 : 1), cr); // no portal, um pouco mais claro: a correção de cor não pode esconder ninguém. Na rua, quem destaca é a silhueta escura
      }
    }
  }
  if (!E.car.on && xr.on && !campo.perfil.limite) aviso();
  const cabem = E.turma ? E.turma.limite() : xr.on ? campo.perfil.limite : 9;
  if (!E.car.on)
    for (const b of bots)
      if (b.off && !SO_CARREIRA.includes(b.tipo)) {
        b.wait = (b.wait ?? 0) - dt;
        if (b.wait <= 0 && vivos < cabem && wake(b)) vivos++;
      }
}
const rndR = ([a, b]) => a + Math.random() * (b - a),
  inf_fire = () => C.revidam || (E.semCamera && E.car.on); // no portal, a opção só aparece no treino livre: não pode desarmar a carreira
export const lzM = new T.MeshBasicMaterial({
    color: 0xff2a1a,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
    toneMapped: false,
    ...ADD,
  }),
  lz = new T.Mesh(new T.CylinderGeometry(0.0035, 0.006, 1, 5, 1, true), lzM);
lz.visible = false;
scene.add(lz);
function laser(b) {
  const a = b.g.muzzle(V()),
    e = (b.lock || P.p).clone().add(V(0, -0.12, 0)),
    d = e.sub(a),
    l = d.length() - 0.5;
  if (l < 0.5) return;
  d.normalize();
  lz.position.copy(a).addScaledVector(d, l / 2);
  lz.quaternion.setFromUnitVectors(V(0, 1, 0), d);
  lz.scale.set(1, l, 1);
  lzM.opacity = b.mira < 0.35 ? (Math.floor(b.mira * 22) % 2 ? 0.95 : 0.25) : 0.55;
  E.lzT = 0.06;
}
export const ai = [...bots];
