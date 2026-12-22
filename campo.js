// Espaço livre em volta do jogador. Em vez de montar móveis com pontos soltos, mede em cada direção
// até onde dá para andar. O inimigo só aparece antes do primeiro obstáculo, então nunca precisa ser cortado.
const N = 24, W = Math.PI * 2 / N, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Distância do inimigo: a ideal o mostra inteiro na tela; a mínima só vale quando o lugar é apertado
export const IDEAL = 3, PERTO = 2.4;
const VAO = 3;
export function createField() {
  const free = new Float32Array(N), seen = new Uint8Array(N); let cx = 0, cz = 0, fresh = true;
  const f = {
    N, free, seen, known: 0, reset() { free.fill(0); seen.fill(0); fresh = true; f.known = 0; },
    // pts: pontos {x,y,z} com o chão em y=0
    update(pts, x, z) {
      cx = x; cz = z; const s = Array.from({length: N}, () => []);
      for (const p of pts) { if (p.y < .25 || p.y > 2.1) continue; const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d < .4 || d > 30) continue; s[Math.floor(((Math.atan2(dx, -dz) + Math.PI * 2) % (Math.PI * 2)) / W) % N].push([d, dx, dz]); }
      // O obstáculo é o primeiro grupo de pontos, não a média: através do vidro a câmera enxerga a sala de dentro, e a moldura fica antes
      const borda = Array(N).fill(null), fundo = new Float32Array(N), raw = s.map((a, k) => { if (a.length < 4) return 0; a.sort((p, q) => p[0] - q[0]); let i = 0; while (i + 3 < a.length && a[i + 3][0] - a[i][0] >= .45) i++; if (i + 3 >= a.length) i = a.length >> 2; borda[k] = a[i]; let e = i; while (e + 1 < a.length && a[e + 1][0] - a[e][0] < .6) e++; fundo[k] = a[e][0]; return clamp(a[i][0] - .3, 0, 7); });
      // Porta de vidro: a câmera só marca as molduras e enxerga a sala de dentro. Vão de até 3 m entre dois obstáculos fecha na linha reta entre eles
      // Só é moldura se o que vem logo depois dela, para dentro do vão, estiver bem mais longe. Em parede contínua a distância cresce aos poucos
      const moldura = (k, passo, fim) => { for (let q = (k + passo + N) % N; q !== fim; q = (q + passo + N) % N) if (borda[q]) return borda[q][0] - fundo[k] > .8; return false; };
      const teto = new Float32Array(N).fill(Infinity);
      for (let i = 0; i < N; i++) for (let n = 2; n <= N / 2 - 1; n++) { const j = (i + n) % N, a = borda[i], b = borda[j]; if (!a || !b || Math.hypot(a[1] - b[1], a[2] - b[2]) > VAO || !moldura(i, 1, j) || !moldura(j, -1, i)) continue;
        for (let m = 1; m < n; m++) { const k = (i + m) % N; for (const g of [k, k + .5, k + 1]) { const ux = Math.sin(g * W), uz = -Math.cos(g * W), ex = b[1] - a[1], ez = b[2] - a[2], det = ux * ez - uz * ex; if (Math.abs(det) < 1e-6) continue; const d = (a[1] * ez - a[2] * ex) / det; if (d > 0) teto[k] = Math.min(teto[k], Math.max(0, d - .3)); } } }
      for (let i = 0; i < N; i++) if (raw[i] > teto[i]) raw[i] = teto[i];
      // Setor sem pontos fica fechado: parede lisa não dá referência à câmera. Só um buraco isolado entre dois setores lidos é preenchido
      f.known = 0; for (let i = 0; i < N; i++) { const a = raw[(i + 1) % N], b = raw[(i - 1 + N) % N]; seen[i] = raw[i] ? 1 : 0; f.known += seen[i];
        let v = raw[i] || (a && b ? Math.min(a, b) : 0);
        // Vão estreito entre duas molduras conta como fechado
        if (a && b && v) v = Math.min(v, Math.max(a, b) + .5);
        free[i] = fresh || !free[i] || !v ? v : v < free[i] ? free[i] + (v - free[i]) * .7 : free[i] + (v - free[i]) * .3; }
      fresh = false;
    },
    // Espaço livre na direção do ponto, considerando a largura do corpo
    at(x, z) { const d = Math.hypot(x - cx, z - cz) || .01, a = Math.atan2(x - cx, -(z - cz)) + TAU, h = Math.atan(.3 / d);
      let v = Infinity; for (let i = Math.floor((a - h) / W); i <= Math.floor((a + h) / W); i++) v = Math.min(v, free[i % N]); return v; },
    // Lugares onde um inimigo cabe inteiro, em coordenadas do mundo. Sem lugar, a lista volta vazia
    places() { for (const min of [IDEAL, PERTO]) { const o = []; for (let i = 0; i < N; i++) { const r = Math.min(free[i], free[(i + 1) % N], free[(i - 1 + N) % N]), a = (i + .5) * W; if (r < min) continue; for (const d of r > min + 1.2 ? [r, (r + min) / 2, min] : [r]) o.push([cx + Math.sin(a) * d, cz - Math.cos(a) * d]); } if (o.length) return o; } return []; }
  }; return f;
}
