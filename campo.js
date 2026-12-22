// Espaço livre em volta do jogador. Em vez de montar móveis com pontos soltos, mede em cada direção
// até onde dá para andar. O inimigo só aparece antes do primeiro obstáculo, então nunca precisa ser cortado.
const N = 24, W = Math.PI * 2 / N, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function createField() {
  const free = new Float32Array(N).fill(3), seen = new Uint8Array(N); let cx = 0, cz = 0, fresh = true;
  const f = {
    N, free, seen, known: 0, reset() { free.fill(3); seen.fill(0); fresh = true; f.known = 0; },
    // pts: pontos {x,y,z} com o chão em y=0
    update(pts, x, z) {
      cx = x; cz = z; const s = Array.from({length: N}, () => []);
      for (const p of pts) { if (p.y < .25 || p.y > 2.1) continue; const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d < .4 || d > 9) continue; s[Math.floor(((Math.atan2(dx, -dz) + Math.PI * 2) % (Math.PI * 2)) / W) % N].push(d); }
      // O obstáculo é o primeiro grupo de pontos, não a média: através do vidro a câmera enxerga a sala de dentro, e a moldura fica antes
      const raw = s.map(a => { if (a.length < 4) return 0; a.sort((p, q) => p - q); for (let i = 0; i + 3 < a.length; i++) if (a[i + 3] - a[i] < .45) return clamp(a[i] - .3, 0, 7); return clamp(a[a.length >> 2] - .3, 0, 7); });
      const near = i => { for (let k = 1; k <= 2; k++) { const v = [raw[(i + k) % N], raw[(i - k + N) % N]].filter(Boolean); if (v.length) return Math.min(...v); } return 0; };
      f.known = 0; for (let i = 0; i < N; i++) { const n = near(i); seen[i] = raw[i] ? 1 : 0; f.known += seen[i]; let v = raw[i] || (n ? Math.min(n + .3, 3.2) : 3.2);
        // Vão estreito entre duas molduras conta como fechado
        const a = raw[(i + 1) % N], b = raw[(i - 1 + N) % N]; if (a && b) v = Math.min(v, Math.max(a, b) + .5);
        free[i] = fresh ? v : v < free[i] ? free[i] + (v - free[i]) * .7 : free[i] + (v - free[i]) * .3; }
      fresh = false;
    },
    at(x, z) { const a = ((Math.atan2(x - cx, -(z - cz)) + Math.PI * 2) % (Math.PI * 2)) / W - .5, i = Math.floor(a), k = a - i; return Math.min(free[(i + N) % N], free[(i + 1 + N) % N]) * .6 + (free[(i + N) % N] * (1 - k) + free[(i + 1 + N) % N] * k) * .4; },
    // Lugares onde um inimigo cabe inteiro, em coordenadas do mundo
    places(min = 1.9) { const o = []; for (let i = 0; i < N; i++) { const r = Math.min(free[i], free[(i + 1) % N], free[(i - 1 + N) % N]), a = (i + .5) * W; if (r < min) continue; for (const d of r > min + 1.2 ? [r, (r + min) / 2, min + .1] : [r]) o.push([cx + Math.sin(a) * d, cz - Math.cos(a) * d]); }
      if (o.length < 3) { const q = [...free.keys()].sort((a, b) => free[b] - free[a]).slice(0, 4); for (const i of q) { const a = (i + .5) * W, d = Math.max(1.5, free[i]); o.push([cx + Math.sin(a) * d, cz - Math.cos(a) * d]); } } return o; }
  }; return f;
}
