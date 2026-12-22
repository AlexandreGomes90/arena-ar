// Espaço livre em volta do jogador. Em vez de montar móveis com pontos soltos, mede em cada direção
// até onde dá para andar. O inimigo só aparece antes do primeiro obstáculo, então nunca precisa ser cortado.
const N = 24, W = Math.PI * 2 / N, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Distância do inimigo: a ideal o mostra inteiro na tela; a mínima só vale quando o lugar é apertado
export const IDEAL = 3, PERTO = 2.4;
export function createField() {
  const free = new Float32Array(N), seen = new Uint8Array(N); let cx = 0, cz = 0, fresh = true;
  const f = {
    N, free, seen, known: 0, reset() { free.fill(0); seen.fill(0); fresh = true; f.known = 0; },
    // pts: pontos {x,y,z} com o chão em y=0
    update(pts, x, z) {
      cx = x; cz = z; const s = Array.from({length: N}, () => []);
      for (const p of pts) { if (p.y < .25 || p.y > 2.1) continue; const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d < .4 || d > 30) continue; s[Math.floor(((Math.atan2(dx, -dz) + Math.PI * 2) % (Math.PI * 2)) / W) % N].push(d); }
      // O obstáculo é o primeiro grupo de pontos, não a média: através do vidro a câmera enxerga a sala de dentro, e a moldura fica antes
      const raw = s.map(a => { if (a.length < 4) return 0; a.sort((p, q) => p - q); for (let i = 0; i + 3 < a.length; i++) if (a[i + 3] - a[i] < .45) return clamp(a[i] - .3, 0, 7); return clamp(a[a.length >> 2] - .3, 0, 7); });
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
