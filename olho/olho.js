// Encontra a pessoa e recorta o contorno do corpo, dentro do próprio aparelho. Nenhuma imagem sai do celular.
// YOLOX-Nano (Megvii) acha a pessoa; Selfie Segmentation (Google MediaPipe) recorta. Os dois são Apache 2.0.
importScripts('ort.wasm.min.js');
const S = 416,
  Z = 256,
  M = 128,
  grid = [];
for (const s of [8, 16, 32])
  for (let y = 0; y < S / s; y++) for (let x = 0; x < S / s; x++) grid.push([x, y, s]);
let det = null,
  seg = null;
(async () => {
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = new URL('./', self.location.href).href;
  const o = {executionProviders: ['wasm'], graphOptimizationLevel: 'all'};
  det = await ort.InferenceSession.create(new URL('yolox_nano.onnx', self.location.href).href, o);
  seg = await ort.InferenceSession.create(new URL('corpo.onnx', self.location.href).href, o);
  postMessage({ready: 1});
})().catch(e => postMessage({err: String((e && e.message) || e).slice(0, 120)}));
// Amostra com interpolação um retângulo da imagem para um tensor. rot: 0 normal, 1 girado para a direita, 2 para a esquerda
function sample(px, w, h, r, W, H, stride, a, order, k, rot = 0) {
  const teto = 255 * k;
  k *= ganho;
  const n = a.length / 3,
    rw = (r[2] - r[0]) * w,
    rh = (r[3] - r[1]) * h;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const u0 = (x + 0.5) / W,
        v0 = (y + 0.5) / H,
        su = rot === 1 ? v0 : rot === 2 ? 1 - v0 : u0,
        sv = rot === 1 ? 1 - u0 : rot === 2 ? u0 : v0;
      const fx = Math.min(w - 1, Math.max(0, r[0] * w + su * rw - 0.5)),
        fy = Math.min(h - 1, Math.max(0, r[1] * h + sv * rh - 0.5)),
        x0 = fx | 0,
        y0 = fy | 0,
        x1 = Math.min(w - 1, x0 + 1),
        y1 = Math.min(h - 1, y0 + 1),
        u = fx - x0,
        v = fy - y0,
        A = (y0 * w + x0) * 4,
        B = (y0 * w + x1) * 4,
        C = (y1 * w + x0) * 4,
        D = (y1 * w + x1) * 4,
        o = y * stride + x;
      for (let c = 0; c < 3; c++) {
        const q = order[c];
        a[o + c * n] = Math.min(
          teto,
          ((px[A + q] * (1 - u) + px[B + q] * u) * (1 - v) + (px[C + q] * (1 - u) + px[D + q] * u) * v) * k,
        );
      }
    }
}
// Nota mínima para contar alguém na imagem; para virar alvo, a nota é maior
const DUVIDA = 0.2;
// Pessoas numa região da imagem. Quem está deitado só é bem reconhecido com a imagem girada
async function people(px, w, h, mode) {
  const full = mode === 'full',
    rot = mode === 'c1' ? 1 : mode === 'c2' ? 2 : 0,
    m = full ? 0 : Math.max(0, (1 - (1.2 * h) / w) / 2),
    R = [m, 0, 1 - m, 1],
    rw = (R[2] - R[0]) * w,
    rh = h,
    dw = rot ? rh : rw,
    dh = rot ? rw : rh,
    q = Math.min(S / dw, S / dh),
    W = Math.round(dw * q),
    H = Math.round(dh * q),
    a = new Float32Array(3 * S * S).fill(114);
  sample(px, w, h, R, W, H, S, a, [2, 1, 0], 1, rot);
  const d = (await det.run({[det.inputNames[0]]: new ort.Tensor('float32', a, [1, 3, S, S])}))[
      det.outputNames[0]
    ].data,
    all = [];
  for (let i = 0; i < grid.length; i++) {
    const k = i * 85,
      sc = d[k + 4] * d[k + 5];
    if (sc < DUVIDA) continue;
    const [gx, gy, s] = grid[i],
      cx = (d[k] + gx) * s,
      cy = (d[k + 1] + gy) * s,
      bw = (Math.exp(d[k + 2]) * s) / 2,
      bh = (Math.exp(d[k + 3]) * s) / 2,
      c = v => Math.min(1, Math.max(0, v)),
      b = [c((cx - bw) / W), c((cy - bh) / H), c((cx + bw) / W), c((cy + bh) / H)];
    const e = rot === 1 ? [b[1], 1 - b[2], b[3], 1 - b[0]] : rot === 2 ? [1 - b[3], b[0], 1 - b[1], b[2]] : b,
      X = R[2] - R[0];
    all.push([R[0] + e[0] * X, e[1], R[0] + e[2] * X, e[3], sc]);
  }
  return all;
}
const iou = (a, b) => {
  const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]),
    h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
  if (w <= 0 || h <= 0) return 0;
  const i = w * h;
  return i / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - i);
};
// Só vale como rival quem está com o celular: procura o aparelho num recorte ampliado, direto da câmera
async function check(hi, lie) {
  const r = Math.min(S / hi.w, S / hi.h),
    W = Math.round(hi.w * r),
    H = Math.round(hi.h * r),
    a = new Float32Array(3 * S * S).fill(114);
  sample(hi.px, hi.w, hi.h, [0, 0, 1, 1], W, H, S, a, [2, 1, 0], 1);
  const d = (await det.run({[det.inputNames[0]]: new ort.Tensor('float32', a, [1, 3, S, S])}))[
      det.outputNames[0]
    ].data,
    ref = lie ? W : W / 1.5,
    lo = lie ? 0.06 : 0.1,
    up = lie ? 0.6 : 0.8;
  let person = 0,
    phone = 0,
    at = null;
  for (let i = 0; i < grid.length; i++) {
    const k = i * 85,
      o = d[k + 4];
    if (o < 0.1) continue;
    person = Math.max(person, o * d[k + 5]);
    const c = o * d[k + 72];
    if (c <= phone) continue;
    // Tamanho e altura plausíveis para um celular na mão
    const [gx, gy, st] = grid[i],
      cx = ((d[k] + gx) * st) / W,
      cy = ((d[k + 1] + gy) * st) / H,
      pw = (Math.exp(d[k + 2]) * st) / ref,
      ph = (Math.exp(d[k + 3]) * st) / ref;
    if ((lie || cy < 0.72) && pw > lo && pw < up && ph > lo && ph < up) {
      phone = c;
      at = [cx, cy];
    }
  }
  return {person, phone, at};
}
// Imagem escura: clareia antes de procurar. Casa com luz fraca ou quintal à noite
let ganho = 1;
function claridade(px) {
  let s = 0,
    n = 0;
  for (let i = 0; i < px.length; i += 164) {
    s += px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11;
    n++;
  }
  media = s / n;
  ganho = Math.min(3.2, Math.max(1, 95 / Math.max(8, media)));
}
// Deixa só a maior mancha do recorte, tira os farrapos soltos sobre a cama
function tidy(o, cols, rows) {
  const id = new Uint16Array(M * M),
    st = new Int32Array(M * M);
  let n = 0,
    top = 0,
    win = 0;
  for (let k = 0; k < o.length; k++)
    if (o[k] > 127 && !id[k]) {
      let a = 0,
        e = 1;
      n++;
      st[0] = k;
      id[k] = n;
      while (a < e) {
        const c = st[a++],
          x = c % M;
        for (const q of [x ? c - 1 : -1, x < M - 1 ? c + 1 : -1, c - M, c + M])
          if (q >= 0 && q < o.length && o[q] > 127 && !id[q]) {
            id[q] = n;
            st[e++] = q;
          }
      }
      if (e > top) {
        top = e;
        win = n;
      }
    }
  cols.fill(0);
  rows.fill(0);
  for (let k = 0; k < o.length; k++)
    if (id[k] !== win || !win) o[k] = Math.min(o[k], 40);
    else {
      cols[k % M]++;
      rows[(k / M) | 0]++;
    }
  return top;
}
const HOLD = 20000, // confirmado o celular, a mesma pessoa vale por até 20 s sem ver o aparelho
  GRUPO = 7000, // com mais gente por perto, bem menos: na dúvida é melhor não marcar ninguém do que marcar quem só assiste
  LEMBRA = 90000, // por quanto tempo a roupa do rival ajuda a achá-lo de novo
  MODES = ['full', 'c1', 'c0', 'c2'],
  SIDES = [1, -1, 1, -1, 0];
// Todas as pessoas à vista são acompanhadas, e só uma é o rival. Seguir "alguém" fazia o contorno pular para quem estava do lado.
// p: {b: retângulo, cor: roupa, fone: hora em que o celular foi visto com ela, desde, at, lie}
let gente = [],
  rival = null,
  roupa = null, // roupa do rival confirmado, só na memória do aparelho
  roupaAt = -1e9,
  bodyAt = -1e9, // última procura de pessoas
  checkAt = -1e9, // última procura de celular
  hint = -1e9,
  spot = null,
  spotDe = null,
  side = 0,
  turn = 0,
  vez = 0,
  vazias = 0,
  mode = 'full',
  sos = {full: 0, c0: 0}, // cada modo viu uma pessoa só na última procura? A imagem inteira e o recorte central enxergam gente diferente
  multidao = -1e9,
  rodizio = false,
  pedido = null, // de quem é a região em que se procura o celular agora
  detMs = 60;
const area = b => (b[2] - b[0]) * (b[3] - b[1]),
  // Quem está sentado e perto aparece cortado pela borda de baixo, mais largo do que alto, e não está deitado
  deitada = (b, w, h) => (b[2] - b[0]) * w > (b[3] - b[1]) * h * (b[3] > 0.96 ? 1.7 : 1.15);
// Marcas repetidas da mesma pessoa viram uma. Quem está na frente de outra continua separado
function separa(l, w, h) {
  const o = [];
  for (const b of [...l].sort((a, b) => b[4] - a[4])) if (!o.some(c => iou(b, c) > 0.5)) o.push(b);
  // Pedaço de alguém já contado: bem menor, todo dentro e com nota baixa
  return o.filter(b => !o.some(c => c !== b && c[4] > b[4] + 0.25 && area(b) < area(c) * 0.5 && dentro(b, c) > 0.8));
}
const dentro = (a, b) => {
  const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]),
    h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
  return w <= 0 || h <= 0 ? 0 : (w * h) / area(a);
};
// Roupa: claridade do peito em relação à da imagem, e a cor. Medido em vídeo de jogo: separa camisa clara de escura em 87% dos pares
let media = 95;
function veste(px, w, h, b) {
  const pw = (b[2] - b[0]) * w,
    y0 = b[1] * h + pw * 0.5, // abaixo da cabeça
    y1 = Math.min(b[3] * h, y0 + pw * 0.9);
  if (y1 - y0 < 6) return null;
  const l = [],
    r = [],
    z = [];
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 16; j++) {
      const x = Math.min(w - 1, Math.max(0, ((b[0] + (b[2] - b[0]) * (0.25 + (0.5 * (i + 0.5)) / 16)) * w) | 0)),
        y = Math.min(h - 1, (y0 + ((y1 - y0) * (j + 0.5)) / 16) | 0),
        k = (y * w + x) * 4,
        t = px[k] + px[k + 1] + px[k + 2] + 1;
      l.push(px[k] * 0.3 + px[k + 1] * 0.59 + px[k + 2] * 0.11);
      r.push(px[k] / t);
      z.push(px[k + 2] / t);
    }
  const q = (a, f) => a.sort((m, n) => m - n)[Math.floor(a.length * f)],
    c = v => Math.log((v + 6) / (media + 6));
  return [c(q(l, 0.5)), c(q(l, 0.75)), q(r, 0.5), q(z, 0.5)];
}
// Parecença de duas roupas, de 0 a 1. A mesma pessoa dá perto de 0,75; camisa clara contra escura, menos de 0,4
const PESO = [0.32, 1, 4, 4],
  igual = (a, b) => (a && b ? Math.exp(-PESO.reduce((s, p, i) => s + p * Math.abs(a[i] - b[i]), 0)) : 0.5);
// Quanto a câmera virou desde a imagem anterior, comparando as duas em miniatura. Entre uma procura e outra, todos andam junto
const GW = 72;
let antes = null;
function andou(px, w, h) {
  const GH = Math.max(16, Math.round((GW * h) / w)),
    g = new Float32Array(GW * GH);
  let m = 0;
  for (let y = 0; y < GH; y++)
    for (let x = 0; x < GW; x++) {
      const X = ((x + 0.5) * w) / GW,
        Y = ((y + 0.5) * h) / GH;
      let s = 0;
      for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) {
        const k = (Math.min(h - 1, Math.max(0, (Y + b) | 0)) * w + Math.min(w - 1, Math.max(0, (X + a) | 0))) * 4;
        s += px[k] + px[k + 1] + px[k + 2];
      }
      g[y * GW + x] = s;
      m += s;
    }
  m /= GW * GH;
  for (let i = 0; i < g.length; i++) g[i] /= m;
  const a = antes;
  antes = {g, GH};
  if (!a || a.GH !== GH) return null;
  // A parte de baixo costuma ter mesa e a mão de quem joga: vale a de cima
  const Y1 = Math.round(GH * 0.7),
    custo = (dx, dy) => {
      let s = 0,
        n = 0;
      for (let y = Math.max(0, dy); y < Math.min(Y1, Y1 + dy); y += 1)
        for (let x = Math.max(0, dx); x < Math.min(GW, GW + dx); x += 1) {
          s += Math.abs(g[y * GW + x] - a.g[(y - dy) * GW + x - dx]);
          n++;
        }
      return n < GW * 6 ? 9 : s / n;
    };
  let melhor = [custo(0, 0) * 0.97, 0, 0];
  const LX = 18,
    LY = Math.min(12, (Y1 / 2) | 0);
  for (let dy = -LY; dy <= LY; dy += 2)
    for (let dx = -LX; dx <= LX; dx += 2) {
      const c = custo(dx, dy);
      if (c < melhor[0]) melhor = [c, dx, dy];
    }
  const [, bx, by] = melhor;
  for (let dy = by - 1; dy <= by + 1; dy++)
    for (let dx = bx - 1; dx <= bx + 1; dx++) {
      const c = custo(dx, dy);
      if (c < melhor[0]) melhor = [c, dx, dy];
    }
  return [melhor[1] / GW, melhor[2] / GH];
}
const mistura = (a, b, k) => (a && b ? a.map((v, i) => v + (b[i] - v) * k) : a || b);
// Liga as pessoas desta imagem às que já eram acompanhadas: pelo lugar e pela roupa
function atualiza(l, px, w, h, now) {
  // Nota baixa serve para manter quem já era acompanhado, não para criar gente nova
  const novos = l.map(b => ({b: b.slice(0, 4), n: b[4], cor: veste(px, w, h, b)})),
    pares = [];
  // Duas pessoas que já eram conhecidas viraram um retângulo só: cada uma continua onde estava
  for (let i = novos.length; i--; ) {
    const n = novos[i],
      d = gente.filter(p => now - p.at < 1300 && dentro(p.b, n.b) > 0.7);
    if (d.length < 2 || d.some(p => iou(p.b, n.b) > 0.7 && d.some(q => q !== p && novos.some(o => o !== n && iou(o.b, q.b) > 0.4)))) continue;
    if (novos.some(o => o !== n && d.some(p => iou(o.b, p.b) > 0.4))) continue;
    novos.splice(i, 1);
    for (const p of d) p.at = Math.max(p.at, now - 700);
  }
  for (const p of gente)
    for (const n of novos) {
      const o = iou(p.b, n.b),
        c = Math.abs((p.b[0] + p.b[2] - n.b[0] - n.b[2]) / 2) / Math.max(p.b[2] - p.b[0], n.b[2] - n.b[0]),
        k = igual(p.cor, n.cor);
      if ((o > 0.15 || c < 0.6) && k > (o > 0.6 ? 0.3 : 0.45)) pares.push([o * 0.7 + k * 1.5 - c * 0.3, p, n]);
    }
  pares.sort((a, b) => b[0] - a[0]);
  for (const [k, p, n] of pares) {
    if (p.at === now || n.dono) continue;
    n.dono = p;
    // Alargou de repente sem crescer para cima: o detector juntou com quem está do lado. Fica a largura de antes, onde o corpo já estava
    const L = p.b[2] - p.b[0],
      N = n.b[2] - n.b[0],
      vizinho = now - multidao < 6000;
    if (vizinho && N > L * 1.3 && n.b[3] - n.b[1] < (p.b[3] - p.b[1]) * 1.2 && (p.largo = (p.largo || 0) + 1) < 12) {
      const x = Math.min(n.b[2] - L, Math.max(n.b[0], p.b[0]));
      n.b = [x, n.b[1], x + L, n.b[3]];
    } else p.largo = 0;
    p.b = n.b;
    p.at = now;
    p.ve = mistura(p.ve, n.cor, 0.6); // roupa como aparece agora
    // Só aprende a roupa de quem não está coberto por outra pessoa
    if (!novos.some(q => q !== n && dentro(n.b, q.b) > 0.25)) p.cor = mistura(p.cor, n.cor, 0.25);
  }
  for (const n of novos)
    if (!n.dono && n.n >= 0.42) gente.push({b: n.b, cor: n.cor, ve: n.cor, fone: -1e9, desde: now, at: now});
  // A mesma pessoa não conta duas vezes: fica quem é o rival, ou quem foi visto por último
  gente = gente.filter(p => !gente.some(q => q !== p && iou(p.b, q.b) > 0.6 && igual(p.ve, q.ve) > 0.5 && (q === rival || (p !== rival && (q.at > p.at || (q.at === p.at && q.desde < p.desde))))));
  if (novos.filter(n => n.n >= 0.42).length > 1) multidao = now; // mais de uma pessoa por perto
  // Some quem não aparece mais, e o resto de um retângulo antigo em cima da mesma pessoa
  gente = gente.filter(p => {
    if (now - p.at > 1100) return false;
    if (p.at === now) return true;
    const q = gente.find(q => q.at === now && dentro(p.b, q.b) > 0.6 && igual(p.cor, q.cor) > 0.5);
    if (q) {
      q.fone = Math.max(q.fone, p.fone);
      q.desde = Math.min(q.desde, p.desde);
      if (rival === p) rival = q;
    }
    return !q;
  });
}
// De quem é o celular visto no ponto (x, y): de quem o segura na altura do peito ou do rosto
function dono(x, y, w, h) {
  let m = null;
  for (const p of gente) {
    const b = p.b,
      W = b[2] - b[0],
      u = Math.abs(x - (b[0] + b[2]) / 2) / W,
      t = ((y - b[1]) * h) / (W * w); // em larguras do corpo, a partir do topo da cabeça
    const d = deitada(b, w, h) ? u * 0.6 : u + Math.abs(t - 0.4) * 0.5;
    if (u < 0.75 && t > -0.2 && (!m || d < m.d)) m = {d, p};
  }
  return m && m.d < 0.95 ? m.p : null;
}
const sinal = (p, now) => (p.sinal || 0) * Math.pow(0.5, (now - (p.sinalAt || 0)) / 3000);
// Quem é o rival agora. Celular na mão decide; a roupa de quem já foi confirmado desempata e reencontra
function escolhe(now, naMao) {
  const lembra = roupa && now - roupaAt < LEMBRA,
    grupo = l0 => l0.length > 1 || now - multidao < 4000,
    vale = grupo(gente) ? GRUPO : HOLD,
    nota = p => (now - p.fone < 2500 ? 1 : now - p.fone < HOLD ? 0.5 : 0) + (lembra ? (igual(p.ve, roupa) - 0.55) * 2 : 0) - (p.at < bodyAt ? 0.5 : 0), // quem não apareceu na última procura perde a vez
    l = gente.map(p => ({p, n: nota(p), s: lembra ? igual(p.ve, roupa) : 0})).sort((a, b) => b.n - a.n),
    a = l[0],
    b = l[1];
  if (!a) return null;
  const atual = l.find(q => q.p === rival),
    fone = now - a.p.fone < vale,
    // Mesma roupa, e bem mais parecida do que a de qualquer outro à vista
    // Sozinha, a roupa não basta no meio de um grupo: ela só segura por alguns segundos quem já mostrou o celular
    veste = lembra && a.s > 0.6 && (!b || a.s > b.s + 0.15) && (vale === HOLD || now - a.p.fone < 2 * GRUPO),
    // De longe ou no escuro o celular não aparece. Se só há uma pessoa à vista, seguida há 1,5 s, é ela
    so = naMao && l.length === 1 && sos.full && sos.c0 && now - a.p.desde > 1500 && (!lembra || a.s > 0.35);
  if (!fone && !veste && !so) return null;
  // Troca só com vantagem clara, para o contorno não ficar pulando
  if (atual && atual.p !== a.p && atual.n > 0.2 && a.n < atual.n + 0.2) return atual.p;
  if (atual && atual.p !== a.p) atual.p.fone = -1e9;
  return a.p;
}
// Distância de um ponto ao eixo do corpo: menor que 1 é dentro do formato de cabeça e ombros
function longe(b, x, y, w, h) {
  const W = (b[2] - b[0]) * w,
    t = (y - b[1]) * h;
  if (t < -0.06 * W) return 9;
  return (Math.abs(x - (b[0] + b[2]) / 2) * w) / (W * (t < W * 0.38 ? 0.24 : 0.52));
}
// Onde procurar o celular: em pé, na parte de cima do corpo; deitado, nas pontas, uma de cada vez
function region(b, w, h) {
  const pw = (b[2] - b[0]) * w;
  if (deitada(b, w, h)) {
    const L = pw * 0.5,
      c = SIDES[side % 5],
      x = ((b[0] + b[2]) / 2) * w + c * (pw / 2 - L * 0.4),
      y = ((b[1] + b[3]) / 2) * h,
      X = Math.max(0, Math.min(w - L, x - L / 2)),
      Y = Math.max(0, Math.min(h - Math.min(L, h), y - L / 2));
    return [X / w, Y / h, (X + L) / w, Math.min(1, (Y + L) / h)];
  }
  const x = b[2] - b[0],
    y = b[3] - b[1];
  return [
    Math.max(0, b[0] - x * 0.25),
    Math.max(0, b[1] - y * 0.1),
    Math.min(1, b[2] + x * 0.25),
    Math.min(1, b[1] + Math.min(y * 0.75, (x * 1.6 * w) / h)),
  ];
}
// Contra inimigos na câmera: recorta até duas pessoas à vista, para o inimigo que está atrás delas ficar coberto
async function todos(px, w, h) {
  const l = separa(await people(px, w, h, 'full'), w, h)
      .filter(b => b[4] >= 0.45 && b[3] - b[1] > 0.2)
      .sort((a, b) => area(b) - area(a))
      .slice(0, 2),
    o = [];
  for (const b of l) {
    const W = b[2] - b[0],
      H = b[3] - b[1],
      r = [Math.max(0, b[0] - W * 0.2), Math.max(0, b[1] - H * 0.12), Math.min(1, b[2] + W * 0.2), Math.min(1, b[3] + H * 0.12)],
      a = new Float32Array(3 * Z * Z);
    sample(px, w, h, r, Z, Z, Z, a, [0, 1, 2], 1 / 255);
    const m = (await seg.run({[seg.inputNames[0]]: new ort.Tensor('float32', a, [1, 3, Z, Z])}))[seg.outputNames[0]].data,
      k = new Uint8Array(M * M);
    let n = 0;
    for (let y = 0; y < M; y++)
      for (let x = 0; x < M; x++) {
        const v = m[y * 2 * Z + x * 2];
        k[y * M + x] = v * 255;
        if (v > 0.5) n++;
      }
    if (n > M * M * 0.08) o.push({crop: r, box: b.slice(0, 4), mask: k});
  }
  return o;
}
onmessage = async ({data: {px, w, h, id, hi, rect, naMao, cobre}}) => {
  if (cobre) {
    const t = performance.now();
    let l = [];
    try {
      claridade(px);
      if (seg) l = await todos(px, w, h);
    } catch (e) {}
    return postMessage({id, cobre: l, ms: Math.round(performance.now() - t)}, l.map(p => p.mask.buffer));
  }
  const t0 = performance.now(),
    reply = (o, tr) => postMessage({id, ms: Math.round(performance.now() - t0), ...o}, tr || []);
  if (!seg) return reply({});
  claridade(px);
  try {
    const mov = andou(px, w, h);
    if (mov)
      for (const p of gente)
        p.b = [p.b[0] + mov[0], p.b[1] + mov[1], p.b[2] + mov[0], Math.max(p.b[1] + mov[1] + 0.1, p.b[3] > 0.97 ? 1 : Math.min(1, p.b[3] + mov[1]))];
    gente = gente.filter(p => p.b[2] > 0.02 && p.b[0] < 0.98 && p.b[1] < 0.97);
    const vaga = !gente.length,
      lento = rival && deitada(rival.b, w, h);
    if (vaga || t0 - bodyAt > Math.max(lento ? 600 : 450, detMs * 5)) {
      // Sem ninguém, tenta cada modo; com alguém, a imagem inteira, e o recorte central de vez em quando para achar quem está meio escondido
      if (vaga) mode = MODES[turn++ % 4];
      else if (!mode.startsWith('c') || mode === 'c0') mode = mode === 'full' && (vazias || !gente.some(p => t0 - p.fone < HOLD)) ? 'c0' : 'full';
      let l = separa(await people(px, w, h, mode), w, h);
      // O recorte central corta quem está na borda: quem encosta nela e já é acompanhado fica como estava
      if (mode === 'c0' && !vaga) {
        const m = Math.max(0, (1 - (1.2 * h) / w) / 2);
        for (const p of gente)
          if (l.some(b => dentro(b, p.b) > 0.6 && (b[0] < m + 0.01 || b[2] > 0.99 - m) && area(b) < area(p.b) * 0.9)) {
            l = l.filter(b => !(dentro(b, p.b) > 0.6 && area(b) < area(p.b) * 0.9));
            l.push([...p.b, 0.5]);
          }
      }
      bodyAt = performance.now();
      detMs = detMs * 0.5 + (bodyAt - t0) * 0.5;
      const f = l.filter(b => b[4] >= (vaga ? 0.42 : 0.3)),
        grandes = l.filter(b => b[4] >= (mode === 'c0' ? DUVIDA : 0.3) && b[3] - b[1] > Math.max(0, ...f.map(q => q[3] - q[1])) * 0.4);
      atualiza(l, px, w, h, bodyAt);
      // Perdeu o rival, ou não achou ninguém: a próxima procura é no recorte central
      vazias = !f.length || (rival && rival.at !== bodyAt) ? 1 : 0;
      vez++;
      sos[mode] = grandes.length === 1 ? 1 : 0;
      if (vaga) sos[mode === 'full' ? 'c0' : 'full'] = 0;
      if (vaga && f.length) turn--;
      if (rival && !gente.includes(rival)) rival = null;
    } else if (hi && rect) {
      const r = await check(hi, lento);
      checkAt = performance.now();
      if (pedido) pedido.visto = checkAt; // na próxima, é a vez de outro. Sem isso, a procura ficava presa na mesma pessoa
      detMs = detMs * 0.5 + (checkAt - t0) * 0.5;
      if (r.phone >= 0.1) {
        const x = rect[0] + r.at[0] * (rect[2] - rect[0]),
          y = rect[1] + r.at[1] * (rect[3] - rect[1]),
          p = dono(x, y, w, h);
        if (p) {
          // Cada vez que o celular é visto com alguém soma um pouco. Uma vez com clareza ou algumas de leve bastam, se ninguém mais tiver sinal parecido
          p.sinal = sinal(p, checkAt) + r.phone;
          p.sinalAt = checkAt;
          const outro = Math.max(0, ...gente.map(q => (q === p ? 0 : sinal(q, checkAt))));
          // Rival já confirmado e à vista, com a roupa certa: o celular de outra pessoa não toma o lugar dele.
          // Só troca se o dele sumiu há 4 s e o do outro foi visto com insistência
          const dele = rival && p !== rival && rival.at >= bodyAt && checkAt - rival.fone < HOLD && (!roupa || igual(rival.ve, roupa) >= 0.5),
            firme = dele && (checkAt - rival.fone < 4500 || (checkAt - rival.fone < GRUPO && p.sinal < 0.6));
          if (firme) {
            // celular de quem está assistindo
          } else if (r.phone >= 0.28 || (p.sinal >= 0.36 && p.sinal > outro * 2) || (p === rival && checkAt - p.fone < HOLD)) {
            for (const q of gente) if (q !== p) q.fone = -1e9;
            p.fone = checkAt;
            if ((!roupa || (r.phone >= 0.28 && igual(p.ve, roupa) > 0.35) || igual(p.ve, roupa) > 0.55) && !gente.some(q => q !== p && dentro(p.b, q.b) > 0.25)) {
              roupa = mistura(roupa, p.ve, roupa ? 0.3 : 1);
              roupaAt = checkAt;
            }
          }
          if (r.phone >= 0.15) {
            hint = checkAt;
            spot = [x, y];
            spotDe = p;
          }
        }
      } else if (lento) side++;
    }
    const now = performance.now();
    rival = escolhe(now, naMao);
    if (!gente.length) return reply({});
    // Próxima pessoa para procurar o celular: o rival, para manter; as outras, em rodízio
    const outras = gente.filter(p => p !== rival).sort((a, b) => (a.visto || 0) - (b.visto || 0)),
      firme = rival && now - rival.fone < 2500,
      // Sem ver o celular do rival, procura nele e nos outros, um de cada vez: pode ser que o rival seja outro
      alvo = outras.length && (!rival || (firme ? vez % 3 === 0 : (rodizio = !rodizio))) ? outras[0] : rival || gente[0],
      gap = firme ? Math.max(700, detMs * 6) : Math.max(120, detMs),
      ask = now - checkAt > gap ? region(alvo.b, w, h) : null;
    if (ask) alvo.visto = now;
    pedido = alvo;
    if (!rival) return reply({cand: 1, want: ask || region(alvo.b, w, h)});
    const lie = deitada(rival.b, w, h),
      body = rival.b;
    let box = rival.b;
    const bw = box[2] - box[0],
      bh = box[3] - box[1],
      ex = lie ? 0.1 : 0.28,
      r = [
        Math.max(0, box[0] - bw * ex),
        Math.max(0, box[1] - bh * 0.14),
        Math.min(1, box[2] + bw * ex),
        Math.min(1, box[3] + bh * 0.14),
      ],
      a = new Float32Array(3 * Z * Z);
    sample(px, w, h, r, Z, Z, Z, a, [0, 1, 2], 1 / 255);
    const m = (await seg.run({[seg.inputNames[0]]: new ort.Tensor('float32', a, [1, 3, Z, Z])}))[
        seg.outputNames[0]
      ].data,
      out = new Uint8Array(M * M),
      cols = new Uint16Array(M),
      rows = new Uint16Array(M),
      X = r[2] - r[0],
      Y = r[3] - r[1];
    let n = 0;
    // Deitado, cama e travesseiro confundem o recorte: nada passa da área em que o corpo foi detectado
    const B =
      lie
        ? [
            ((body[0] - (body[2] - body[0]) * 0.06 - r[0]) / X) * M,
            ((body[1] - (body[3] - body[1]) * 0.08 - r[1]) / Y) * M,
            ((body[2] + (body[2] - body[0]) * 0.06 - r[0]) / X) * M,
            ((body[3] + (body[3] - body[1]) * 0.08 - r[1]) / Y) * M,
          ]
        : [0, 0, M, M];
    for (let y = 0; y < M; y++)
      for (let x = 0; x < M; x++) {
        const i = y * 2 * Z + x * 2,
          dx = Math.abs((2 * x - B[0] - B[2]) / (B[2] - B[0])),
          dy = Math.abs((2 * y - B[1] - B[3]) / (B[3] - B[1])),
          e = lie ? dx * dx * dx + dy * dy * dy : 0,
          v = e > 1 ? 0 : ((m[i] + m[i + 1] + m[i + Z] + m[i + Z + 1]) / 4) * (e > 0.7 ? (1 - e) / 0.3 : 1);
        out[y * M + x] = v * 255;
        if (v > 0.5) n++;
      }
    // Cada ponto do contorno é de uma pessoa só. Quem está na frente é quem parece mais largo
    if (!lie) {
      const perto = gente.filter(p => p !== rival && p.b[0] < r[2] && p.b[2] > r[0]),
        largo = body[2] - body[0],
        // Folga para os lados: pequena de onde há alguém ao lado, para não pegar o vizinho
        folga = e => (perto.some(p => (e < 0 ? p.b[0] < body[0] : p.b[2] > body[2])) ? 0.04 : now - multidao < 6000 ? 0.1 : 0.25) * largo,
        a = body[0] - folga(-1),
        b = body[2] + folga(1),
        c = body[1] - (body[3] - body[1]) * 0.12,
        // Marca repetida do próprio rival não está na frente dele: ela apagava o contorno inteiro
        frente = perto.filter(p => p.b[2] - p.b[0] > largo && iou(p.b, body) < 0.5).map(p => ({b: p.b, l: dentro(body, p.b) > 0.7 ? 1 : 1.7}));
      for (let y = 0; y < M; y++)
        for (let x = 0; x < M; x++) {
          const i = y * M + x;
          if (out[i] < 90) continue;
          const X0 = r[0] + ((x + 0.5) / M) * X,
            Y0 = r[1] + ((y + 0.5) / M) * Y;
          if (X0 < a || X0 > b || Y0 < c || frente.some(q => X0 > q.b[0] && X0 < q.b[2] && Y0 > q.b[1] && longe(q.b, X0, Y0, w, h) < q.l)) out[i] = 0;
        }
    }
    n = tidy(out, cols, rows);
    if (n < M * M * 0.03) {
      // Contorno falhou: procura as pessoas de novo na próxima imagem
      bodyAt = -1e9;
      return reply({cand: 1, want: ask});
    }
    const first = q => q.findIndex(n => n > 3),
      last = q => M - 1 - [...q].reverse().findIndex(n => n > 3),
      x0 = first(cols),
      x1 = last(cols) + 1,
      y0 = first(rows),
      y1 = last(rows) + 1;
    if (x0 < 0 || y0 < 0) return reply({cand: 1, want: ask});
    if (lie) box = body.slice();
    else {
      box = [r[0] + (x0 / M) * X, r[1] + (y0 / M) * Y, r[0] + (x1 / M) * X, r[1] + (y1 / M) * Y];
    }
    reply(
      {
        crop: r,
        box,
        mask: out,
        want: ask,
        lie,
        body: lie ? body : null,
        spot: now - hint < 3000 && spotDe === rival ? spot : null, // o celular tem que ser o dele
      },
      [out.buffer],
    );
  } catch (e) {
    gente = [];
    rival = null;
    reply({err: String((e && e.message) || e).slice(0, 120)});
  }
};
