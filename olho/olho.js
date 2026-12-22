// Encontra a pessoa e recorta o contorno do corpo, dentro do próprio aparelho. Nenhuma imagem sai do celular.
// YOLOX-Nano (Megvii) acha a pessoa; Selfie Segmentation (Google MediaPipe) recorta. Os dois são Apache 2.0.
importScripts('ort.wasm.min.js');
const S = 416, Z = 256, M = 128, grid = [];
for (const s of [8, 16, 32]) for (let y = 0; y < S / s; y++) for (let x = 0; x < S / s; x++) grid.push([x, y, s]);
let det = null, seg = null, box = null, miss = 0, lastDet = 0;
(async () => {
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = new URL('./', self.location.href).href;
  const o = {executionProviders: ['wasm'], graphOptimizationLevel: 'all'};
  det = await ort.InferenceSession.create(new URL('yolox_nano.onnx', self.location.href).href, o);
  seg = await ort.InferenceSession.create(new URL('corpo.onnx', self.location.href).href, o);
  postMessage({ready: 1});
})().catch(e => postMessage({err: String(e && e.message || e).slice(0, 120)}));
// Amostra com interpolação um retângulo da imagem para um tensor
function sample(px, w, h, r, W, H, stride, a, order, k) {
  const n = a.length / 3, sx = (r[2] - r[0]) * w / W, sy = (r[3] - r[1]) * h / H;
  for (let y = 0; y < H; y++) { const fy = Math.min(h - 1, Math.max(0, r[1] * h + (y + .5) * sy - .5)), y0 = fy | 0, y1 = Math.min(h - 1, y0 + 1), v = fy - y0;
    for (let x = 0; x < W; x++) { const fx = Math.min(w - 1, Math.max(0, r[0] * w + (x + .5) * sx - .5)), x0 = fx | 0, x1 = Math.min(w - 1, x0 + 1), u = fx - x0, A = (y0 * w + x0) * 4, B = (y0 * w + x1) * 4, C = (y1 * w + x0) * 4, D = (y1 * w + x1) * 4, o = y * stride + x;
      for (let c = 0; c < 3; c++) { const q = order[c]; a[o + c * n] = ((px[A + q] * (1 - u) + px[B + q] * u) * (1 - v) + (px[C + q] * (1 - u) + px[D + q] * u) * v) * k; } } }
}
async function people(px, w, h) {
  const r = Math.min(S / w, S / h), W = Math.round(w * r), H = Math.round(h * r), a = new Float32Array(3 * S * S).fill(114); sample(px, w, h, [0, 0, 1, 1], W, H, S, a, [2, 1, 0], 1);
  const d = (await det.run({[det.inputNames[0]]: new ort.Tensor('float32', a, [1, 3, S, S])}))[det.outputNames[0]].data, all = [];
  for (let i = 0; i < grid.length; i++) { const k = i * 85, sc = d[k + 4] * d[k + 5]; if (sc < .32) continue; const [gx, gy, s] = grid[i], cx = (d[k] + gx) * s, cy = (d[k + 1] + gy) * s, bw = Math.exp(d[k + 2]) * s / 2, bh = Math.exp(d[k + 3]) * s / 2;
    all.push([Math.max(0, (cx - bw) / W), Math.max(0, (cy - bh) / H), Math.min(1, (cx + bw) / W), Math.min(1, (cy + bh) / H), sc]); }
  return all;
}
const iou = (a, b) => { const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); if (w <= 0 || h <= 0) return 0; const i = w * h; return i / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - i); };
onmessage = async ({data: {px, w, h, id}}) => {
  const t0 = performance.now(), none = () => { box = null; miss = 0; postMessage({id, ms: Math.round(performance.now() - t0)}); };
  if (!seg) return none();
  try {
    // Procura na imagem toda quando perdeu a pessoa e, de tempos em tempos, confirma que ainda é uma pessoa
    if (!box || t0 - lastDet > 450) {
      lastDet = t0; let best = null; for (const b of await people(px, w, h)) { const near = box ? iou(b, box) : 0, k = b[4] + near + Math.min(.3, (b[3] - b[1]) * .3); if (b[4] >= (near > .2 ? .32 : .45) && (!best || k > best.k)) best = {k, b}; }
      if (best) { miss = 0; if (!box || iou(best.b, box) < .55) box = best.b.slice(0, 4); } else if (!box || ++miss > 2) return none();
    }
    const bw = box[2] - box[0], bh = box[3] - box[1], r = [Math.max(0, box[0] - bw * .28), Math.max(0, box[1] - bh * .14), Math.min(1, box[2] + bw * .28), Math.min(1, box[3] + bh * .14)], a = new Float32Array(3 * Z * Z);
    sample(px, w, h, r, Z, Z, Z, a, [0, 1, 2], 1 / 255);
    const m = (await seg.run({[seg.inputNames[0]]: new ort.Tensor('float32', a, [1, 3, Z, Z])}))[seg.outputNames[0]].data, out = new Uint8Array(M * M), cols = new Uint16Array(M), rows = new Uint16Array(M); let area = 0;
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const i = y * 2 * Z + x * 2, v = (m[i] + m[i + 1] + m[i + Z] + m[i + Z + 1]) / 4; out[y * M + x] = v * 255; if (v > .5) { area++; cols[x]++; rows[y]++; } }
    if (area < M * M * .06) return none();
    const first = q => q.findIndex(n => n > 3), last = q => M - 1 - [...q].reverse().findIndex(n => n > 3), x0 = first(cols), x1 = last(cols) + 1, y0 = first(rows), y1 = last(rows) + 1, X = r[2] - r[0], Y = r[3] - r[1];
    if (x0 < 0 || y0 < 0) return none();
    box = [r[0] + x0 / M * X, r[1] + y0 / M * Y, r[0] + x1 / M * X, r[1] + y1 / M * Y];
    postMessage({id, crop: r, box, mask: out, ms: Math.round(performance.now() - t0)}, [out.buffer]);
  } catch (e) { box = null; postMessage({id, err: String(e && e.message || e).slice(0, 120)}); }
};
