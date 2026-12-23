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
  seg = null,
  box = null,
  miss = 0,
  lastDet = 0;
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
// Quanto do retângulo menor cai dentro do outro: junta as várias marcas da mesma pessoa
const dentro = (a, b) => {
  const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]),
    h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
  return w <= 0 || h <= 0 ? 0 : (w * h) / Math.min((a[2] - a[0]) * (a[3] - a[1]), (b[2] - b[0]) * (b[3] - b[1]));
};
// Quantas pessoas de tamanho relevante: quem está bem ao fundo não conta. A imagem inteira cria mais fantasma, por isso a nota maior.
// Cortes medidos em 294 cenas com o soldado 3D: um, dois à vista, dois com um meio escondido e nenhum
const quantas = (l, m) => {
  const f = [];
  for (const b of [...l].sort((a, b) => b[4] - a[4]))
    if (b[4] >= (m === 'c0' ? DUVIDA : 0.3) && !f.some(c => dentro(b, c) > 0.5)) f.push(b);
  const t = Math.max(0, ...f.map(b => b[3] - b[1]));
  return f.filter(b => b[3] - b[1] > t * 0.4).length;
};
// O recorte central vê quem está meio escondido; a imagem inteira vê quem está nos cantos. Vale estar sozinho nos dois
let nela = 9, // no modo em que o alvo foi achado
  nele = 9, // no outro modo
  contaAt = 0;
async function contaOutro(px, w, h) {
  const deitado = mode === 'c1' || mode === 'c2',
    outro = mode === 'c0' ? 'full' : 'c0',
    l = await people(px, w, h, outro);
  // Alvo deitado: qualquer pessoa em pé por perto já é outra
  nele = deitado ? quantas(l.filter(b => (b[3] - b[1]) * h > (b[2] - b[0]) * w * 1.15), outro) + 1 : quantas(l, outro);
  contaAt = performance.now();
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
  ganho = Math.min(3.2, Math.max(1, 95 / Math.max(8, s / n)));
}
let desde = 0; // há quanto tempo a mesma pessoa é seguida
let phoneAt = 0,
  hint = 0,
  hintV = 0,
  gone = -1e4,
  detMs = 60,
  turn = 0,
  mode = 'full',
  body = null,
  bodyAt = 0,
  side = 0,
  stick = false,
  spot = null;
box = null;
// Confirmado o celular, a mesma pessoa continua valendo enquanto for seguida sem interrupção, por até 20 s sem ver o aparelho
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
const HOLD = 20000,
  MODES = ['full', 'c1', 'c0', 'c2'],
  SIDES = [1, -1, 1, -1, 0];
// Onde procurar o celular: em pé, na parte de cima do corpo; deitado, nas pontas, uma de cada vez
function region(b, w, h) {
  const pw = (b[2] - b[0]) * w,
    ph = (b[3] - b[1]) * h;
  if (pw > ph * 1.15) {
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
onmessage = async ({data: {px, w, h, id, hi, rect, naMao}}) => {
  const t0 = performance.now(),
    reply = (o, tr) => postMessage({id, ms: Math.round(performance.now() - t0), ...o}, tr || []),
    none = () => {
      if (box) gone = t0;
      box = body = null;
      miss = 0;
      reply({});
    };
  if (!seg) return none();
  claridade(px);
  try {
    const lie = box && (box[2] - box[0]) * w > (box[3] - box[1]) * h * 1.15;
    if (!box) {
      mode = MODES[turn++ % 4];
      let best = null;
      const todos = await people(px, w, h, mode);
      nela = quantas(todos, mode);
      for (const b of todos) {
        const k = b[4] + Math.min(0.3, (b[3] - b[1]) * 0.3);
        if (b[4] >= 0.42 && (!best || k > best.k)) best = {k, b};
      }
      detMs = performance.now() - t0;
      if (!best) return none();
      turn--;
      if (t0 - gone > 1500) {
        phoneAt = hint = 0;
        stick = false;
        side = 0;
        spot = null;
        desde = t0;
      }
      body = best.b.slice(0, 4);
      box = body.slice();
      miss = 0;
      lastDet = 0;
      bodyAt = performance.now();
      nele = 9;
      contaAt = 0;
    } else if (t0 - bodyAt > (lie ? Math.max(600, detMs * 4) : Math.max(1500, detMs * 8))) {
      let best = null;
      const todos = await people(px, w, h, mode);
      nela = quantas(todos, mode);
      for (const b of todos) {
        const o = iou(b, box);
        if (b[4] >= 0.3 && o > 0.2 && (!best || o + b[4] > best.k)) best = {k: o + b[4], b};
      }
      bodyAt = performance.now();
      if (best) {
        miss = 0;
        body = best.b.slice(0, 4);
        if (iou(body, box) < 0.6) box = body.slice();
      } else if (++miss > 2) return none();
    } else if (naMao && !(phoneAt && t0 - phoneAt < HOLD) && t0 - contaAt > (contaAt ? Math.max(1500, detMs * 8) : 0)) {
      await contaOutro(px, w, h);
    } else if (hi) {
      const r = await check(hi, lie);
      lastDet = performance.now();
      detMs = detMs * 0.5 + (lastDet - t0) * 0.5;
      const ok = r.phone >= 0.15;
      if (
        r.phone >= 0.28 ||
        (ok && ((lastDet - hint < 2500 && r.phone + hintV >= 0.38) || (phoneAt && lastDet - phoneAt < HOLD)))
      )
        phoneAt = lastDet;
      if (ok) {
        hint = lastDet;
        hintV = r.phone;
        stick = true;
        if (rect) spot = [rect[0] + r.at[0] * (rect[2] - rect[0]), rect[1] + r.at[1] * (rect[3] - rect[1])];
      } else if (!stick || lastDet - hint > 1500) {
        stick = false;
        side++;
      }
      if (!lie && (r.person >= 0.35 || ok)) miss = 0;
    }
    const now = performance.now(),
      // De longe ou no escuro o celular não aparece. Se o do rival está na mão e só há uma pessoa na imagem, seguida há 1,5 s, é ela
      armed = (phoneAt && now - phoneAt < HOLD) || (naMao && nela <= 1 && nele <= 1 && now - desde > 1500),
      gap = phoneAt && now - phoneAt < 2500 ? Math.max(700, detMs * 6) : Math.max(120, detMs),
      ask = now - lastDet > gap ? region(box, w, h) : null;
    if (!armed) return reply({cand: 1, want: region(box, w, h)});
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
    let area = 0;
    // Deitado, cama e travesseiro confundem o recorte: nada passa da área em que o corpo foi detectado
    const B =
      lie && body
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
        if (v > 0.5) {
          area++;
          cols[x]++;
          rows[y]++;
        }
      }
    if (lie) area = tidy(out, cols, rows);
    if (area < M * M * (lie ? 0.03 : 0.06)) return none();
    const first = q => q.findIndex(n => n > 3),
      last = q => M - 1 - [...q].reverse().findIndex(n => n > 3),
      x0 = first(cols),
      x1 = last(cols) + 1,
      y0 = first(rows),
      y1 = last(rows) + 1;
    if (x0 < 0 || y0 < 0) return none();
    box =
      lie && body
        ? body.slice()
        : [r[0] + (x0 / M) * X, r[1] + (y0 / M) * Y, r[0] + (x1 / M) * X, r[1] + (y1 / M) * Y];
    reply(
      {
        crop: r,
        box,
        mask: out,
        want: ask,
        lie: !!lie,
        body: lie ? body : null,
        spot: now - hint < 3000 ? spot : null,
      },
      [out.buffer],
    );
  } catch (e) {
    box = null;
    reply({err: String((e && e.message) || e).slice(0, 120)});
  }
};
