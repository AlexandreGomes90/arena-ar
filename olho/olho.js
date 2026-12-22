// Reconhece pessoas na imagem da câmera, dentro do próprio aparelho. Nenhuma imagem sai do celular.
// Modelo: YOLOX-Nano (Megvii, Apache 2.0). Execução: ONNX Runtime Web (Microsoft, MIT).
importScripts('ort.wasm.min.js');
const S = 416, grid = [];
for (const s of [8, 16, 32]) for (let y = 0; y < S / s; y++) for (let x = 0; x < S / s; x++) grid.push([x, y, s]);
let ses = null;
(async () => {
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = new URL('./', self.location.href).href;
  ses = await ort.InferenceSession.create(new URL('yolox_nano.onnx', self.location.href).href, {executionProviders: ['wasm'], graphOptimizationLevel: 'all'});
  postMessage({ready: 1});
})().catch(e => postMessage({err: String(e && e.message || e).slice(0, 120)}));
const iou = (a, b) => { const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); if (w <= 0 || h <= 0) return 0; const i = w * h; return i / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - i); };
onmessage = async ({data: {px, w, h, id}}) => {
  if (!ses) return postMessage({id, boxes: []});
  try {
    const t0 = performance.now(), a = new Float32Array(3 * S * S).fill(114), n = S * S;   // BGR, 0 a 255
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, o = y * S + x; a[o] = px[i + 2]; a[o + n] = px[i + 1]; a[o + 2 * n] = px[i]; }
    const r = await ses.run({[ses.inputNames[0]]: new ort.Tensor('float32', a, [1, 3, S, S])}), d = r[ses.outputNames[0]].data, all = [];
    for (let i = 0; i < grid.length; i++) { const k = i * 85, sc = d[k + 4] * d[k + 5]; if (sc < .3) continue; const [gx, gy, s] = grid[i], cx = (d[k] + gx) * s, cy = (d[k + 1] + gy) * s, bw = Math.exp(d[k + 2]) * s, bh = Math.exp(d[k + 3]) * s;
      all.push([Math.max(0, (cx - bw / 2) / w), Math.max(0, (cy - bh / 2) / h), Math.min(1, (cx + bw / 2) / w), Math.min(1, (cy + bh / 2) / h), sc]); }
    all.sort((p, q) => q[4] - p[4]); const boxes = []; for (const b of all) if (boxes.length < 6 && b[2] > b[0] && b[3] > b[1] && !boxes.some(c => iou(b, c) > .5)) boxes.push(b);
    postMessage({id, boxes, ms: Math.round(performance.now() - t0)});
  } catch (e) { postMessage({id, boxes: [], err: String(e && e.message || e).slice(0, 120)}); }
};
