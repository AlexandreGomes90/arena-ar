// Modo câmera: lê a luz e o espaço em volta
import * as T from 'three';
import {createField, BAIXO} from '../campo.js?v=24';
import {limpa, esquece, chaoLido, chaoFundo, cerca, mesaPerto} from '../nuvem.js?v=24';
import {createFita} from '../medida.js?v=24';
import {$, V, clamp} from './base.js?v=24';
import {E, P, xr, bots, things, liga} from './estado.js?v=24';
import {C} from './ajustes.js?v=24';
import {scene, cam, L, B, lineM} from './cena.js?v=24';
import {fp} from './carga.js?v=24';
import {say} from './interface.js?v=24';

export const aviso = () => {
  if (E.time - (aviso.t ?? -9) < 6) return;
  aviso.t = E.time;
  say(
    sabe.leu
      ? Math.hypot(P.p.x - campo.base[0], P.p.z - campo.base[1]) > 2
        ? 'Sem espaço livre aqui. Volte para onde você começou'
        : 'Lugar apertado. Fique perto de onde começou e gire devagar'
      : 'Gire devagar e mostre o chão. O jogo está lendo o lugar',
    3,
  );
};
// Luz do lugar, lida da própria câmera: clareia ou escurece cada inimigo conforme o ponto da imagem em que ele está
export const luz = {
  w: 24,
  h: 12,
  g: new Float32Array(288).fill(0.6),
  m: 0.5,
  c: new T.Color(1, 1, 1),
  t: 0,
  cv: null,
  meio: null,
  read(src, now) {
    if (now - luz.t < 600) return;
    luz.t = now;
    try {
      if (!luz.cv) {
        const tela = (w, h, o) => {
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          return c.getContext('2d', o);
        };
        luz.meio = tela(288, 144);
        luz.cv = tela(luz.w, luz.h, {willReadFrequently: true});
      }
      // Reduz primeiro na placa de vídeo. Ler direto da tela cheia obriga o celular a copiar a imagem inteira e trava o quadro
      luz.meio.drawImage(src, 0, 0, 288, 144);
      const x = luz.cv;
      x.drawImage(luz.meio.canvas, 0, 0, luz.w, luz.h);
      const p = x.getImageData(0, 0, luz.w, luz.h).data;
      let R = 0,
        G = 0,
        B = 0;
      for (let i = 0; i < 288; i++) {
        const a = p[i * 4] / 255,
          b = p[i * 4 + 1] / 255,
          c = p[i * 4 + 2] / 255;
        R += a;
        G += b;
        B += c;
        luz.g[i] = a * 0.3 + b * 0.59 + c * 0.11;
      }
      R /= 288;
      G /= 288;
      B /= 288;
      const l = Math.max(0.03, R * 0.3 + G * 0.59 + B * 0.11);
      luz.m = l;
      luz.c.setRGB(
        1 + (clamp(R / l, 0.6, 1.5) - 1) * 0.45,
        1 + (clamp(G / l, 0.6, 1.5) - 1) * 0.45,
        1 + (clamp(B / l, 0.6, 1.5) - 1) * 0.45,
      );
      fp.ambient(R, G, B);
    } catch (e) {}
  },
  at(u, v) {
    let s = 0,
      n = 0;
    const x = (clamp(u, 0, 0.999) * luz.w) | 0,
      y = (clamp(v, 0, 0.999) * luz.h) | 0;
    for (let j = -2; j <= 2; j++)
      for (let i = -1; i <= 1; i++) {
        const X = x + i,
          Y = y + j;
        if (X < 0 || Y < 0 || X >= luz.w || Y >= luz.h) continue;
        s += luz.g[Y * luz.w + X];
        n++;
      }
    const l = (s / n) * 0.65 + luz.m * 0.35;
    return clamp(0.16 + Math.pow(l, 1.1) * 2.6, 0.3, 1.6);
  },
};
liga.luzCamera = () => luz;
export const campo = Object.assign(createField(), {base: [0, 0]}), // base: onde a pessoa estava ao começar
  corB = new T.Color();
// Leitura automática: os pontos que o rastreio enxerga viram uma grade de obstáculos
export const CELL = 0.4,
  seenYaw = new Set(),
  cloud = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({color: 0xffc23d, size: 0.025}));
cloud.frustumCulled = false;
cloud.visible = false;
scene.add(cloud);
let anel = null;
export const ambienteTexto = () => {
  const q = campo.perfil,
    m = v => v.toFixed(1).replace('.', ',');
  return q.tipo === 'fechado'
    ? sabe.leu
      ? 'Lugar apertado: os inimigos chegam quando houver espaço. Gire devagar, sem sair do lugar.'
      : 'Ainda não vi espaço livre: aponte para o chão e para os objetos em volta.'
    : `${{pequeno: 'Lugar pequeno', médio: 'Lugar médio', aberto: 'Área aberta'}[q.tipo]}: inimigos de ${m(q.perto)} a ${m(q.alcance)} m.`;
};
// Régua do rastreio. Ele não sabe o tamanho das coisas: mede tudo a partir da altura do celular no instante em que a câmera abre.
// Quem abre com o celular baixo e depois ergue para jogar vê os inimigos encolhidos. Aqui a altura de jogo, durante a leitura, acerta a escala
export const regua = {k: 1, chao: 0, y: [], t0: 0, mesa: 0, alvo: 1.4};
// O que o jogo entendeu do lugar, sem perguntar: se a primeira superfície lida é o chão ou o tampo de uma mesa, e se há mesa na frente da pessoa.
// Pela imagem, uma mesa com o chão em volta é igual a uma varanda com o jardim embaixo, só menor. Quem separa as duas é a fita métrica
export const fita = createFita(),
  sabe = {leu: false, chao: false, volta: false, mesa: 0, varanda: false, duvida: 0, desde: 0};
const SENTADO = 1.14, // altura do celular até o chão para quem joga sentado, quando não há medida
  TAMPO = 0.74;
export function zera() {
  fita.reset();
  Object.assign(regua, {k: 1, chao: 0, y: [], mesa: 0, mudou: false, negado: false, alvo: C.altura});
  Object.assign(sabe, {leu: false, chao: false, volta: false, mesa: 0, varanda: false, duvida: 0, desde: 0});
  campo.mesa = campo.segura = campo.recuo = false;
}
// Altura do celular acima da superfície lida, no meio dos últimos quadros, em unidades do rastreio
const alturaLida = () => {
  const l = regua.y.slice(-90).sort((a, b) => a - b);
  return l.length < 20 ? 0 : l[l.length >> 1] - regua.chao / regua.k;
};
function alvo(v) {
  v = clamp(v, 1, Math.max(C.altura, 1.6));
  if (Math.abs(v / regua.alvo - 1) < 0.08) return;
  regua.alvo = v;
  regua.t0 = performance.now(); // a escala volta a se acertar por alguns segundos
  regua.mudou = true;
}
// Desce o chão do tampo da mesa para o lugar certo
function desce(y) {
  regua.chao += y;
  P.p.y -= y;
  cam.position.y -= y;
  for (const p of xr.pts.values()) p.y -= y;
  semMoveis();
}
function sobe() {
  if (!regua.mesa) return;
  desce(regua.mesa * P.p.y);
  regua.mesa = 0;
  regua.negado = regua.mudou = true;
  campo.mesa = false;
  sabe.mesa = 0;
  regua.alvo = C.altura;
  regua.t0 = performance.now();
}
function desceMesa(d, metro) {
  desce(d);
  regua.mesa = -d / P.p.y; // altura do tampo, como parte da altura do celular
  sabe.mesa = 6;
  sabe.duvida = 0;
  campo.mesa = true;
  campo.segura = campo.recuo = false;
  regua.t0 = performance.now();
  regua.mudou = true;
  alvo(metro ? P.p.y * metro : TAMPO / regua.mesa);
}
function entende() {
  const h = P.p.y,
    metro = fita.le() / regua.k, // metros por unidade de agora; 0 sem medida
    real = h * metro;
  if (!(h > 0.1)) return;
  if (regua.mesa) {
    // Continuou lendo, e o "tampo" cerca a pessoa por todos os lados, ou está alto demais do chão: era o chão. Desfaz e não tenta mais
    // A medida em metros manda. Só sem ela valem as pistas de forma: cadeiras e muretas em volta também parecem superfície
    if (real > 1.9) sabe.varanda = true;
    if (metro ? real > 1.9 : cerca(xr.pts, P.p, regua.mesa * h, 0.06 * h) >= 8 || tampoAcima(regua.mesa * h, h * (1 - regua.mesa))) sobe();
    return;
  }
  // Uma vez visto em volta da pessoa toda, é chão até o fim: esquecer pontos não traz a dúvida de volta
  const volta = sabe.volta ? 12 : cerca(xr.pts, P.p, 0, 0.12 * h);
  if (volta >= 8) sabe.volta = true;
  // A medida e a forma se vigiam: o sensor pode errar um terço, e um degrau de jardim viraria mesa
  sabe.chao = metro ? real > 0.76 || (sabe.volta && real > 0.55) : sabe.volta || !!regua.negado || tampoAcima(0, h) || cercado(h);
  let duvida = 0;
  // Celular a mais de 2,4 m da superfície lida: ela é o jardim visto da varanda, e o piso da pessoa ninguém leu ainda
  const alta = metro && fita.notas > 2 && real > 2.4;
  if (alta) sabe.varanda = true;
  const y = sabe.chao && !metro ? null : chaoFundo(xr.pts, P.p, !!metro);
  if (y !== null && metro && -y * metro > 1.2) sabe.varanda = true;
  if (!sabe.chao) {
    if (y !== null) {
      // Mesa: o piso de baixo fica a uns 74 cm. Varanda: a mais de 2 m. Sem medida, só vale se ele cerca a pessoa,
      // porque atrás de quem está na varanda há sempre a casa
      if (metro ? -y * metro < 1.2 && real < 0.95 : cerca(xr.pts, P.p, y, 0.12 * h) >= 10) return desceMesa(y, metro);
      if (!metro) duvida = 1;
    } else if (xr.pts.size >= 150 && tampoVisto(h)) {
      if (metro) {
        if (real < 0.72) return desceMesa(-TAMPO / metro, metro);
      } else {
        // Chão nunca visto. Se o tampo passou por chão, as paredes ficam altas demais, e isso em mais de uma direção
        const alto = new Set(),
          visto = new Set();
        for (const p of xr.pts.values()) {
          const a = Math.round(Math.atan2(p.x - P.p.x, p.z - P.p.z) * 1.9);
          visto.add(a);
          if ((p.y / h) * SENTADO > 3.3 && Math.hypot(p.x - P.p.x, p.z - P.p.z) < 14 * h) alto.add(a);
        }
        // Desnível raso ou fundo demais não é chão de sala, mas é beira do mesmo jeito
        if (chaoFundo(xr.pts, P.p, true) !== null) duvida = 1;
        else if (alto.size >= 3) {
          if (visto.size >= 9 && sabe.desde && performance.now() - sabe.desde > 4000) return desceMesa(-h * (TAMPO / (SENTADO - TAMPO)), 0);
          duvida = 2;
        }
      }
    }
  }
  // Na dúvida, ninguém entra por alguns segundos. Se ela não passar, vale o lado seguro: piso mais baixo é beira, e ninguém chega perto
  const now = performance.now();
  if (!duvida) sabe.desde = 0;
  else if (!sabe.desde) sabe.desde = now;
  const demora = duvida && now - sabe.desde > 7000;
  if (demora && duvida === 2) return desceMesa(-h * (TAMPO / (SENTADO - TAMPO)), 0);
  sabe.duvida = duvida;
  campo.segura = alta || (!!duvida && !demora);
  campo.recuo = duvida === 1 || (sabe.varanda && !sabe.chao);
  // Com o chão no lugar, procura uma mesa na frente da pessoa: só assim o inimigo pode ficar atrás de móvel baixo
  const t = duvida ? 0 : mesaPerto(xr.pts, P.p);
  sabe.mesa = clamp(sabe.mesa + (t ? 1 : -1), 0, 6);
  if (campo.mesa ? !sabe.mesa : sabe.mesa >= 2) {
    campo.mesa = !campo.mesa;
    if (campo.mesa && !metro) alvo((TAMPO * h) / t);
  }
  // Quem joga em uma cadeira, sem mesa: a medida em metros diz a altura
  if (metro && !duvida && (E.cal === 'ler' || now - regua.t0 < 15000)) {
    const r = alturaLida() * fita.metro;
    // Quem é alto segura o celular mais alto: com a altura certa, o inimigo sai do tamanho de gente, e não maior
    if (r > 0.8) alvo(r < 0.88 * C.altura || (r > 1.06 * C.altura && fita.notas > 2) ? r : C.altura);
  }
}
// Sem sensor, antes de chamar de mesa: algo na altura da cintura em duas direções costuma ser guarda-corpo, e a pessoa está em pé na varanda.
// Não serve para desfazer uma mesa já reconhecida: encosto de cadeira também dá esse sinal
function cercado(h) {
  for (let y = 0.5; y < 0.8; y += 0.05) if (cerca(xr.pts, P.p, y * h, 0.04 * h, 8) >= 2) return true;
  return false;
}
// Há um tampo de mesa acima desta altura? Então o que está embaixo é o chão, e não o tampo. Encosto de cadeira e topo de mureta são estreitos e não contam
function tampoAcima(base, h) {
  const pts = new Map();
  let i = 0;
  for (const p of xr.pts.values()) if (p.y > base) pts.set(i++, {...p, y: p.y - base});
  return !!mesaPerto(pts, {x: P.p.x, y: h, z: P.p.z});
}
// O tampo da mesa em que a pessoa está fica na frente dela, perto, e não vai longe: até umas 6 vezes a altura do celular acima dele
function tampoVisto(h) {
  let perto = 0,
    longe = 0;
  for (const p of xr.pts.values()) {
    if (Math.abs(p.y) > 0.12 * h) continue;
    Math.hypot(p.x - P.p.x, p.z - P.p.z) < 6 * h ? perto++ : longe++;
  }
  return perto >= 25 && longe < perto * 0.6;
}
export function acerta(final) {
  const r = regua;
  entende();
  // Chão fora do zero: corrige aos poucos
  const c = chaoLido(xr.pts);
  if (c !== null && Math.abs(c) < 0.6 && Math.abs(c) > 0.03) {
    const d = E.cal === 'ler' ? c : c * 0.3;
    r.chao += d;
    P.p.y -= d;
    for (const p of xr.pts.values()) p.y -= d;
  }
  // A partida começa sozinha, e há quem só erga o celular depois. Por 15 s a escala ainda se acerta, só para quem ergueu:
  // abaixar não conta, para quem se agacha não mudar o tamanho de tudo. O que está em campo muda junto e continua no mesmo ponto da tela
  const tarde = E.cal !== 'ler' && !final;
  if (tarde && performance.now() - r.t0 > 15000) return;
  const alto = alturaLida();
  if (!(alto > 0.3)) return;
  let k = clamp(r.alvo / alto, 0.12, 2.2);
  if (Math.abs(k - 1) < 0.06) k = 1;
  const m = k / r.k;
  if (tarde && !r.mudou ? m > 0.92 : Math.abs(m - 1) < 0.03) return;
  r.mudou = false;
  r.k = k;
  r.chao *= m;
  P.p.multiplyScalar(m);
  campo.base = campo.base.map(v => v * m);
  if (tarde) {
    cam.position.multiplyScalar(m);
    for (const b of bots) {
      b.p.x *= m;
      b.p.z *= m;
      if (b.go) b.go = null;
      b.gt = 0;
      b.firme = null;
    }
    for (const o of things) o.p.multiplyScalar(m);
    if (liga.reescala) liga.reescala(m);
  }
  for (const p of xr.pts.values()) {
    p.x *= m;
    p.y *= m;
    p.z *= m;
  }
  campo.reset();
  semMoveis();
}
let limpou = 0,
  vazio = 0;
export function readEnv(force) {
  if (!xr.on || E.duel) return;
  const now = performance.now();
  if (!force && now - (xr.last || 0) < 900) return;
  xr.last = now;
  acerta();
  const pts = limpa(xr.pts, P.p, limpou);
  // Alguns segundos sem espaço: esquece o que está perto e lê de novo
  if (campo.perfil.limite || E.cal === 'ler') vazio = now;
  else if (now - vazio > 2600) {
    esquece(xr.pts, P.p, now - 4000);
    vazio = now;
  }
  limpou = now;
  cloud.visible = E.cal === 'ler';
  if (cloud.visible)
    cloud.geometry.setAttribute(
      'position',
      new T.BufferAttribute(new Float32Array(pts.flatMap(p => [p.x, p.y, p.z])), 3),
    );
  mobilia(pts);
  // Da cintura para cima são 1,25 m: a abertura vertical da imagem diz de que distância isso cabe na tela
  campo.vista = clamp((1.25 / 2) * cam.projectionMatrix.elements[5], 2.4, 3.4);
  campo.update(pts, P.p.x, P.p.z, P.p.y);
  if (campo.perfil.lido) sabe.leu = true; // reler o lugar não apaga o que já se soube dele
  E.WP = campo.places();
  Object.assign(L, {x0: -30, x1: 30, z0: -30, z1: 30});
  if (anel) {
    scene.remove(anel);
    anel.geometry.dispose();
    anel = null;
  }
  if (C.leitura && E.cal === null) {
    const q = [];
    for (let i = 0; i <= campo.N; i++) {
      const k = i % campo.N,
        a = ((k + 0.5) * Math.PI * 2) / campo.N;
      q.push(V(P.p.x + Math.sin(a) * campo.free[k], 0.03, P.p.z - Math.cos(a) * campo.free[k]));
    }
    anel = new T.Line(new T.BufferGeometry().setFromPoints(q), lineM);
    scene.add(anel);
  }
  if (E.cal === 'ler')
    $('calp').textContent =
      xr.st === 'LIMITED'
        ? luz.m < 0.13
          ? 'Está escuro demais para a câmera se localizar. Acenda uma luz.'
          : 'Procurando referências. Mova o celular devagar de um lado para o outro.'
        : campo.segura
          ? 'Entendendo o lugar. Passe a câmera também pelo chão em volta de você.'
          : campo.perfil.limite || sabe.leu
          ? ambienteTexto() + ' Fique longe de rua, escada e piscina.'
          : 'Segure o celular na altura de jogo. Fique longe de rua, escada e piscina.';
}
// Móveis baixos lidos pela câmera: viram blocos invisíveis que cobrem o corpo do inimigo, seguram tiro e servem de abrigo.
// Cada casa do chão ganha confiança aos poucos e perde aos poucos, para nada piscar
const CASA = 0.3,
  MOVEIS = 28,
  casas = new Map(),
  tapa = new T.MeshBasicMaterial({colorWrite: false}),
  cubo = new T.BoxGeometry(1, 1, 1);
export const moveis = Array.from({length: MOVEIS}, () => {
  const m = new T.Mesh(cubo, tapa);
  m.renderOrder = -1;
  m.visible = false;
  scene.add(m);
  return m;
});
campo.ocupado = (x, z) => B.some(b => b.movel && x > b[0] - 0.32 && x < b[3] + 0.32 && z > b[2] - 0.32 && z < b[5] + 0.32);
export function semMoveis() {
  casas.clear();
  moveis.forEach(m => (m.visible = false));
}
function mobilia(pts) {
  // Sem mesa ninguém fica atrás de móvel, e o bloco só atrapalharia: segurava tiro à toa e empurrava o inimigo para fora da mureta
  if (!campo.mesa) {
    B.length = 0;
    semMoveis();
    return;
  }
  const g = new Map();
  for (const p of pts) {
    if (p.y < 0.3 || Math.hypot(p.x - P.p.x, p.z - P.p.z) > 6) continue;
    const i = Math.floor(p.x / CASA),
      j = Math.floor(p.z / CASA),
      k = i + ',' + j,
      c = g.get(k) || {i, j, y: [], alto: 0};
    if (p.y > 1.5) c.alto++;
    else if (p.y < BAIXO) c.y.push(p.y);
    g.set(k, c);
  }
  for (const [k, c] of g) {
    // Casa de parede tem pontos altos também, nela ou na vizinha
    let alto = 0;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) alto += (g.get(c.i + a + ',' + (c.j + b)) || {alto: 0}).alto;
    if (c.y.length < 3 || alto > 1) continue;
    const y = c.y.sort((a, b) => a - b)[Math.floor(c.y.length * 0.8)],
      q = casas.get(k) || {i: c.i, j: c.j, h: y, v: 0};
    q.h += (y - q.h) * 0.4;
    q.v = Math.min(5, q.v + 2);
    casas.set(k, q);
  }
  for (const [k, q] of casas) if (--q.v < 0) casas.delete(k);
  // Junta casas vizinhas em blocos: primeiro na linha, depois linhas iguais
  const ok = [...casas.values()].filter(q => q.v >= 2 && Math.hypot((q.i + 0.5) * CASA - P.p.x, (q.j + 0.5) * CASA - P.p.z) > 0.55),
    tem = new Map(ok.map(q => [q.i + ',' + q.j, q])),
    usado = new Set(),
    blocos = [];
  for (const q of ok.sort((a, b) => a.j - b.j || a.i - b.i)) {
    if (usado.has(q)) continue;
    const linha = [q];
    let n;
    while ((n = tem.get(q.i + linha.length + ',' + q.j)) && !usado.has(n) && Math.abs(n.h - q.h) < 0.3) linha.push(n);
    let alt = 1;
    const soma = [...linha];
    for (;;) {
      const l = linha.map(o => tem.get(o.i + ',' + (q.j + alt)));
      if (l.some(o => !o || usado.has(o) || Math.abs(o.h - q.h) > 0.3)) break;
      soma.push(...l);
      alt++;
    }
    soma.forEach(o => usado.add(o));
    if (soma.length < 2) continue; // uma casa solta costuma ser erro de leitura
    const b = [q.i * CASA, 0, q.j * CASA, (q.i + linha.length) * CASA, soma.reduce((s, o) => s + o.h, 0) / soma.length, (q.j + alt) * CASA];
    b.movel = soma.length;
    blocos.push(b);
  }
  B.length = 0;
  B.push(...blocos.sort((a, b) => b.movel - a.movel).slice(0, MOVEIS));
  moveis.forEach((m, i) => {
    const b = B[i];
    m.visible = !!b && E.cal === null;
    if (!b) return;
    m.position.set((b[0] + b[3]) / 2, b[4] / 2, (b[2] + b[5]) / 2);
    m.scale.set(b[3] - b[0], b[4], b[5] - b[2]);
  });
}
// Onde o tiro bate no lugar real: no chão, ou onde há três pontos lidos pela câmera junto da linha do tiro.
// Parede lisa, sem leitura, não devolve nada: melhor sem marca do que marca no ar
liga.superficie = (o, q) => {
  const perto = [];
  for (const p of xr.pts.values()) {
    if (p.y < 0.12) continue;
    const x = p.x - o.x,
      y = p.y - o.y,
      z = p.z - o.z,
      t = x * q.x + y * q.y + z * q.z;
    if (t > 0.5 && t < 8 && x * x + y * y + z * z - t * t < 0.05) perto.push(t);
  }
  perto.sort((a, b) => a - b);
  let t = Infinity;
  for (let i = 0; i + 2 < perto.length; i++)
    if (perto[i + 2] - perto[i] < 0.3) {
      t = perto[i + 1];
      break;
    }
  const chao = q.y < -0.02 ? o.y / -q.y : Infinity,
    noChao = chao <= t;
  t = Math.min(t, chao);
  if (t > 8) return null;
  const h = Math.hypot(q.x, q.z) || 1e-4;
  return {
    p: o.clone().addScaledVector(q, t),
    n: noChao ? V(0, 1, 0) : V(-q.x / h, 0, -q.z / h),
    k: clamp(luz.m * 1.3, 0.15, 1),
  };
};
liga.cabe = () => campo.perfil.limite > 0;
